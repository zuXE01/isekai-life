import { useState } from 'react'
import { useStore } from 'zustand'
import { beginLife, rerollOffers, rollOrigin } from '../engine/origin'
import type { Content, GameState } from '../engine/types'
import { createSlots, numbers, type Opening, type Slot } from '../platform/slots'
import { createGameStore, type GameStore } from '../store/game'
import App from './App'

type Slots = ReturnType<typeof createSlots>
const resume = 'isekai-life/opening'
type Page = 'title' | 'settings' | 'endings' | { n: Slot, opening: Opening } | { n: Slot, store: GameStore }

function Play({ store, content, back, restart }: {
  store: GameStore, content: Content, back: () => void, restart: (game: GameState) => void
}) {
  const locked = useStore(store, s => s.actionInProgress || s.saveError || !s.game)
  return <div className="session">
    <button className="return-title" disabled={locked} onClick={back}>Bloodlines</button>
    <App store={store} content={content} restart={() => {
      const game = store.getState().game
      if (!locked && game) restart(game)
    }} />
  </div>
}

export default function Library({ content, slots }: { content: Content, slots: Slots }) {
  const [page, setPage] = useState<Page>(() => {
    const n = numbers.find(n => String(n) === localStorage.getItem(resume))
    if (n) {
      try {
        const value = slots.read(n)
        if (value && 'kind' in value) return { n, opening: value }
      } catch { /* The title identifies the unreadable slot and leaves it intact. */ }
    }
    return 'title'
  })
  const [meta, setMeta] = useState(slots.meta)
  const [error, setError] = useState('')
  function attempt(action: () => void) {
    try { setError(''); action() }
    catch { setError('Could not access this save. Check browser storage and try again.') }
  }
  function back() {
    localStorage.removeItem(resume)
    setMeta(slots.meta())
    setPage('title')
  }
  function opening(n: Slot, value: Opening) {
    slots.write(n, value)
    localStorage.setItem(resume, String(n))
    setPage({ n, opening: value })
  }
  function start(n: Slot, previous?: GameState) {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]
    opening(n, { kind: 'origin', step: 'earth', origin: rollOrigin(seed,content,slots.meta(),previous) })
  }
  function play(n: Slot, game: GameState) {
    localStorage.removeItem(resume)
    const store = createGameStore({
      async load() { return JSON.stringify(game) },
      async save(raw) { slots.write(n, JSON.parse(raw)) },
      async backup(raw) { slots.backup(n,raw) },
      async clear() { slots.remove(n) },
    },content)
    setPage({ n, store })
    void store.getState().init()
  }
  function screen() {
    if (page === 'title') return <>
      <h1>Isekai Life</h1><h2>Bloodlines</h2>
      {numbers.map(n => {
        let value
        try { value = slots.read(n) } catch { return <p key={n}>Slot {n} could not be read. Save preserved.</p> }
        const data = value
        return <section key={n}>
          <button onClick={() => attempt(() => !data ? start(n) : 'kind' in data ? opening(n,data) : play(n,data))}>
            Slot {n} · {!data ? 'New Life' : 'kind' in data ? 'Continue opening' :
              [data.life.name, data.bloodline.name, '· Age', data.life.age, data.life.alive ? '' : '· Ended'].join(' ')}
          </button>
          {data && !('kind' in data) && <details><summary>Family history · Generation {data.bloodline.generation}</summary>
            {data.bloodline.ancestors.map((a,i) => <p key={i}>{a.name} · Age {a.age} · {a.epitaph}</p>)}
          </details>}
          {data && <button onClick={() => attempt(() => {
            if (confirm('Delete slot ' + n + '? Shared endings will remain.')) { slots.remove(n); back() }
          })}>Delete slot {n}</button>}
        </section>
      })}
      <button onClick={() => setPage('endings')}>Endings · {meta.endingsUnlocked.length}/{content.endings.length}</button>
      <button onClick={() => setPage('settings')}>Settings</button>
    </>
    if (page === 'settings') return <><h1>Settings</h1>
      {(['largeText','reducedMotion'] as const).map(k => <label key={k}>
        <input type="checkbox" checked={meta.settings[k]} onChange={() => attempt(() => {
          const next = { ...meta, settings: { ...meta.settings, [k]: !meta.settings[k] } }
          slots.setMeta(next); setMeta(next)
        })}/>{k === 'largeText' ? 'Larger text' : 'Reduced motion'}</label>)}
      <button onClick={() => attempt(() => {
        if (confirm('Permanently delete all lives, backups, endings and settings?')) { slots.clearAll(); back() }
      })}>Delete everything</button></>
    if (page === 'endings') return <><h1>Endings</h1>{content.endings.map(e =>
      <p key={e.id}>{meta.endingsUnlocked.includes(e.id) ? e.title : 'Undiscovered'}</p>)}</>
    if ('store' in page) return <Play content={content} store={page.store} back={() => attempt(back)}
      restart={game => attempt(() => start(page.n,game))}/>
    const { n, opening: value } = page
    const { origin, step } = value
    const life = origin.game.life
    const change = (patch: Partial<Opening>) => attempt(() => opening(n,{ ...value,...patch }))
    if (step === 'earth') return <><h1>Your last day on Earth</h1>
      <p>{content.names.earthDeaths.find(d => d.id === life.origin.earthDeath)?.text}</p>
      <button onClick={() => change({step:'goddess'})}>Open your eyes</button></>
    if (step === 'goddess') return <><h1>The goddess offers a gift</h1><p>Favour · 0</p>
      {origin.offers.map(id => {
        const skill = content.skills.find(s => s.id === id)
        return skill && <section key={id}><h2>{skill.name} · {skill.tier}</h2><p>{skill.text}</p>
          <button onClick={() => change({step:'rebirth', chosen:id})}>Choose {skill.name}</button></section>
      })}
      {!origin.rerolls && <button onClick={() => change({origin:rerollOffers(origin,content)})}>Ask for other gifts (1 left)</button>}</>
    return <><h1>Reborn as {life.name}</h1><p>{life.log[0]?.text}</p>
      <p>Your gift · {content.skills.find(s => s.id === value.chosen)?.name}</p>
      <button onClick={() => attempt(() => {
        const game = beginLife(origin,value.chosen!,content,slots.meta())
        slots.write(n,game); play(n,game)
      })}>Begin</button></>
  }
  const playing = typeof page === 'object' && 'store' in page
  return <div className={meta.settings.reducedMotion ? 'still' : ''}>
    {error && <div role="alert">{error}</div>}
    <div className={playing ? '' : 'library'}>
      {screen()}
      {!playing && page !== 'title' && <button onClick={() => attempt(back)}>Back to title</button>}
    </div>
    {meta.settings.largeText && <style>{'html { font-size: 120% }'}</style>}
  </div>
}
