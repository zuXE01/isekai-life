import { roleNames } from '../../engine/career'
import AppearanceEditor from '../components/AppearanceEditor'
import { face } from '../../engine/appearance'
import Portrait from '../components/Portrait'
import Abilities from '../components/Abilities'
import { characterLevel } from '../../engine/effects'
import type { Content, GameState } from '../../engine/types'
import { armsFor } from '../heraldry/arms'
import ShieldView, { blazon } from '../heraldry/ShieldView'
import { Sheet, FieldFill, Ledger } from '../kit'
import StatLedger from '../components/StatLedger'
import MasteryList from '../components/MasteryList'

export default function ProfileScreen({game,content,close,saveLook,busy=false}:{game:GameState,content:Content,close:()=>void,saveLook?:(look:number[])=>void,busy?:boolean}) {
  const {life,bloodline}=game
  const arms=armsFor(life,bloodline,content)
  const level=characterLevel(life)
  const active=roleNames(life,content)
  const path=content.paths.find(p=>p.id===life.path?.pathId)
  return <Sheet title={life.name+' · Profile'} close={close}>
    <figure className="arms"><Portrait race={life.raceId} sex={life.sex} size={96} look={saveLook?life.appearance??face(life.id):undefined} age={life.age}/><ShieldView arms={arms}/><figcaption>{blazon(arms)}</figcaption></figure>
    {saveLook && <AppearanceEditor life={life} save={saveLook} busy={busy}/>}
    <Abilities life={life} content={content} expanded/>
    <StatLedger life={life}/>
    <p>Class · {active.combat}</p>
    <p>Job · {active.profession}</p>
    {life.class && <p>Social status · {life.class}</p>}
    <h3>Level budget</h3>
    <FieldFill label="Character level" value={level}/> {level} / 100
    <Ledger caption="Classes and jobs" rows={life.jobs.map(j=>{
      const job=content.jobs.find(def=>def.id===j.jobId)
      return [job?.name ?? j.jobId,j.level+' / '+(job?.maxLevel ?? 15)+' · '+(life.focusJob===j.jobId ? life.xp : life.career?.bank[j.jobId] ?? 0)+' XP']
    })}/>
    <MasteryList life={life} content={content}/>

    {path && <p>Arcane Path · {path.name} · Step {life.path?.step}</p>}
    {life.flags.higher_calling && <p>Higher calling · {String(life.flags.higher_calling)}</p>}
    <p>Ascension · {life.flags.saint?'Saint':life.flags.ascended_hero?'Hero':life.flags.demon_sovereign?'Demon Sovereign':'None'}</p>
    <h3>{bloodline.name} · Generation {bloodline.generation}</h3>
    {bloodline.ancestors.map((a,i)=><p key={i}>{a.name} · {a.epitaph ?? 'Age '+a.age}{a.lastBreakthrough && <><br/>{a.lastBreakthrough}</>}</p>)}
  </Sheet>
}
