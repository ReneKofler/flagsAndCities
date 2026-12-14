import { useRef, useState } from 'react'
import { ArrowRight, Check, Infinity as InfinityIcon, Landmark, Map, Target } from 'lucide-react'
import { continentCountries, continents, markers, states, submitName, type Endless, type StateGame } from './game.ts'

const variants = [
  { id: 'map', label: 'Karte', icon: Map },
  { id: 'endless', label: 'Endlos', icon: InfinityIcon },
  { id: 'capitals', label: 'Hauptstädte', icon: Landmark },
] as const

export function StateOptions({ variant, select, saved }: {
  variant: StateGame
  select: (value: StateGame) => void
  saved: number
}) {
  return <fieldset>
    <legend>Spielvariante</legend>
    <div className="segments variants">
      {variants.map(({ id, label, icon: Icon }) =>
        <button type="button" key={id} aria-pressed={variant === id} onClick={() => select(id)}>
          <Icon size={22}/>{label}
        </button>)}
    </div>
    {variant === 'endless' && <p className="variant-info">
      Nenne alle 50 Bundesstaaten in beliebiger Reihenfolge. Du hast unbegrenzt Zeit.
      {saved > 0 && <strong>Schon gefunden: {saved} von 50</strong>}
    </p>}
    {variant === 'capitals' && <p className="variant-info">
      Wähle für jeden der 50 Staaten die richtige Hauptstadt. Falsch beantwortete Fragen kommen am Ende noch einmal dran.
    </p>}
  </fieldset>
}

export function ContinentOptions({ continent, select, saved }: {
  continent?: string; select: (region?: string) => void; saved: Record<string,Endless>
}) {
  return <>
    <fieldset>
      <legend>Spielvariante</legend>
      <div className="segments continent-variants">
        <button type="button" aria-pressed={!continent} onClick={() => select()}>
          <Map size={19}/>Klassisch</button>
        <button type="button" aria-pressed={!!continent} onClick={() => select(continent ?? 'Europa')}>
          <InfinityIcon size={21}/>Endlos</button>
      </div>
    </fieldset>
    {continent && <fieldset>
      <legend>Kontinent wählen</legend>
      <div className="segments regions">
        {continents.map(region => {
          const progress = saved[region]?.correct
          const count = continentCountries[region].length
          return <button type="button" key={region} aria-pressed={region===continent} onClick={()=>select(region)}>
            {region}<small>{progress ? progress + ' von ' + count + ' gefunden' : count + ' Länder'}</small>
          </button>
        })}
      </div>
      <p className="variant-info">Gib alle Ländernamen ohne Zeitlimit ein. Dein Fortschritt bleibt pro Kontinent gespeichert.</p>
    </fieldset>}
  </>
}

export function EndlessQuiz({ round, update }: { round: Endless; update: (next: Endless) => void }) {
  const field = useRef<HTMLInputElement>(null)
  const [feedback, setFeedback] = useState({ text: '', style: '' })
  const { found, correct, goal, continent } = round
  const entries = continent ? continentCountries[continent] : states
  const label = continent ? 'Land' : 'Bundesstaat'
  const map = continent ? './generated/endless/' + continent + '.svg#' : './generated/USA.svg#'
  const color = (id: string) => found[0] === id ? 'latest' : found.includes(id) ? 'found' : undefined
  function submit() {
    const input = field.current!
    const result = submitName(round, input.value)
    const success = result.round.correct > correct
    const invalid = !success && result.round !== round
    setFeedback({ text: result.message, style: success ? 'positive' : invalid ? 'negative' : '' })
    if (!invalid) input.value = ''
    input.focus({ preventScroll: true })
    if (invalid) input.select()
    if (result.round !== round) update(result.round)
  }
  return <main className="panel quiz endless">
    <div className="quiz-top"><span><InfinityIcon size={21}/> {continent ?? 'USA'} · Endlos</span>
      <strong><Target size={19}/> {correct} / {goal}</strong>
    </div>
    <div className="track"><div style={{width: correct / goal * 100 + '%'}}/></div>
    <h1>Nenne alle {goal} {continent ? 'Länder' : 'Bundesstaaten'}</h1>
    <figure>
      <svg viewBox="0 0 800 560" role="img" aria-label={continent ? continent + ' mit den gefundenen Ländern' : 'USA mit den gefundenen Bundesstaaten'}>
        {entries.map(({id}) => <use key={id} href={map+(continent ? 'shape-' : 'state-')+id}
          className={color(id)}/>)}
        {continent && markers[continent].map(id =>
          <use key={'dot-'+id} href={map+'dot-'+id} className={color(id)}/>)}
      </svg>
    </figure>
    <form className="state-entry" onSubmit={e => { e.preventDefault(); submit() }}>
      <input ref={field} aria-label={label} placeholder={label+' eingeben'} autoFocus
        autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" maxLength={60}/>
      <button className="primary" aria-label="Antwort prüfen" onPointerDown={e => e.preventDefault()}>
        <ArrowRight/>
      </button>
    </form>
    <p role="status" className={feedback.style}>{feedback.text || 'Englische und deutsche Namen zählen.'}</p>
    {correct > 0 && <section>
      <h2>Gefunden</h2>
      <ul>{found.map(id => <li key={id}><Check size={14} strokeWidth={3}/>
        {entries.find(s => s.id === id)?.name}</li>)}</ul>
    </section>}
  </main>
}
