import {AWAKEN_BASE} from '../engine/magic'
import {newGame} from '../engine/life'
import AppearanceEditor from './components/AppearanceEditor'
import Pull, { type Pulled } from './components/Pull'
import EndingsScreen from './screens/EndingsScreen'
import BloodlineScreen from './screens/BloodlineScreen'
import { useEffect } from 'react'
import { webPurchases, type PurchaseService } from '../platform/purchases'
import { webAds, reward, mayInterrupt, type AdService } from '../platform/ads'
import { cached, restore, entitlementKey, type Entitlements } from '../platform/entitlements'
import ShopScreen from './screens/ShopScreen'
import type { CSSProperties } from 'react'
import { motion } from './motion'
import { armsFor, raceField } from './heraldry/arms'
import ShieldView from './heraldry/ShieldView'
import { useState } from 'react'
import { tierLabel } from '../engine/tiers'
import { useStore } from 'zustand'
import { beginLife, rerollOffers, rollOrigin } from '../engine/origin'
import type { Content, GameState } from '../engine/types'
import { createSlots, numbers, type Opening, type Slot } from '../platform/slots'
import { createGameStore, type GameStore } from '../store/game'
import App from './App'

type Slots = ReturnType<typeof createSlots>
const resume = 'isekai-life/opening'
type Page = 'shop' | 'title' | 'settings' | 'endings' | { n: Slot, opening: Opening } | { n: Slot, store: GameStore }

function Play({ store, content, back, restart }: {
  store: GameStore, content: Content, back: () => void, restart: (game: GameState) => void
}) {
  const locked = useStore(store, s => s.actionInProgress || s.saveError || !s.game)
  async function leave(next:()=>void){
    if(locked) return
    if(store.getState().revivalPending) await store.getState().acceptDeath()
    if(!store.getState().saveError) next()
  }
  return <div className="session">
    <button className="return-title" disabled={locked} onClick={()=>void leave(back)}>Bloodlines</button>
    <App store={store} content={content} restart={() => {
      const game = store.getState().game
      if (game) void leave(()=>restart(game))
    }} />
  </div>
}

export default function Library({ content,slots,ads=webAds,purchases=webPurchases }: {
  content:Content, slots:Slots, ads?:AdService, purchases?:PurchaseService
}) {
  const [rights,setRights]=useState(()=>cached(slots.db))
  // The web build has no store behind it, so there is nothing to show.
  const selling=purchases!==webPurchases
  const [waiting,setWaiting]=useState(false)
  const update=(next:Entitlements)=>{
    slots.db.setItem(entitlementKey,JSON.stringify(next))
    setRights(next)
  }
  useEffect(()=>{
    if(purchases===webPurchases) return
    let live=true
    void restore(purchases,cached(slots.db)).then(next=>{if(live) update(next)}).catch(()=>setError('Restore failed'))
    return ()=>{live=false}
  },[purchases,slots])
  const [page, setPage] = useState<Page>(() => {
    const n = numbers.find(n => String(n) === slots.db.getItem(resume))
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
  const [gift, setGift] = useState<Pulled>()
  function attempt(action: () => void) {
    try { setError(''); action() }
    catch { setError('Could not access this save. Check browser storage and try again.') }
  }
  function back() {
    slots.db.removeItem(resume)
    setMeta(slots.meta())
    setPage('title')
  }
  function opening(n: Slot, value: Opening) {
    slots.write(n, value)
    slots.db.setItem(resume, String(n))
    setPage({ n, opening: value })
  }
  function start(n: Slot, previous?: GameState) {
    const lastKey='isekai-life/last-interstitial'
    if(previous && mayInterrupt(previous.meta.totalLives,Number(slots.db.getItem(lastKey)),Date.now(),rights.removeAds)
      && ads.ready('interstitial')){
      slots.db.setItem(lastKey,String(Date.now()))
      void ads.showInterstitial().catch(()=>{})
    }
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]
    opening(n, { kind: 'origin', step: 'earth', origin: rollOrigin(seed,content,slots.meta(),meta.settings.freshWorld?undefined:previous) })
  }
  function play(n: Slot, game: GameState) {
    slots.db.removeItem(resume)
    let previous=game
    const store = createGameStore({
      async load() { return JSON.stringify(game) },
      async save(raw) {
        const next:GameState=JSON.parse(raw)
        // Keep the exact arms for each ancestor even if two lives share an ending.
        if(next.bloodline.generation===previous.bloodline.generation+1){
          const ancestor=next.bloodline.ancestors.at(-1)
          if(ancestor) ancestor.crest=armsFor(previous.life,previous.bloodline,content)
        }
        for(const [i,a] of next.bloodline.ancestors.entries()) a.crest??=previous.bloodline.ancestors[i]?.crest
        slots.write(n,next,next.endingId?armsFor(next.life,next.bloodline,content):undefined)
        previous=next
        await slots.flush()
      },
      async backup(raw) { slots.backup(n,raw) },
      async clear() { slots.remove(n) },
    },content,{ads,removeAds:rights.removeAds})
    setPage({ n, store })
    void store.getState().init()
  }
  function screen() {
    if(page==='shop') return <ShopScreen service={purchases} update={update}/>
    if (page === 'title') {
      let latest
      try { latest=slots.read(meta.lastSlot ?? 1) } catch { /* Show the slot-specific warning below. */ }
      return <>
      {latest && !('kind' in latest) && <ShieldView scale={4} arms={armsFor(latest.life,latest.bloodline,content)}/>}
      <h1 data-title>Isekai Life</h1><h2>Bloodlines</h2>
      {numbers.map(n => {
        let value
        try { value = slots.read(n) } catch { return <section key={n}><p>Slot {n} could not be read. Save preserved.</p>
          <button onClick={() => attempt(() => {
            if (confirm('Delete slot ' + n + '? It cannot be read now, but a later version of the game might.')) { slots.remove(n); back() }
          })}>Delete slot {n}</button></section> }
        const data = value
        const locked=n>3+rights.extraSlots
        if(locked && !data) return null
        if(locked && meta.lastSlot!==n) return <p key={n}>Slot {n} · {data && !('kind' in data)?data.life.name:'Opening'} · Locked</p>
        return <section key={n}>
          <button onClick={() => attempt(() => !data ? start(n) : 'kind' in data ? opening(n,data) : play(n,data))}>
            Slot {n} · {!data ? 'New Life' : 'kind' in data ? 'Continue opening' :
              [data.life.name, data.bloodline.name, '· Age', data.life.age, data.life.alive ? '' : '· Ended'].join(' ')}
          </button>
          {data && !('kind' in data) && <BloodlineScreen content={content} game={data}/>}
          {data && !locked && <button onClick={() => attempt(() => {
            if (confirm('Delete slot ' + n + '? Shared endings will remain.')) { slots.remove(n); back() }
          })}>Delete slot {n}</button>}
        </section>
      })}
      {slots.lost() && <section><p>An older save could not be opened. It has been kept.</p>
        <button onClick={() => attempt(() => {
          if (confirm('Delete the older save that could not be opened?')) { slots.forgetLost(); back() }
        })}>Delete older save</button></section>}
      <button onClick={() => setPage('endings')}>Endings · {meta.endingsUnlocked.length}/{content.endings.length}</button>
      {selling && <button onClick={()=>setPage('shop')}>Shop</button>}
      <button onClick={() => setPage('settings')}>Settings</button>
    </>
    }
    if (page === 'settings') return <><h1>Settings</h1>
      {selling && <button onClick={()=>setPage('shop')}>Shop</button>}
      {rights.frames.length>0 && <label>Shield frame<select value={meta.settings.frame??''}
        onChange={e=>attempt(()=>{
          const next={...meta,settings:{...meta.settings,frame:e.target.value}}
          slots.setMeta(next);setMeta(next)
        })}><option value="">None</option>{rights.frames.map(f=><option key={f}>{f}</option>)}</select></label>}
      <label><input type="checkbox" checked={!!meta.settings.freshWorld} onChange={()=>attempt(()=>{
        const next={...meta,settings:{...meta.settings,freshWorld:!meta.settings.freshWorld}}
        slots.setMeta(next);setMeta(next)
      })}/> Start a fresh world on reincarnation</label>
      {(['largeText','reducedMotion'] as const).map(k => <label key={k}>
        <input type="checkbox" checked={meta.settings[k]} onChange={() => attempt(() => {
          const next = { ...meta, settings: { ...meta.settings, [k]: !meta.settings[k] } }
          slots.setMeta(next); setMeta(next)
        })}/>{k === 'largeText' ? 'Larger text' : 'Reduced motion'}</label>)}
      <button className="danger" onClick={() => attempt(() => {
        if (confirm('Permanently delete all lives, backups, endings and settings?')) { slots.clearAll(); back() }
      })}>Delete everything</button></>
    if (page === 'endings') return <EndingsScreen content={content} unlocked={meta.endingsUnlocked} crests={meta.crests}/>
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
        return skill && <section key={id} data-ability-tier={skill.tier}><h2><b className="tier-name">{skill.name}</b> · Tier {tierLabel(skill.tier)}</h2><p>{skill.text}</p>
          <button disabled={waiting} onClick={() => { change({step:'rebirth', chosen:id}); setGift(skill) }}>Choose {skill.name}</button></section>
      })}
      {!origin.rerolls && <button onClick={() => change({origin:rerollOffers(origin,content)})}>Ask for other gifts (1 left)</button>}
      {origin.rerolls===1 && (rights.removeAds||ads.ready('reroll')) && <button disabled={waiting} onClick={async()=>{
        setWaiting(true)
        if(await reward(ads,'reroll',rights.removeAds)) change({origin:rerollOffers(origin,content,{extra:true})})
        else setError('Not available right now')
        setWaiting(false)
      }}>{rights.removeAds?'One extra reroll':'Watch an ad to reroll'}</button>}</>
    const customize=(patch:Partial<typeof life>)=>change({origin:{...origin,game:{...origin.game,life:{...life,...patch}}}})
    const race=content.races.find(r=>r.id===life.raceId)!
    return <><h1>Reborn as {life.name}</h1>
      <details className="creator"><summary>Customize this life</summary>
        <label>Name <input value={life.name} maxLength={24} onChange={e=>customize({name:e.target.value})}/></label>
        <label>Race <select value={race.id} onChange={e=>{
          const fresh=newGame(origin.game.seed,content,origin.game.meta,e.target.value)
          change({origin:{...origin,game:{...origin.game,rngState:fresh.rngState,life:{...fresh.life,name:life.name,appearance:life.appearance}}}})
        }}>{content.races.map(r=><option value={r.id} key={r.id}>{r.name}</option>)}</select></label>
        <p>{Object.entries(race.statMods).map(([k,v])=>k.toUpperCase()+' '+(v>0?'+':'')+v).join(' · ')||'Balanced stats · faster class training'} · {race.lifespan?race.lifespan+' years':'Ageless'}{life.magic.awakened?' · Innate magic':' · '+(AWAKEN_BASE[race.id]*100).toFixed(1)+'% base awakening chance each year from 5 until your class is revealed at 12'}</p>
        <AppearanceEditor key={race.id} life={life} busy={waiting} save={appearance=>customize({appearance})}/>
      </details><ShieldView scale={4} arms={{field:raceField(life.raceId,content),division:"plain",charges:[]}}/><p>{life.log[0]?.text}</p>
      <p>Your gift · {content.skills.find(s => s.id === value.chosen)?.name}</p>
      <button disabled={!life.name.trim()} onClick={() => attempt(() => {
        const game = beginLife(origin,value.chosen!,content,slots.meta())
        slots.write(n,game); play(n,game)
      })}>Begin</button></>
  }
  const playing = typeof page === 'object' && 'store' in page
  const durations=motion(meta.settings.reducedMotion)
  const timing=Object.fromEntries(Object.entries(durations).map(([key,ms])=>['--motion-'+key,ms+'ms'])) as CSSProperties
  return <div data-frame={rights.frames.includes(meta.settings.frame??'')?meta.settings.frame:undefined} style={timing} className={meta.settings.reducedMotion ? 'still' : ''}>
    {error && <div role="alert">{error}</div>}
    <div className={playing ? '' : 'library'}>
      {screen()}
      {!playing && page !== 'title' && <button disabled={waiting} data-back onClick={() => attempt(back)}>Back to title</button>}
    </div>
    {gift && <Pull ability={gift} content={content} close={() => setGift(undefined)}/>}
    {meta.settings.largeText && <style>{'html { font-size: 120% }'}</style>}
  </div>
}
