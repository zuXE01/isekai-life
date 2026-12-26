import { pathStatus } from '../../engine/paths'
import {useState} from 'react'
import {masters,openForms,routes} from '../../content/destiny'
import type {GameState,Content} from '../../engine/types'
import {Sheet} from '../kit'
import {jobLevelOf} from '../../engine/vocation'
import {EVOLVE_AT,FINAL_AT,tree} from '../../content/vocations'
import ClassTree from './ClassTree'
import Lore from './Lore'
import {rich,Monster} from './Rich'
import CastArt from './CastArt'
import {Ingredients} from './ItemIcon'
import ActivityIcon,{type ActivityIconName} from './ActivityIcon'

const tabs=['My life','World Chronicle','Lore','People','Bestiary','Skills','Classes','Pathways','Economy','Legends','Past lives']
export default function Journal({game,content:c,close}:{game:GameState,content:Content,close:()=>void}){
 const {life:l,world:w}=game
 const [tab,set]=useState('World Chronicle')
 const level=(id:string)=>l.jobs.find(j=>j.jobId===id)?.level
 const records=[...(w.history??[]),...w.deeds.map(d=>({...d,title:d.by,icon:'guild'})),
 ...game.news.filter(n=>!w.history?.some(h=>h.year===n.year&&h.text.includes(n.text))).map(n=>({...n,title:'Local news',icon:'relationships'}))]
 .reverse().sort((a,b)=>b.year-a.year)
 return <Sheet title="Journal" close={close}>
  <nav className="power-tabs">{tabs.map(t=><button key={t} aria-pressed={t===tab} onClick={()=>set(t)}>{t}</button>)}</nav>
  <h3>{tab}</h3>
  {tab==='World Chronicle'&&<>
    <p>Year {w.year} · Age {l.age}</p>
    {records.length===0&&<p>Your story begins in {c.kingdoms.find(k=>k.id===l.kingdom)?.name}. News arrives as time passes.</p>}
    {records.map((r,i)=><article className="world-row" key={i}>{r.title==='A new demon lord'?<Monster name="The Demon Lord" art="the_demon_lord" kingdom={l.kingdom}/>:<ActivityIcon name={r.icon as ActivityIconName} size={32}/>}<div><strong>{r.title}</strong> · Year {r.year}<p>{rich(r.text)}</p></div></article>)}
  </>}
  {tab==='Lore'&&<Lore game={game} content={c}/>}
  {tab==='My life'&&l.log.slice().reverse().map((e,i)=><p key={i}>Age {e.age} · {rich(e.text)}</p>)}
  {tab==='People'&&<>{!l.people.length&&<p>Meet someone through People.</p>}{l.people.map(p=><p key={p.id}>{p.name} · {p.role} · {p.alive?'Affinity '+p.affinity:'Remembered'}</p>)}</>}
  {tab==='Skills'&&<>{l.skills.map(s=>{
    const def=c.skills.find(k=>k.id===s.skillId)
    return <details key={s.skillId} data-ability-tier={s.tier}><summary><b className="tier-name">{def?.name}</b> · {s.tier}</summary>{def?.text}</details>
  })}{c.techniques.filter(t=>l.techniques.includes(t.id)).map(t=><p key={t.id}>{t.name} · {t.text}</p>)}</>}
  {tab==='Classes'&&(l.vocation||!l.jobs.length)&&<ClassTree life={l} content={c}/>}
  {tab==='Classes'&&(l.vocation||!l.jobs.length)&&<h3>Jobs</h3>}
  {tab==='Classes'&&c.jobs.filter(j=>l.vocation||!l.jobs.length?j.kind==='life'&&j.tier==='base':!j.vocation).map(j=><details key={j.id}><summary>{j.name} · {level(j.id)===undefined?j.tier:'Level '+level(j.id)}</summary>
   <p>{j.kind==='combat'?'Class':'Profession'} · {Object.entries(j.minStats).map(([k,v])=>k.toUpperCase()+' '+v).join(' · ')}{j.caster?' · Awaken mana':''}</p>
   {Object.entries(j.requires?.minJobLevel??{}).map(([id,v])=><p key={id}>Requires {c.jobs.find(x=>x.id===id)?.name} {v}</p>)}
  </details>)}
  {tab==='Pathways'&&c.paths.map(p=><details key={p.id}><summary>{p.name} · {pathStatus(l,p.id)}</summary>
   <p>{rich(p.text)}</p>{p.steps.map(s=><p key={s.step}>{s.step} · {l.flags['recipe_'+p.id+'_'+s.step]?<Ingredients ids={s.ingredients} items={c.items}/>:'Recipe unknown'}</p>)}
  </details>)}
  {tab==='Economy'&&<><p>{rich(l.gold+' gold')} · {l.properties.length} properties · {l.businesses.length} businesses</p>
   {l.properties.map(p=>{const d=c.properties.find(x=>x.id===p.propertyId);return <p key={p.uid}>{d?.name} · {rich('Upkeep '+d?.upkeep+' gold')}</p>})}
   {l.businesses.map(b=>{const d=c.businesses.find(x=>x.id===b.businessId);return <p key={b.uid}>{d?.name} · Level {b.level} · {rich('Base '+d?.baseIncome+' gold')}</p>})}
   {l.log.filter(e=>/salary|rent|income|tax|upkeep|profit|business/i.test(e.text)).slice(-15).reverse().map((e,i)=><p key={i}>{rich(e.text)}</p>)}</>}
  {tab==='Legends'&&<>
   <p>Practice a weapon or school to meet a teacher. Three years of lessons unlock a secret skill.</p>
   {masters.map(m=><details key={m.id}><summary>{l.flags['met_'+m.id]?m.name:'Unknown teacher'} · {m.discipline}</summary>
   {l.flags['met_'+m.id]?<><CastArt id={m.id}/><p>{m.art} · {w.flags['farewell_'+l.id+m.id]?'Deceased':l.flags['study_'+m.id]?'Apprentice '+(l.flags.apprentice_years??0)+'/3':l.skills.some(s=>s.skillId===m.id)?'Mastered':'Met at age '+l.flags['met_age_'+m.id]}</p></>:<p>Keep practicing {m.discipline}.</p>}</details>)}
   {l.inventory.filter(i=>i.soulName).map(i=><p key={i.uid}>Heirloom · {i.soulName}</p>)}</>}
  {tab==='Bestiary'&&c.regions.map(a=><details key={a.kingdom}><summary>{c.kingdoms.find(k=>k.id===a.kingdom)?.name}</summary>
    {[...a.common,...a.mythical,...a.giants].map(b=>{
      const seen=l.flags['seen_'+b.id]||l.flags['slain_'+b.id]
      const line=<span>{seen?b.name:'Unknown'} · {'power' in b?'Boss '+b.power:b.mythical?'Mythical':'Common'}{seen&&'danger' in b?' · Danger +'+b.danger:''}</span>
      return seen?<details className="cast-entry" key={b.id}><summary><Monster name={b.name} art={b.id} kingdom={a.kingdom}/>{line}</summary><CastArt id={b.id}/></details>:<div className="world-row" key={b.id}>{line}</div>
    })}</details>)}
  {tab==='Past lives'&&<><p>{game.meta.totalLives} past lives · Generation {game.bloodline.generation}</p>
    {w.history?.filter(r=>r.title.startsWith('Remembering ')).slice().reverse().map((r,i)=><p key={i}>{r.title} · {rich(r.text)}</p>)}
    {game.bloodline.ancestors.map((a,i)=><p key={i}>{a.name} · {a.age} years · {a.epitaph??a.endingId}</p>)}
    {game.meta.endingsUnlocked.map(id=><p key={id}>{c.endings.find(e=>e.id===id)?.title??id}</p>)}</>}
 </Sheet>
}

export function DestinyTree({life:l,content:c}:{life:GameState['life'],content:Content}){
 const goal=l.vocation?FINAL_AT:8
 return <><h3>Paths to ascension</h3><p>Match your active class to its path for +3 power and 10 extra XP per year. Reach class level {goal} and fully digest Step 0 to ascend in Train.</p>
 {routes.map(r=><details key={r.id} className="power-node"><summary>{r.name} → {r.apex}</summary>
  <div className="tree"><p>{c.jobs.find(j=>j.id===(l.vocation?tree[r.job].from[0]:r.base))?.name} · level {l.vocation?EVOLVE_AT:4}</p>
  <p>{r.name} · {Math.max(0,jobLevelOf(l,r.job))}/{goal}</p>
  <p>{r.path} · {l.path?.pathId===r.id?'Step '+l.path.step+' · '+l.path.digestion+'%':pathStatus(l,r.id)==='Closed'?'Closed by your pathway':'Discover in Train'}</p>
  <p>{r.apex} · {c.skills.find(s=>s.id===r.skill)?.text}</p></div></details>)}
 <p>These four pathways belong to no class. Any class can reach their final forms.</p>
 {openForms.map(r=><details key={r.id} className="power-node"><summary>{r.path} → {r.apex}</summary>
  <div className="tree"><p>{l.vocation?'Any class':'Any job'} · level {goal}</p>
  <p>{r.path} · {l.path?.pathId===r.id?'Step '+l.path.step+' · '+l.path.digestion+'%':pathStatus(l,r.id)==='Closed'?'Closed by your pathway':'Discover in Train'}</p>
  <p>{r.apex} · {c.skills.find(s=>s.id===r.skill)?.text}</p></div></details>)}</>
}
