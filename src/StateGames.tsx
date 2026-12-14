import { useRef, useState } from 'react'
import { ArrowRight, Check, Infinity as InfinityIcon, Landmark, Map, Target } from 'lucide-react'
import { states, submitState, type Endless, type StateGame } from './game.ts'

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

export function EndlessQuiz({ round, update }: { round: Endless; update: (next: Endless) => void }) {
  const field = useRef<HTMLInputElement>(null)
  const [feedback, setFeedback] = useState({ text: '', style: '' })
  const { found, correct, goal } = round
  function submit() {
    const input = field.current!
    const result = submitState(round, input.value)
    const success = result.round.correct > correct
    const invalid = !success && result.round !== round
    setFeedback({ text: result.message, style: success ? 'positive' : invalid ? 'negative' : '' })
    if (!invalid) input.value = ''
    input.focus({ preventScroll: true })
    if (invalid) input.select()
    if (result.round !== round) update(result.round)
  }
  return <main className="panel quiz endless">
    <div className="quiz-top"><span><InfinityIcon size={21}/> USA · Endlos</span>
      <strong><Target size={19}/> {correct} / {goal}</strong>
    </div>
    <div className="track"><div style={{width: correct / goal * 100 + '%'}}/></div>
    <h1>Nenne alle 50 Bundesstaaten</h1>
    <figure>
      <svg viewBox="0 0 800 560" role="img" aria-label="USA mit den bereits gefundenen Bundesstaaten">
        {states.map(({id}) => <use key={id} href={'./generated/USA.svg#state-' + id}
          className={found[0] === id ? 'latest' : found.includes(id) ? 'found' : undefined}/>)}
      </svg>
    </figure>
    <form className="state-entry" onSubmit={e => { e.preventDefault(); submit() }}>
      <input ref={field} aria-label="Bundesstaat" placeholder="Bundesstaat eingeben" autoFocus
        autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="send" maxLength={60}/>
      <button className="primary" aria-label="Antwort prüfen" onPointerDown={e => e.preventDefault()}>
        <ArrowRight/>
      </button>
    </form>
    <p role="status" className={feedback.style}>{feedback.text || 'Englische und deutsche Namen zählen.'}</p>
    {correct > 0 && <section>
      <h2>Gefunden</h2>
      <ul>{found.map(id => <li key={id}><Check size={14} strokeWidth={3}/>
        {states.find(s => s.id === id)?.name}</li>)}</ul>
    </section>}
  </main>
}
