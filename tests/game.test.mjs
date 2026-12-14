import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { answerQuestion, illustration, modes, newEndless, nextQuestion, optionLabel, pool, submitState, updateStats } from '../src/game.ts'

for (const mode of Object.keys(modes)) {
  test(mode + ': all difficulty levels cycle without repeats and offer four choices', () => {
    const places = pool(mode)
    assert.equal(new Set(places.map(p => p.id)).size, places.length)
    for (const level of [1,2,3]) {
      const expected = places.filter(p => p.level === level).length
      assert.ok(expected >= 4)
      let round
      const seen = new Set()
      for (let i=0; i<=expected; i++) {
        const previous = round
        round = nextQuestion(mode, {level, goal: 100, guessCity: true}, previous)
        assert.equal(round.target.level, level)
        assert.notEqual(round.target.id, previous?.target.id)
        assert.equal(round.options.length, 4)
        assert.ok(round.options.includes(round.solution))
        const labels = round.options.map(p => optionLabel(round,p))
        assert.ok(labels.every(Boolean))
        assert.equal(new Set(labels).size, 4)
        if (mode === 'flags') {
          const ids = round.options.map(p => p.id)
          assert.ok(!ids.includes('MC') || !ids.includes('ID'))
          assert.ok(!ids.includes('TD') || !ids.includes('RO'))
        }
        seen.add(round.target.id)
        if (i===expected-1) assert.equal(seen.size, expected)
      }
    }
  })
}

test('every question has a local flag, outline or highlighted region as needed', () => {
  assert.equal(pool('states').length, 50)
  assert.equal(pool('flags').length, 194)
  const data = new Map()
  for (const mode of ['flags','outlines','continents','states']) {
    for (const target of pool(mode)) {
      if (mode === 'flags') {
        assert.ok(existsSync('public/generated/flags/' + target.id + '.svg'))
        continue
      }
      const [path,id] = illustration({mode,target}).split('#')
      if (!data.has(path)) data.set(path, readFileSync('public/' + path,'utf8'))
      const svg = data.get(path)
      assert.ok(!svg.includes('NaN'))
      if (id) assert.equal(svg.split('id="' + id + '"').length,2)
      else assert.ok(svg.includes('d="M'))
    }
  }
})

test('only correct answers count, taps cannot be counted twice, statistics accumulate', () => {
  const settings = {level: 1, goal: 1, guessCity: false}
  const first = nextQuestion('capitals', settings)
  assert.equal(optionLabel(first, first.target), first.target.name)
  const wrong = answerQuestion(first, first.options.find(p => p !== first.target))
  assert.equal(wrong.correct,0)
  assert.equal(answerQuestion(wrong, first.target), wrong)
  const next = nextQuestion('capitals', settings, wrong)
  assert.equal(next.answer, undefined)
  const won = answerQuestion(next, next.target)
  assert.equal(won.correct, won.goal)
  assert.equal(won.attempts,2)
  const score = { completed:2, correct:2, attempts:4 }
  assert.deepEqual(updateStats(updateStats({},won),won).capitals, { ...score, levels: {1:score} })
})

test('legacy totals remain intact and new rounds are tracked by difficulty', () => {
  const legacy = { flags: { completed: 3, correct: 30, attempts: 40 } }
  let stats = legacy
  for (const level of [1,2,3]) {
    stats = updateStats(stats, {mode:'flags', level, attempts:10, correct:level})
    assert.equal(stats.flags.levels[level].correct,level)
  }
  assert.equal(stats.flags.attempts,70)
  assert.equal(stats.flags.completed,6)
  assert.equal(stats.flags.correct,36)
  assert.equal(legacy.flags.levels,undefined)
})

test('100 unique fun facts cover the three categories and all levels', () => {
  const facts = pool('facts')
  assert.equal(facts.length,100)
  assert.equal(new Set(facts.map(f=>f.question)).size,100)
  assert.deepEqual([1,2,3].map(n=>facts.filter(f=>f.level===n).length),[34,33,33])
  for (const f of facts) {
    assert.ok(['Land','Stadt','Flagge'].includes(f.category))
    assert.equal(f.alternatives.length,3)
    assert.equal(new Set([f.name,...f.alternatives]).size,4)
  }
})

test('neighbor questions have exactly one bordering answer', () => {
  for (const target of pool('neighbors')) {
    const round = nextQuestion('neighbors',{level:target.level,goal:5},{remaining:[target]})
    assert.deepEqual(round.options.filter(p=>target.borders.includes(p.id)),[round.solution])
    assert.equal(answerQuestion(round,round.solution).correct,1)
  }
})

test('endless accepts normalized names, ignores repeats and completes at 50', () => {
  let round = newEndless()
  round = submitState(round, '  KalIFOrnien  ').round
  round = submitState(round, 'New-York').round
  round = submitState(round, 'Washington, D.C.').round
  assert.equal(round.correct,2)
  assert.equal(round.attempts,3)
  for (const state of pool('states')) round = submitState(round, state.name).round
  assert.equal(round.correct,50)
  assert.equal(new Set(round.found).size,50)
  assert.equal(round.attempts,51)
  assert.equal(updateStats({},round)['states.endless'].completed,1)
})

test('all 50 state capitals are asked, missed capitals are retried', () => {
  const settings = {stateGame:'capitals',level:2,goal:5,guessCity:false}
  const asked = new Set()
  let round
  for (let i=0;i<51;i++) {
    round = nextQuestion('states',settings,round)
    if (i<50) assert.ok(!asked.has(round.target.id))
    asked.add(round.target.id)
    assert.equal(round.goal,50)
    assert.equal(new Set(round.options.map(p=>optionLabel(round,p))).size,4)
    assert.ok(round.target.capital)
    assert.equal(optionLabel(round,round.target),round.target.capital)
    round = answerQuestion(round,i ? round.target : round.options.find(p=>p!==round.target))
  }
  assert.equal(asked.size,50)
  assert.equal(round.correct,50)
  assert.equal(round.remaining.length,0)
  assert.equal(updateStats({},round)['states.capitals'].attempts,51)
})

test('capital options favor local cities and real border neighbors in both directions', () => {
  const all = pool('capitals')
  for (const target of all) {
    const adjacent = all.filter(p=>target.borders.includes(p.id))
    for (const guessCity of [true,false]) {
      const round = nextQuestion('capitals',{level:target.level,goal:1,guessCity},
        {remaining:[target]})
      const other = round.options.filter(p=>p!==target)
      assert.equal(other.length,3)
      if (!guessCity) {
        assert.equal(other.filter(p=>adjacent.includes(p)).length,Math.min(adjacent.length,3))
      } else {
        if (target.id==='CH') assert.ok(other.some(p=>p.capital==='Zürich'))
        if (target.cities.length>=3) assert.ok(other.every(p=>
          target.cities.includes(p.capital) || adjacent.some(a=>a.capital===p.capital)))
      }
    }
  }
})
