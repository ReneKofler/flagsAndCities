import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft, ArrowRight, ChartNoAxesColumn, Check, ChevronRight, Dices, Flag, Globe2,
  House, Minus, Moon, Play, Plus, RotateCcw, Sun, Target, Trophy, Volume2, VolumeX, X,
} from 'lucide-react'
import {
  answerQuestion, continents, illustration, modes, newEndless, nextQuestion, optionLabel, updateStats,
  type Endless, type Mode, type Place, type Round, type Score, type Settings, type Stats,
} from './game.ts'
import { ContinentOptions, EndlessQuiz, StateOptions } from './StateGames'
import { Scenery, Sparkles } from './Scenery'
import { InstallButton } from './install'
import { play } from './sound'
import '@fontsource-variable/nunito'
import '@fontsource-variable/baloo-2'
import './style.css'

const modeKeys = Object.keys(modes) as Mode[]
const levels = ['Leicht', 'Mittel', 'Schwer']
const defaults = { goal: 10, level: 1, guessCity: false }
const tiles = { ...modes, maps: {title:'Karten', description:'Länderumrisse & US-Staaten'} }
const homeModes = ['flags','capitals','maps','continents','neighbors','facts'] as const
type Tile = keyof typeof tiles
type Panel = Tile | 'stats' | 'leave'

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

function Artwork({ mode }: { mode: Tile }) {
  return <div className={'art ' + mode}>
    <Sparkles/>
    {mode === 'maps' ? <><img src="./art/outlines.webp" alt=""/><img src="./art/states.webp" alt=""/></>
      : <img src={'./art/' + mode + '.webp'} alt="" draggable="false"/>}
  </div>
}

function Home({ open }: { open: (mode: Tile) => void }) {
  return <main className="home">
    <Scenery/>
    <div className="intro">
      <h1>Bereit für die <span>Welt?</span></h1>
      <p>Wähle deinen Spielmodus</p>
    </div>
    <div className="cards">
      {homeModes.map(mode => <button key={mode} className={'card ' + mode} onClick={() => open(mode)}>
        <Artwork mode={mode}/>
        <div className="card-text">
          <div><h2>{tiles[mode].title}</h2><p>{tiles[mode].description}</p></div>
          <span className="arrow"><ChevronRight strokeWidth={3.2} size={22}/></span>
        </div>
      </button>)}
    </div>
    <div className="home-actions">
      <button className="soft random" onClick={() => open(modeKeys[Math.floor(Math.random()*modeKeys.length)])}>
        <Dices size={23} strokeWidth={2.5}/> Zufälliger Modus
      </button>
      <InstallButton/>
    </div>
  </main>
}

function MapPicker({ select }: { select: (mode: Mode) => void }) {
  return <section className="map-picker">
    <h2 id="modal-heading">Karten</h2>
    {(['outlines','states'] as const).map(mode =>
      <button key={mode} className={'card '+mode} onClick={()=> select(mode)}>
        <Artwork mode={mode}/>
        <div className="card-text"><div><h2>{modes[mode].title}</h2>
          <p>{modes[mode].description}</p></div><span className="arrow"><ChevronRight/></span></div>
      </button>)}
  </section>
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

function Setup({ mode, settings, start, saved, savedRegions }: {
  mode: Mode; settings: Settings; start: (s: Settings, reset?: boolean) => void; saved: number
  savedRegions: Record<string,Endless>
}) {
  const [level, setLevel] = useState(settings.level)
  const [goal, setGoal] = useState(String(settings.goal))
  const [guessCity, setGuessCity] = useState(settings.guessCity)
  const [variant, setVariant] = useState(settings.stateGame ?? 'map')
  const [continent, setContinent] = useState(settings.continent)
  const stateGame = mode === 'states' ? variant : undefined
  const fixedGoal = !!continent || (!!stateGame && stateGame !== 'map')
  const resume = continent ? savedRegions[continent]?.correct > 0 : stateGame === 'endless' && saved > 0
  const valid = fixedGoal || (Number.isInteger(+goal) && +goal >= 1 && +goal <= 100)
  const config = {level, goal: fixedGoal ? settings.goal : +goal, guessCity, stateGame, continent}
  return <form onSubmit={e => { e.preventDefault(); if (valid) start(config) }}>
    <Artwork mode={mode}/>
    <div className="form-content">
      <h2 id="modal-heading">{modes[mode].title}</h2>
      {stateGame && <StateOptions variant={stateGame} select={setVariant} saved={saved}/>}
      {mode === 'continents' && <ContinentOptions continent={continent} select={setContinent} saved={savedRegions}/>}
      {mode === 'capitals' && <fieldset>
        <legend>Was möchtest du erraten?</legend>
        <div className="segments">
          {['Land', 'Hauptstadt'].map((label,i) => <button type="button" key={label}
            aria-pressed={guessCity === !!i} onClick={() => setGuessCity(!!i)}>{label}</button>)}
        </div>
      </fieldset>}
      {!fixedGoal && <><fieldset>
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
          <div className={'stepper' + (valid && ![5,10,20].includes(+goal) ? ' custom' : '')}>
            <button type="button" aria-label="Ziel verringern" disabled={+goal <= 1}
              onClick={() => setGoal(String(Math.min(+goal - 1,100)))}><Minus size={18}/></button>
            <input aria-label="Rundenziel" inputMode="numeric" pattern="[0-9]*" maxLength={3}
              value={goal} onFocus={e => e.target.select()} onChange={e => setGoal(e.target.value.replace(/\D/g,''))}/>
            <button type="button" aria-label="Ziel erhöhen" disabled={+goal >= 100}
              onClick={() => setGoal(String(+goal + 1))}><Plus size={18}/></button>
          </div>
        </div>
        {!valid && <p role="alert">Wähle eine Zahl von 1 bis 100.</p>}
      </fieldset></>}
      <button type="submit" className="primary" disabled={!valid}><Play size={19} fill="currentColor"/>
        {resume ? 'Fortsetzen' : 'Runde starten'}</button>
      {resume && <button className="secondary" type="button" onClick={() => start(config, true)}>Neu anfangen</button>}
    </div>
  </form>
}

function Statistics({ stats }: { stats: Stats }) {
  const completed = Object.values(stats).reduce((sum, s) => sum + s.completed, 0)
  const rate = (score?: Score) => score?.attempts ? Math.round(score.correct/score.attempts*100)+' %' : '–'
  const playedRegions = continents.filter(name=>stats['continents.'+name])
  const hasLegacy = modeKeys.some(mode => {
    const row = stats[mode]
    return row && row.completed > Object.values(row.levels ?? {}).reduce((sum,s) => sum+s.completed, 0)
  })
  return <section className="summary stats">
    <Trophy className="trophy" size={54}/>
    <h2 id="modal-heading">Deine Statistik</h2>
    <p>{completed ? completed + (completed === 1 ? ' Runde gespielt' : ' Runden gespielt') : 'Hier siehst du deine abgeschlossenen Runden.'}</p>
    <table aria-label="Trefferquote nach Schwierigkeit">
      <thead><tr><th>Spielmodus</th>{levels.map(l => <th key={l}>{l}</th>)}<th>Gesamt</th></tr></thead>
      <tbody>{modeKeys.map(mode => {
        const row = stats[mode]
        return <tr key={mode}>
          <th scope="row">{mode === 'states' ? 'USA · Karte' : modes[mode].title}</th>
          {levels.map((l,i) => <td key={l}>{rate(row?.levels?.[i+1])}</td>)}
          <td>{rate(row)}</td>
        </tr>
      })}
      <tr className="all-states"><th colSpan={5}>Alle 50 Bundesstaaten · ohne Stufen</th></tr>
      <tr><th colSpan={4} scope="row">USA · Endlos</th><td>{rate(stats['states.endless'])}</td></tr>
      <tr><th colSpan={4} scope="row">USA · Hauptstädte</th><td>{rate(stats['states.capitals'])}</td></tr>
      {playedRegions.length > 0 && <tr className="all-states"><th colSpan={5}>Kontinentkarte · Endlos</th></tr>}
      {playedRegions.map(region=><tr key={region}><th colSpan={4} scope="row">{region}</th>
        <td>{rate(stats['continents.'+region])}</td></tr>)}
      </tbody>
    </table>
    <p>Trefferquote auf diesem Gerät</p>
    {hasLegacy && <p>Frühere Runden ohne gespeicherte Stufe zählen nur für „Gesamt“.</p>}
  </section>
}

function Quiz({ round, answer, proceed }: { round: Round; answer: (p: Place) => void; proceed: () => void }) {
  const { mode, target, solution, correct, goal, guessCity, attempts, answer: picked } = round
  const won = picked === solution
  const src = illustration(round)
  const capitals = round.stateGame === 'capitals'
  const prompt = {
    flags: 'Welche Flagge gehört zu diesem Land?',
    capitals: guessCity ? 'Wie heißt die Hauptstadt?' : 'Zu welchem Land gehört diese Hauptstadt?',
    outlines: 'Welches Land ist das?',
    continents: 'Welches Land ist markiert?',
    states: capitals ? 'Wie heißt die Hauptstadt von ' + target.name + '?' : 'Welcher Bundesstaat ist markiert?',
    neighbors: 'Welches Land teilt eine Landgrenze mit diesem Staat?',
    facts: target.category,
  }[mode]
  const progress = correct / goal * 100
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (picked && window.matchMedia('(pointer: fine)').matches) next.current?.focus({preventScroll:true})
  }, [picked])
  return <main className="quiz panel">
    <div className="quiz-top"><span>{capitals ? 'USA · Hauptstädte' : modes[mode].title + ' · ' + levels[round.level-1]}</span>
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
        <h1 className={mode==='facts' ? 'fact-question' : undefined}>
          {target.question ?? (mode === 'capitals' && !guessCity ? target.capital : target.name)}
        </h1>
      </>}
    </div>
    <div className="feedback">
      <strong role="status" className={picked ? won ? 'positive' : 'negative' : ''}>
        {!picked ? 'Wähle eine Antwort' : won ? 'Richtig!' : <>Leider falsch<span className="sr-only">. Richtig wäre {optionLabel(round, solution)}.</span></>}
      </strong>
      <button ref={next} className="primary" disabled={!picked} onClick={proceed}>
        {correct === goal ? 'Zum Ergebnis' : 'Weiter'} <ArrowRight size={20}/>
      </button>
    </div>
    <div className={'answers ' + mode} key={attempts - Number(!!picked)}>
      {round.options.map((place,i) => {
        const right = picked && solution === place
        const wrong = picked === place && !right
        const label = optionLabel(round, place)
        return <button key={place.id} disabled={!!picked} onClick={() => answer(place)}
          className={right ? 'right' : wrong ? 'wrong' : ''}>
          {mode === 'flags' ? <><img src={'./generated/flags/'+place.id+'.svg'} alt={'Flagge '+(i+1)}/>
            <small>{picked ? label : String.fromCharCode(65+i)}</small></> : label}
          {(right || wrong) && <span className="badge">{right ? <Check size={18}/> : <X size={18}/>}</span>}
        </button>
      })}
    </div>
  </main>
}

function App() {
  const [panel, setPanel] = useState<Panel>()
  const [round, setRound] = useState<Round | Endless>()
  const [saved, saveEndless] = useLocal<Endless | null>('states.endless', null)
  const [savedRegions, saveRegions] = useLocal<Record<string,Endless>>('continents.endless', {})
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
  function saveProgress(game: Endless) {
    const active = game.correct > 0 && game.correct < game.goal
    if (game.mode === 'states') return saveEndless(active ? game : null)
    const next = {...savedRegions}
    if (active) next[game.continent] = game
    else delete next[game.continent]
    saveRegions(next)
  }
  function start(mode: Mode, s: Settings, reset = false) {
    const config = {goal:s.goal, level:s.level, guessCity:s.guessCity, stateGame:s.stateGame, continent:s.continent}
    if (!reset) saveSettings({ ...settings, [mode]: config })
    history.replaceState({geo:'round'}, '')
    setPanel(undefined)
    setFinished(false)
    if (s.stateGame === 'endless' || s.continent) {
      const progress = s.continent ? savedRegions[s.continent] : saved
      const game = !reset && progress ? progress : newEndless(s.continent)
      if (reset) saveProgress(game)
      setRound(game)
    } else setRound(nextQuestion(mode, config))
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

  function record(updated: Round | Endless) {
    if (!round) return
    setRound(updated)
    const done = updated.correct === round.goal
    if ('found' in updated) {
      saveProgress(updated)
      if (done) {
        setFinished(true)
        window.scrollTo(0,0)
      }
    }
    if (done) setStats(updateStats(stats, updated))
    if (sound) play(done ? [523,659,784,1047] : updated.correct > round.correct ? [523,784] : [294,220])
  }
  function answer(place: Place) {
    if (!round || 'found' in round || round.answer) return
    record(answerQuestion(round, place))
  }
  function proceed() {
    if (!round || 'found' in round || !round.answer) return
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
        <p>{'found' in round ? (round.continent ?? 'USA') + ' · Endlos' : round.stateGame === 'capitals'
          ? 'USA · Hauptstädte' : modes[round.mode].title + ' · ' + levels[round.level-1]}</p>
        <div className="score">{Math.round(round.correct/round.attempts*100)} %</div>
        <p>{'found' in round ? 'Alle ' + round.goal + (round.continent ? ' Länder' : ' Bundesstaaten') + ' gefunden!'
          : round.correct + ' von ' + round.attempts + ' richtig beantwortet'}</p>
        <button className="primary" onClick={() => start(round.mode, round, true)}><RotateCcw size={20}/>Nochmal spielen</button>
        <button className="secondary" onClick={exitRound}><House size={20}/>Zur Spielauswahl</button>
      </main> : 'found' in round ? <EndlessQuiz round={round} update={record}/> :
        <Quiz round={round} answer={answer} proceed={proceed}/>}
    {panel && <Modal close={closePanel}>
      {panel === 'maps' ? <MapPicker select={setPanel}/> : panel === 'stats' ? <Statistics stats={stats}/> : panel === 'leave' ?
        <section className="summary">
          <Flag size={40}/><h2 id="modal-heading">Runde beenden?</h2>
          <p>{round && 'found' in round ? 'Du kannst diese Runde später hier fortsetzen.' :
            round?.correct === round?.goal ? 'Dein Ergebnis wurde gespeichert.' : 'Dein Fortschritt in dieser Runde geht verloren.'}</p>
          <button className="primary" onClick={closePanel}>Weiterspielen</button>
          <button className="secondary" onClick={() => { leaving.current = true; history.back() }}>Runde beenden</button>
        </section> :
        <>
          {(panel==='outlines' || panel==='states') &&
            <button className="icon close back" aria-label="Zur Kartenauswahl" onClick={()=>setPanel('maps')}><ArrowLeft/></button>}
          <Setup key={panel} mode={panel} settings={settings[panel] ?? defaults} saved={saved?.correct ?? 0} savedRegions={savedRegions}
            start={(s,reset) => start(panel, s, reset)}/>
        </>}
    </Modal>}
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
