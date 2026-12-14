import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { answerQuestion, illustration, modes, nextQuestion, optionLabel, pool, updateStats } from '../src/game.ts'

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
        assert.ok(round.options.includes(round.target))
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
  assert.deepEqual(updateStats(updateStats({},won),won).capitals, { completed:2, correct:2, attempts:4 })
})
