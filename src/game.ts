import places from './generated/places.json' with { type: 'json' }
import questions from './facts.json' with { type: 'json' }

export const modes = {
  flags: { title: 'Flaggen', description: 'Finde die passende Flagge.' },
  capitals: { title: 'Hauptstädte', description: 'Ordne Stadt und Land zu.' },
  outlines: { title: 'Länderumrisse', description: 'Erkenne das Land am Umriss.' },
  continents: { title: 'Kontinentkarte', description: 'Welches Land ist markiert?' },
  states: { title: 'US-Bundesstaaten', description: 'Karte, Endlos & Hauptstädte' },
  neighbors: { title: 'Nachbarländer', description: 'Wer teilt eine Landgrenze?' },
  facts: { title: 'Fun Facts', description: '100 Fragen rund um die Welt.' },
}

export type Mode = keyof typeof modes
export type StateGame = 'map' | 'endless' | 'capitals'
export type Settings = {
  level: number
  goal: number
  guessCity: boolean
  stateGame?: StateGame
}
export type Place = {
  id: string; name: string; level: number; capital?: string; region?: string
  cities?: string[]; borders?: string[]; nearby?: string[]
  question?: string; category?: string; alternatives?: string[]
}
export type Question = { target: Place; solution: Place; options: Place[] }
export type Round = Settings & Question & {
  mode: Mode
  remaining: Place[]
  correct: number
  attempts: number
  answer?: Place
}

const facts: Place[] = questions.map(([level,category,question,name,...alternatives],i) => ({
  id:'fact-'+i, level:Number(level), category:String(category), question:String(question),
  name:String(name), alternatives:alternatives.map(String),
}))

export function pool(mode: Mode): Place[] {
  if (mode === 'facts') return facts
  if (mode === 'states') return places.states
  return places.countries.filter(place => {
    if (mode === 'capitals') return place.capital
    if (mode === 'outlines') return place.outline
    if (mode === 'continents') return place.map
    if (mode === 'neighbors') return place.borders?.length
    return true
  })
}

function shuffle<T>(values: T[]): T[] {
  const result = values.slice()
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function capitalOptions(target: Place, all: Place[], guessCity: boolean) {
  const places = (ids: string[] = []) => all.filter(p => ids.includes(p.id))
  const adjacent = shuffle(places(target.borders))
  const nearby = shuffle(places(target.nearby))
  if (!guessCity) return [target, ...[...adjacent, ...nearby].slice(0,3)]

  const local = shuffle(target.cities ?? [])
  // Always include Zürich for Switzerland.
  if (target.id === 'CH') local.sort((a,b) => Number(b === 'Zürich') - Number(a === 'Zürich'))
  const alternatives = new Set([
    ...local.slice(0,2),
    ...shuffle([...local.slice(2), ...adjacent.map(p => p.capital!)]),
    ...adjacent.flatMap(p => p.cities ?? []),
    ...nearby.map(p => p.capital!),
  ])
  alternatives.delete(target.capital!)
  return [target, ...Array.from(alternatives).slice(0,3).map((capital,i) => ({
    id: target.id + '-' + i, name: target.name, level: target.level, capital,
  }))]
}

export function nextQuestion(mode: Mode, settings: Settings, previous?: Round): Round {
  const all = pool(mode)
  const stateCapitals = mode === 'states' && settings.stateGame === 'capitals'
  const eligible = stateCapitals ? all : all.filter(p => p.level === settings.level)
  const remaining = previous?.remaining.length ? previous.remaining.slice() : shuffle(eligible)
  if (remaining.length > 1 && remaining[0] === previous?.target) remaining.push(remaining.shift()!)
  const target = remaining.shift()!

  let options: Place[]
  if (mode === 'capitals' || stateCapitals) options = capitalOptions(target, all, stateCapitals || settings.guessCity)
  else if (mode === 'neighbors') options = borderOptions(target,all)
  else if (mode === 'facts') options = [target, ...target.alternatives!.map((name,i) =>
    ({ name, id:target.id + '-' + i, level:target.level }))]
  else options = placeOptions(mode, settings.level, target, all)
  return {
    ...settings, mode, target, remaining, solution: options[0], options: shuffle(options),
    goal: stateCapitals ? all.length : settings.goal,
    attempts: previous?.attempts ?? 0, correct: previous?.correct ?? 0, answer: undefined,
  }
}

// Do not use disputed borders or distant territories omitted by this atlas
// as wrong answers, e.g. France and Brazil via French Guiana.
const exceptions = ['FRBR','FRSR','FRNL','DKCA','ESMA','MAMR','RSAL','INAF','RUJP','GBES','GBFR','NAZW']
function borderOptions(target: Place, all: Place[]) {
  const adjacent = all.filter(p=>target.borders!.includes(p.id))
  const others = shuffle(all.filter(p=>p !== target && !adjacent.includes(p) &&
    !exceptions.includes(target.id+p.id) && !exceptions.includes(p.id+target.id)))
  const proximity = (p: Place) => Number(p.region === target.region) +
    Number(adjacent.some(neighbor=>neighbor.borders?.includes(p.id)))
  others.sort((a,b) => proximity(b)-proximity(a))
  return [shuffle(adjacent)[0], ...others.slice(0,3)]
}

function placeOptions(mode: Mode, level: number, target: Place, all: Place[]) {
  const others = shuffle(all.filter(p => p !== target))
  if (mode === 'continents' || level === 3) {
    others.sort((a,b) => Number(b.region === target.region) - Number(a.region === target.region))
  } else {
    others.sort((a,b) => Number(b.level === level) - Number(a.level === level))
  }
  const options = [target]
  for (const other of others) {
    if (mode === 'flags' && options.some(p => ['ROTD','TDRO','IDMC','MCID'].includes(p.id + other.id))) continue
    options.push(other)
    if (options.length === 4) break
  }
  return options
}

export function answerQuestion(round: Round, answer: Place): Round {
  if (round.answer || !round.options.includes(answer) || round.correct >= round.goal) return round
  const correct = answer === round.solution
  // Retry missed capitals after the other states, without recycling known ones.
  const remaining = !correct && round.stateGame === 'capitals'
    ? [...round.remaining, round.target] : round.remaining
  return { ...round, answer, remaining, attempts: round.attempts + 1, correct: round.correct + Number(correct) }
}

export function optionLabel(round: Round, place: Place) {
  return (round.mode === 'capitals' && round.guessCity) || round.stateGame === 'capitals'
    ? place.capital : place.name
}

export const states = places.states
export type Endless = Settings & {
  mode: 'states'
  stateGame: 'endless'
  found: string[]
  correct: number
  attempts: number
}

export function newEndless(): Endless {
  return { mode: 'states', stateGame: 'endless', goal: states.length, level: 1,
    guessCity: false, found: [], correct: 0, attempts: 0 }
}

function normalize(name: string) {
  return name.toLowerCase().normalize('NFD').replace(/[\p{M}\s’'ʻ-]/gu, '')
}
const stateNames = new Map(states.map(state => [normalize(state.name), state]))
for (const [alias, name] of Object.entries({
  Kalifornien: 'California', Neumexiko: 'New Mexico', Nordkarolina: 'North Carolina',
  Südkarolina: 'South Carolina', Norddakota: 'North Dakota', Süddakota: 'South Dakota',
  Pennsylvanien: 'Pennsylvania', Virginien: 'Virginia', Westvirginien: 'West Virginia',
  Georgien: 'Georgia', 'Washington State': 'Washington',
})) {
  stateNames.set(normalize(alias), stateNames.get(normalize(name))!)
}

export function submitState(round: Endless, input: string) {
  const state = stateNames.get(normalize(input))
  if (!input.trim() || round.correct === round.goal) return { round, message: '' }
  if (!state) return { round: { ...round, attempts: round.attempts + 1 },
    message: 'Unbekannter Bundesstaat. Prüf die Schreibweise.' }
  if (round.found.includes(state.id)) return { round, message: state.name + ' hast du schon.' }
  return {
    round: { ...round, found: [state.id, ...round.found], attempts: round.attempts + 1, correct: round.correct + 1 },
    message: state.name + ' gefunden!',
  }
}

export function illustration(round: Round) {
  const { mode, target } = round
  if (mode === 'outlines') return './generated/outlines/' + target.id + '.svg'
  if (mode === 'continents' || mode === 'states')
    return './generated/' + (target.region ?? 'USA') + '.svg#' + target.id
}

export type Score = { completed: number; attempts: number; correct: number }
export type Stats = Record<string, Score & { levels?: Record<number, Score> }>
export function updateStats(stats: Stats, round: Round | Endless): Stats {
  const allStates = round.stateGame === 'endless' || round.stateGame === 'capitals'
  const key = allStates ? 'states.' + round.stateGame : round.mode
  const previous = stats[key]
  const add = (old?: Score) => ({
    completed: (old?.completed ?? 0) + 1,
    attempts: (old?.attempts ?? 0) + round.attempts,
    correct: (old?.correct ?? 0) + round.correct,
  })
  const row: Stats[string] = add(previous)
  if (!allStates) row.levels = { ...previous?.levels, [round.level]: add(previous?.levels?.[round.level]) }
  return { ...stats, [key]: row }
}
