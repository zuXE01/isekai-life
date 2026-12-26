import type {ActionOption} from '../../engine/actions'
import {roles} from '../../engine/career'
import {rich} from './Rich'
import {DestinyTree} from './Journal'
import { combinations } from '../../engine/resonance'
import { pathKnown, pathStatus } from '../../engine/paths'
import { higherCallings } from '../../engine/ascension'
import { useState, type ReactNode } from 'react'
import type { Content, Life } from '../../engine/types'
import { arts, grades, milestones, weaponStyle } from '../../engine/weapons'
import { describeGrowth, disciplines, guidance } from '../../engine/adaptation'
import { characterLevel } from '../../engine/effects'
import { jobLevelOf } from '../../engine/vocation'
import { SOVEREIGN_LEVEL } from '../../engine/skills'
import { Sheet } from '../kit'
import Abilities from './Abilities'
import ClassTree from './ClassTree'
import Tarot from './Tarot'
import { CallingName } from './Calling'
import { Ingredients } from './ItemIcon'

export default function Powers({life:l,content:c,close,train,practice,busy,act}:{practice?:ActionOption,busy?:boolean,act?:()=>void,life:Life,content:Content,close:()=>void,train:()=>void}){
  const [tab,set]=useState('Skills')
  const active=roles(l,c).combat
  const current=l.jobs.find(j=>j.jobId===active)
  const equipped=weaponStyle(l,c)?.type
  const [type,choose]=useState(equipped??'sword')
  const w=weaponStyle(l,c,type)!
  const job=(id:string)=>jobLevelOf(l,id)
  const apexAt=(level:number)=>l.vocation?20:level
  const old=<T,>(check:T)=>l.vocation?[]:[check]
  const rank=(id:string)=>l.mastery[id]?.rank??0
  const node=(title:string,detail:ReactNode,done:boolean)=> <details key={title} className={'power-node '+(done?'learned':'')}>
    <summary>{done?'✓ ':'◇ '}{title}</summary><p>{typeof detail==='string'?rich(detail):detail}</p></details>
  const goal=(title:string,checks:[string,boolean][])=> <section className="power-goal" key={title}><h3>{title} · {checks.filter(x=>x[1]).length}/{checks.length}</h3>
    {checks.map(([k,v])=><p key={k}>{v?'✓':'○'} {k}</p>)}</section>
  return <Sheet title="Powers" close={close}>
    <nav className="power-tabs">{['Skills','Schools','Weapons','Classes','Paths','Ascension','Secrets'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>set(t)}>{t}</button>)}</nav>
    {tab==='Skills' && <>
      <h3>Adaptive skill tree</h3><p>Open a node for its trigger. At 4 and 10 practices, the stronger branch wins on age-up.</p>
      {disciplines.map(d=>{
        const g=l.growth?.[d],info=describeGrowth(l,c,d)
        return <div className="tree" key={d}>
          {node(d+' · '+(info?.progress??'0/4'),guidance[d],!!g)}
          <div className="branches">{(info?.evidence??({skill:'Silver Tongue · Fortune Sense',magic:'Clear Mind · Spell Surge',martial:'Rooted Stance · Counterstep',sword:'Mirror Blade · Rending Arc'}[d])).split(' · ').map((s,i)=>node(s,guidance[d],!!g?.stage && g.branch===(i?'field':'study')))}</div>
          {node(info?.title??'Breakthrough',info?.effect??'First award at four practices. Two years between awards.',!!g?.stage)}
        </div>
      })}
      <h3>Combined techniques</h3>
      {combinations(l).map(r=>node(c.skills.find(s=>s.id===r.id)?.name??r.id,r.hint+'. '+c.skills.find(s=>s.id===r.id)?.text,r.learned))}
      <Abilities life={l} content={c}/>
    </>}
    {tab==='Schools' && <>
      <p>Discover a school, then enroll in Train. Only your enrolled school earns annual XP. Pass the final trial before joining another.</p>
      {c.schools.map(s=><details key={s.id}><summary>{s.name} · {rank(s.id)===s.maxRank?'Graduate':l.enrollment===s.id?'Enrolled':l.magic.knownSchools.includes(s.id)?'Discovered':'Locked'} · {rank(s.id)}/{s.maxRank}</summary>
      <div className="tree">{c.techniques.filter(t=>t.school===s.id).sort((a,b)=>a.circle-b.circle).map(t=>node(t.name,'Rank '+t.circle+' · '+t.manaCost+' mana. '+t.text,l.techniques.includes(t.id)))}</div></details>)}
    </>}
    {tab==='Weapons' && <>
      <label>Weapon discipline <select value={type} onChange={e=>choose(e.target.value)}>{Object.keys(arts).map(t=><option key={t}>{t}</option>)}</select></label>
      <h3>{w.grade} · {w.name} {type===equipped?'· Equipped':''}</h3>
      <p>{w.points} mastery · {w.drills} drills · {w.fights} fights</p>
      <p>Equip this weapon and train, duel, hunt, quest or enter a dungeon. Each rank above F adds one power. The more frequent activity determines the C branch.</p>
      <div className="tree">
        {node(arts[type][0],'Equip a '+type+' to start.',w.points>0)}
        <div className="branches">{node(arts[type][1],'C · More drills or a tie. +1 in duels.',w.level>=3&&w.branch===1)}{node(arts[type][2],'C · More fights. +1 on expeditions.',w.level>=3&&w.branch===2)}</div>
        {node(arts[type][3],'S · +1 in both duels and expeditions.',w.level>=6)}
      </div>
      {grades.map((g,i)=><span key={g} data-weapon-rank={g} className="grade">{w.level>=i?'✓ ':''}{g} · {milestones[i]}</span>)}
    </>}
    {tab==='Classes'&&<>
      <p>{l.vocation || !l.jobs.length ? 'Work any job you like. It pays, but only your class levels make you stronger. Your class gains' : 'Declare a combat class in Train after your Calling. Paid work uses a separate profession. Your active class gains'} {l.raceId==='human'?24:20} XP per year.</p>
      {current&&practice&&act&&<button className="choice" disabled={busy||!practice.enabled} onClick={act}>{practice.label}
        <small> · Level {current.level} · {active===l.focusJob?l.xp:l.career?.bank[active!]??0} XP · {l.actionPoints} AP left {practice.reason}</small></button>}
      {(l.vocation || !l.jobs.length) && <ClassTree life={l} content={c}/>}
      <DestinyTree life={l} content={c}/>
      {goal('Hero',[[`Paladin ${apexAt(10)} or Spellblade ${apexAt(10)} with 50 karma`,job('paladin')>=apexAt(10)||job('spellblade')>=apexAt(10)&&l.stats.kar>=50],...old<[string,boolean]>(['Strength 70',l.stats.str>=70]),['Invitation',!!l.flags.apex_hero_offered]])}
      {goal('Sage',[['Mage line '+apexAt(15),job('mage')>=apexAt(15)],['Magic school rank 5',c.schools.some(s=>s.kind==='magic'&&rank(s.id)>=5)],...old<[string,boolean]>(['Magic 70',l.stats.mag>=70]),['Invitation',!!l.flags.apex_sage_offered]])}
    </>}
    {tab==='Paths'&&<>
      <p>From age 16, discover a path in Train or through a story. Research the recipe, loot or commission materials, then brew. Drink under Gear → Vials. You can take only one Path per life. Discovering it closes the others.</p>
      <p>Embody or follow your role until digestion reaches 100%, or the next drink costs extra sanity. Steps 4 to 0 always cost 20. Full digestion restores 5 each time you age. Each time it falls to zero you may lose yourself, and die.</p>
      {c.paths.map(p=><details key={p.id} open={pathKnown(l,p.id)}><summary>{p.name} · {pathStatus(l,p.id)}</summary>{pathKnown(l,p.id)&&<Tarot path={p}/>}<p>{rich(p.text)}</p>
        <div className="tree">{p.steps.map(s=>node(s.step+' · '+s.title,<>{s.role} · <Ingredients ids={s.ingredients} items={c.items}/>{s.ritual?' · Ritual':''}{l.flags['recipe_'+p.id+'_'+s.step]?' · Recipe known':' · Research in Train'}</>,l.path?.pathId===p.id&&l.path.step<=s.step))}</div>
      </details>)}
    </>}
    {tab==='Ascension' && <>
      <p>Begin a qualifying trial in Train or advance time. Your karma is {l.stats.kar}.</p>
      {goal('Hero',[['Hero class',job('hero')>=0],['Karma 70',l.stats.kar>=70],['Defeat a Calamity or Cataclysm boss',!!l.flags.slew_calamity]])}
      {goal('Saint',[['Age 40',l.age>=40],['Karma 60',l.stats.kar>=60],['Radiance 6',rank('radiance')>=6]])}
      {goal('Demon Sovereign',[['Karma −70 or lower',l.stats.kar<=-70],['Mossgrave Hollow',!!l.flags.conquered_mossgrave_hollow],['Drowned Archive',!!l.flags.conquered_drowned_archive],['Cinderdeep',!!l.flags.conquered_cinderdeep]])}
      <h3>Higher calling · {l.flags.higher_calling?<CallingName name={String(l.flags.higher_calling)} content={c}/>:'None yet'}</h3>
      <p>From 16, a calling comes to you the year after you qualify. You can take one, for life. If you say Not yet, it waits in Train.</p>
      {higherCallings(l,c).map(r=>node(r.name,r.requirement+'. '+c.skills.find(s=>s.id===r.id)?.text,r.ready || l.flags.higher_calling===r.name))}
      <p>The Crowning requires a Strength check of 70. Failure is fatal.</p>
    </>}
    {tab==='Secrets' && <>
      <h3>Power codex</h3><p>Character level {characterLevel(l)} · Goddess favour {l.goddess.favour}</p>
      {node('Sovereign gift','Appraisal Eye or Second Wind · '+(l.vocation?'Class level ':'Level ')+SOVEREIGN_LEVEL(l)+' · A soul-shaking event and a Luck check.',l.skills.some(s=>s.tier==='sovereign'))}
      {node('Soul forging','Keep a weapon equipped for ten years. A named weapon can pass to an heir.',l.inventory.some(i=>!!i.soulName))}
      {node('Goddess bargain','Reach +10 or −10 favour. Awakening needs +20. One bargain per life.',l.goddess.boonUsed)}
      {node('Monster evolution','Slimes and goblins can change form at levels 15, 25 and 40. Build affinity to 80 for a soul bond.',!!l.evolution.form)}
      {node('Guild legend','Reach S and defeat two bosses to qualify for a legend name.',!!l.flags.legend_named)}
      {node('Hidden origin',l.secret?.revealed?c.secrets.find(s=>s.id===l.secret?.id)?.revealText??'Revealed':'Some lives carry a secret. Follow the clues in your chronicle.',!!l.secret?.revealed)}
    </>}
    <button className="big-button" onClick={train}>Open Train</button>
  </Sheet>
}
