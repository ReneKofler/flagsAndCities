import places from './generated/places.json' with { type: 'json' }

export const modes = {
  flags: { title: 'Flaggen', description: 'Finde die passende Flagge.' },
  capitals: { title: 'Hauptstädte', description: 'Ordne Stadt und Land zu.' },
  outlines: { title: 'Länderumrisse', description: 'Erkenne das Land am Umriss.' },
  continents: { title: 'Kontinentkarte', description: 'Welches Land ist markiert?' },
  states: { title: 'US-Bundesstaaten', description: 'Erkenne den Bundesstaat.' },
}

export type Mode = keyof typeof modes
export type Settings = {
  level: number
  goal: number
  guessCity: boolean
}
export type Place = { id: string; name: string; level: number; capital?: string; region?: string }
export type Question = { target: Place; options: Place[] }
export type Round = Settings & Question & {
  mode: Mode
  remaining: Place[]
  correct: number
  attempts: number
  answer?: Place
}

export function pool(mode: Mode): Place[] {
  if (mode === 'states') return places.states
  return places.countries.filter(place => {
    if (mode === 'capitals') return place.capital
    if (mode === 'outlines') return place.outline
    if (mode === 'continents') return place.map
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

export function nextQuestion(mode: Mode, settings: Settings, previous?: Round): Round {
  const all = pool(mode)
  const eligible = all.filter(p => p.level === settings.level)
  const remaining = previous?.remaining.length ? previous.remaining.slice() : shuffle(eligible)
  if (remaining[0] === previous?.target) remaining.push(remaining.shift()!)
  const target = remaining.shift()!

  // Prefer geographically plausible alternatives on higher levels. Never
  // show the near-identical flags of Romania/Chad or Indonesia/Monaco together.
  const others = shuffle(all.filter(p => p !== target))
  if (mode === 'continents' || settings.level === 3) {
    others.sort((a,b) => Number(b.region === target.region) - Number(a.region === target.region))
  } else {
    others.sort((a,b) => Number(b.level === settings.level) - Number(a.level === settings.level))
  }
  const options = [target]
  for (const other of others) {
    if (mode === 'flags' && options.some(p => ['ROTD','TDRO','IDMC','MCID'].includes(p.id + other.id))) continue
    options.push(other)
    if (options.length === 4) break
  }
  return {
    ...settings, mode, target, remaining, options: shuffle(options),
    attempts: previous?.attempts ?? 0, correct: previous?.correct ?? 0, answer: undefined,
  }
}

export function answerQuestion(round: Round, answer: Place): Round {
  if (round.answer || !round.options.includes(answer) || round.correct >= round.goal) return round
  return { ...round, answer, attempts: round.attempts + 1, correct: round.correct + Number(answer === round.target) }
}

export function optionLabel(round: Round, place: Place) {
  return round.mode === 'capitals' && round.guessCity ? place.capital : place.name
}

export function illustration(round: Round) {
  const { mode, target } = round
  if (mode === 'outlines') return './generated/outlines/' + target.id + '.svg'
  if (mode === 'continents' || mode === 'states')
    return './generated/' + (target.region ?? 'USA') + '.svg#' + target.id
}

export type Stats = Record<string, { completed: number; attempts: number; correct: number }>
export function updateStats(stats: Stats, round: Round): Stats {
  const old = stats[round.mode]
  return { ...stats, [round.mode]: {
    completed: (old?.completed ?? 0) + 1,
    attempts: (old?.attempts ?? 0) + round.attempts,
    correct: (old?.correct ?? 0) + round.correct,
  } }
}
