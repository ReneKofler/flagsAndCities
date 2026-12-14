import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight, ChartNoAxesColumn, Check, ChevronRight, Dices, Flag, Globe2,
  House, Minus, Moon, Play, Plus, RotateCcw, Sun, Target, Trophy, Volume2, VolumeX, X,
} from 'lucide-react'
import {
  answerQuestion, illustration, modes, nextQuestion, optionLabel, updateStats,
  type Mode, type Place, type Round, type Settings, type Stats,
} from './game.ts'
import { Scenery, Sparkles } from './Scenery'
import { play } from './sound'
import '@fontsource-variable/nunito'
import '@fontsource-variable/baloo-2'
import './style.css'

const modeKeys = Object.keys(modes) as Mode[]
const levels = ['Leicht', 'Mittel', 'Schwer']
const defaults = { goal: 10, level: 1, guessCity: false }
type Panel = Mode | 'stats' | 'leave'

function useLocal<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => {
    try { return JSON.parse(localStorage.getItem('geoquiz.' + key) || 'null') ?? initial }
    catch { return initial }
  })
  useEffect(() => {
    try { localStorage.setItem('geoquiz.' + key, JSON.stringify(value)) }
    catch { /* The game also works with browser storage disabled. */ }
  }, [key, value])
  return [value, set] as const
}

function Artwork({ mode }: { mode: Mode }) {
  return <div className={'art ' + mode}>
    <Sparkles/>
    <img src={'./art/' + mode + '.webp'} alt="" draggable="false"/>
  </div>
}

function Home({ open }: { open: (mode: Mode) => void }) {
  return <main className="home">
    <Scenery/>
    <div className="intro">
      <h1>Bereit für die <span>Welt?</span></h1>
      <p>Wähle deinen Spielmodus</p>
    </div>
    <div className="cards">
      {modeKeys.map(mode => <button key={mode} className={'card ' + mode} onClick={() => open(mode)}>
        <Artwork mode={mode}/>
        <div className="card-text">
          <div><h2>{modes[mode].title}</h2><p>{modes[mode].description}</p></div>
          <span className="arrow"><ChevronRight strokeWidth={3.2} size={22}/></span>
        </div>
      </button>)}
    </div>
    <button className="soft random" onClick={() => open(modeKeys[Math.floor(Math.random()*modeKeys.length)])}>
      <Dices size={23} strokeWidth={2.5}/> Zufälliger Modus
    </button>
  </main>
}

function Modal({ close, children }: { close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="modal-heading" onCancel={e => { e.preventDefault(); close() }}
    onClick={e => { if (e.target === ref.current) close() }}>
    <div className="modal-body">
      <button className="icon close" onClick={close} aria-label="Schließen"><X/></button>
      {children}
    </div>
  </dialog>
}

function Setup({ mode, settings, start }: { mode: Mode; settings: Settings; start: (s: Settings) => void }) {
  const [level, setLevel] = useState(settings.level)
  const [goal, setGoal] = useState(String(settings.goal))
  const [guessCity, setGuessCity] = useState(settings.guessCity)
  const valid = Number.isInteger(+goal) && +goal >= 1 && +goal <= 100
  return <form onSubmit={e => { e.preventDefault(); if (valid) start({level, goal: +goal, guessCity}) }}>
    <Artwork mode={mode}/>
    <div className="form-content">
      <h2 id="modal-heading">{modes[mode].title}</h2>
      {mode === 'capitals' && <fieldset>
        <legend>Was möchtest du erraten?</legend>
        <div className="segments">
          {['Land', 'Hauptstadt'].map((label,i) => <button type="button" key={label}
            aria-pressed={guessCity === !!i} onClick={() => setGuessCity(!!i)}>{label}</button>)}
        </div>
      </fieldset>}
      <fieldset>
        <legend>Schwierigkeit</legend>
        <div className="segments">
          {levels.map((label,i) => <button type="button" key={label} aria-pressed={level === i+1}
            onClick={() => setLevel(i+1)}>{label}</button>)}
        </div>
      </fieldset>
      <fieldset>
        <legend>Richtige Antworten zum Sieg</legend>
        <div className="goal">
          {[5,10,20].map(n => <button key={n} type="button" onClick={() => setGoal(String(n))}
            aria-pressed={+goal === n}>{n}</button>)}
          <div className="stepper">
            <button type="button" aria-label="Ziel verringern" disabled={+goal <= 1}
              onClick={() => setGoal(String(Math.min(+goal - 1,100)))}><Minus size={18}/></button>
            <input aria-label="Rundenziel" inputMode="numeric" pattern="[0-9]*" maxLength={3}
              value={goal} onFocus={e => e.target.select()} onChange={e => setGoal(e.target.value.replace(/\D/g,''))}/>
            <button type="button" aria-label="Ziel erhöhen" disabled={+goal >= 100}
              onClick={() => setGoal(String(+goal + 1))}><Plus size={18}/></button>
          </div>
        </div>
        {!valid && <p role="alert">Wähle eine Zahl von 1 bis 100.</p>}
      </fieldset>
      <button type="submit" className="primary" disabled={!valid}><Play size={19} fill="currentColor"/>Runde starten</button>
    </div>
  </form>
}

function Statistics({ stats }: { stats: Stats }) {
  const completed = Object.values(stats).reduce((sum, s) => sum + s.completed, 0)
  return <section className="summary">
    <Trophy className="trophy" size={54}/>
    <h2 id="modal-heading">Deine Statistik</h2>
    <p>{completed ? completed + (completed === 1 ? ' Runde gespielt' : ' Runden gespielt') : 'Hier siehst du deine abgeschlossenen Runden.'}</p>
    <ul>{modeKeys.map(mode => {
      const row = stats[mode]
      return <li key={mode}><img width="40" height="38" alt="" src={'./art/'+mode+'.webp'}/>
        {modes[mode].title} <strong>{row ? Math.round(row.correct/row.attempts*100)+' %' : '–'}</strong>
      </li>
    })}</ul>
    <p>Trefferquote pro Spielmodus auf diesem Gerät</p>
  </section>
}

function Quiz({ round, answer, proceed }: { round: Round; answer: (p: Place) => void; proceed: () => void }) {
  const { mode, target, correct, goal, guessCity, attempts, answer: picked } = round
  const won = picked === target
  const src = illustration(round)
  const prompt = {
    flags: 'Welche Flagge gehört zu diesem Land?',
    capitals: guessCity ? 'Wie heißt die Hauptstadt?' : 'Zu welchem Land gehört diese Hauptstadt?',
    outlines: 'Welches Land ist das?',
    continents: 'Welches Land ist markiert?',
    states: 'Welcher Bundesstaat ist markiert?',
  }[mode]
  const progress = correct / goal * 100
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (picked) next.current?.focus({preventScroll:true}) }, [picked])
  return <main className="quiz panel">
    <div className="quiz-top"><span>{modes[mode].title} · {levels[round.level-1]}</span>
      <strong><Target size={19}/> {correct} / {goal}</strong>
    </div>
    <div className="track"><div style={{width: progress+'%'}}/></div>
    <div className="question">
      {src ? <>
        <h1>{prompt}</h1>
        <figure><img key={src} src={src} alt={mode === 'outlines' ? 'Länderumriss' : 'Karte mit rot markiertem Gebiet'}/>
          {mode === 'continents' && <figcaption><Globe2 size={15}/>{target.region}</figcaption>}</figure>
      </> : <>
        <p>{prompt}</p>
        <h1>{mode === 'capitals' && !guessCity ? target.capital : target.name}</h1>
      </>}
    </div>
    <div className={'answers ' + mode} key={attempts - Number(!!picked)}>
      {round.options.map((place,i) => {
        const right = picked && target === place
        const wrong = picked === place && !right
        const label = optionLabel(round, place)
        return <button key={place.id} disabled={!!picked} onClick={() => answer(place)}
          className={right ? 'right' : wrong ? 'wrong' : ''}>
          {mode === 'flags' ? <><img src={'./generated/flags/'+place.id+'.svg'} alt={'Flagge '+(i+1)}/>
            {picked && <small>{label}</small>}</> : label}
          {(right || wrong) && <span className="badge">{right ? <Check size={18}/> : <X size={18}/>}</span>}
        </button>
      })}
    </div>
    <div className="feedback" aria-live="polite">
      {picked && <>
        <strong className={won ? 'positive' : 'negative'}>{won ? 'Richtig!' : 'Richtig wäre ' + optionLabel(round, target) + '.'}</strong>
        <button ref={next} className="primary" onClick={proceed}>{correct === goal ? 'Zum Ergebnis' : 'Weiter'} <ArrowRight size={20}/></button>
      </>}
    </div>
  </main>
}

function App() {
  const [panel, setPanel] = useState<Panel>()
  const [round, setRound] = useState<Round>()
  const [finished, setFinished] = useState(false)
  const leaving = useRef(false)
  const [sound, setSound] = useLocal('sound', true)
  const [darkMode, setDarkMode] = useLocal('dark', document.documentElement.dataset.theme === 'dark')
  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', darkMode ? '#0c1932' : '#e7f6ff')
  }, [darkMode])
  const [stats, setStats] = useLocal<Stats>('stats', {})
  const [settings, saveSettings] = useLocal<Partial<Record<Mode, Settings>>>('settings', {})

  function home() {
    setRound(undefined)
    setFinished(false)
    setPanel(undefined)
    window.scrollTo(0,0)
  }
  function closePanel() {
    if (history.state?.geo === 'panel') history.back()
    else setPanel(undefined)
  }
  function openPanel(value: Panel) {
    history.pushState({geo:'panel'}, '')
    setPanel(value)
  }
  function start(mode: Mode, s: Settings) {
    saveSettings({ ...settings, [mode]: {goal:s.goal, level:s.level, guessCity:s.guessCity} })
    history.replaceState({geo:'round'}, '')
    setPanel(undefined)
    setFinished(false)
    setRound(nextQuestion(mode, {goal:s.goal, level:s.level, guessCity:s.guessCity}))
    window.scrollTo(0,0)
  }

  useEffect(() => {
    function back() {
      if (leaving.current) {
        leaving.current = false
        home()
      } else if (panel === 'leave') {
        history.pushState({geo:'round'}, '')
        setPanel(undefined)
      } else if (panel) setPanel(undefined)
      else if (round && !finished) {
        history.pushState({geo:'round'}, '')
        setPanel('leave')
      } else home()
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [round, panel, finished])

  function answer(place: Place) {
    if (!round || round.answer) return
    const updated = answerQuestion(round, place)
    setRound(updated)
    const done = updated.correct === round.goal
    if (done) setStats(updateStats(stats, updated))
    if (sound) play(done ? [523,659,784,1047] : place === round.target ? [523,784] : [294,220])
  }
  function proceed() {
    if (!round) return
    if (round.correct === round.goal) setFinished(true)
    else setRound(nextQuestion(round.mode, round, round))
    window.scrollTo(0,0)
  }
  function exitRound() {
    if (finished) history.back()
    else setPanel('leave')
  }
  return <>
    <header>
      <button className="brand" onClick={() => round ? exitRound() : window.scrollTo(0,0)} aria-label="GeoQuiz Startseite">
        <img src="./art/earth.webp" alt=""/><span>Geo<b>Quiz</b></span>
      </button>
      <div className="actions">
        <button className="soft icon" onClick={() => setDarkMode(!darkMode)}
          aria-label={darkMode ? 'Hellen Modus einschalten' : 'Dunklen Modus einschalten'}>
          {darkMode ? <Sun/> : <Moon/>}
        </button>
        <button className="soft icon" onClick={() => { setSound(!sound); if (!sound) play([523,659]) }}
          aria-label={sound ? 'Ton ausschalten' : 'Ton einschalten'}>{sound ? <Volume2/> : <VolumeX/>}</button>
        {round ? <button className="soft" onClick={exitRound}><X size={20}/>{finished ? 'Schließen' : 'Beenden'}</button> :
          <button className="soft" onClick={() => openPanel('stats')}><ChartNoAxesColumn size={21} strokeWidth={3}/>Statistik</button>}
      </div>
    </header>
    {!round ? <Home open={openPanel}/> : finished ?
      <main className="summary panel">
        <Trophy className="trophy" size={72}/><h1>Ziel erreicht!</h1>
        <p>{modes[round.mode].title} · {levels[round.level-1]}</p>
        <div className="score">{Math.round(round.correct/round.attempts*100)} %</div>
        <p>{round.correct} von {round.attempts} richtig beantwortet</p>
        <button className="primary" onClick={() => start(round.mode, round)}><RotateCcw size={20}/>Nochmal spielen</button>
        <button className="secondary" onClick={exitRound}><House size={20}/>Zur Spielauswahl</button>
      </main> : <Quiz round={round} answer={answer} proceed={proceed}/>}
    {panel && <Modal close={closePanel}>
      {panel === 'stats' ? <Statistics stats={stats}/> : panel === 'leave' ?
        <section className="summary">
          <Flag size={40}/><h2 id="modal-heading">Runde beenden?</h2>
          <p>{round?.correct === round?.goal ? 'Dein Ergebnis wurde gespeichert.' : 'Dein Fortschritt in dieser Runde geht verloren.'}</p>
          <button className="primary" onClick={closePanel}>Weiterspielen</button>
          <button className="secondary" onClick={() => { leaving.current = true; history.back() }}>Runde beenden</button>
        </section> :
        <Setup mode={panel} settings={settings[panel] ?? defaults} start={s => start(panel, s)}/>}
    </Modal>}
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
