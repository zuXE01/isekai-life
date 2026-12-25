import {rich} from '../components/Rich'
import { roleNames } from '../../engine/career'
import { canRevive } from '../../engine/revive'
import ShieldView from '../heraldry/ShieldView'
import { armsFor, raceField } from '../heraldry/arms'
import { heirCandidates } from '../../engine/heir'
import { fillNames, personAge } from '../../engine/people'
import type { Content, GameState } from '../../engine/types'

interface Props {
  busy?:boolean
  revive?:()=>Promise<void>
  reviveFailed?:boolean
  game: GameState
  content: Content
  onNewLife: () => void
  onContinueAs: (childId: string) => void
}

export default function DeathScreen({ busy,revive,reviveFailed,game, content, onNewLife, onContinueAs }: Props) {
  const { life, bloodline } = game
  const ending = content.endings.find((e) => e.id === game.endingId)
  const active = roleNames(life,content)
  return (
    <div className="death">
      <ShieldView arms={armsFor(life,bloodline,content)} scale={4}/>
      <h1>{ending ? fillNames(ending.title, life) : 'The End'}</h1>
      <section className="last-moment"><h2>{life.deathCause==='the_door'||life.deathCause==='departed'?'How it ended':'Cause of death'}</h2>
        <p>{({old_age:'Old age',health:'Your health fell to zero',illness:'Illness',dungeon:'Fatal dungeon encounter',keeper:'You fought a Keeper',the_door:'You took over at the door',departed:'You walked out of the story',villain:'You fought someone out of a legend',dungeon_trap:'A trap on the third floor',crowning:'The Crowning overwhelmed you',last_adventure:'You fell on your last adventure'} as Record<string,string>)[life.deathCause??'']??life.deathCause?.replaceAll('_',' ')??'Unrecorded'}</p>
        <p>{content.kingdoms.find(k=>k.id===life.kingdom)?.name} · Age {life.age}</p>
        {life.finalMoment && <p>{life.finalMoment}</p>}
        <details><summary>Final memories</summary>{life.log.slice(-6).map((l,i)=><p key={i}>Age {l.age} · {rich(l.text)}</p>)}</details>
      </section>
      {ending && <p>{fillNames(ending.text, life)}</p>}
      <p>
        {life.name} {life.deathCause==='the_door'?'took over at the door':life.deathCause==='departed'?'walked away':'died'} at age {life.age}. Class · {active.combat} · Job · {active.profession}
      </p>
      {life.epitaph && <p className="epitaph" aria-label="Epitaph">{life.epitaph}</p>}
      {bloodline.name && <p className="lineage">Generation {bloodline.generation} of the {bloodline.name} line</p>}
      {revive && canRevive(game) && <button className="big-button secondary" disabled={busy} onClick={revive}>Revive once</button>}
      {reviveFailed && <p role="status">Nothing happened. You can try again.</p>}
      {heirCandidates(game).map((child) => (
        <button disabled={busy} key={child.id} className="big-button secondary" onClick={() => onContinueAs(child.id)}>
          <span aria-hidden="true"><ShieldView scale={2} arms={{field:raceField(child.raceId,content),division:"plain",charges:[]}}/></span>
          Continue as {child.name} (age {personAge(life, child)})
        </button>
      ))}
      <button disabled={busy} className="big-button" onClick={onNewLife}>
        New Life
      </button>
    </div>
  )
}
