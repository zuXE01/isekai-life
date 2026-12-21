import { canRevive } from '../../engine/revive'
import ShieldView from '../heraldry/ShieldView'
import { armsFor, raceField } from '../heraldry/arms'
import { heirCandidates } from '../../engine/heir'
import { fillNames, personAge } from '../../engine/people'
import type { Content, GameState } from '../../engine/types'

interface Props {
  busy?:boolean
  revive?:()=>Promise<void>
  game: GameState
  content: Content
  onNewLife: () => void
  onContinueAs: (childId: string) => void
}

export default function DeathScreen({ busy,revive,game, content, onNewLife, onContinueAs }: Props) {
  const { life, bloodline } = game
  const ending = content.endings.find((e) => e.id === game.endingId)
  const focus = life.jobs.find((j) => j.jobId === life.focusJob) ?? life.jobs[0]
  const jobName = focus ? content.jobs.find((j) => j.id === focus.jobId)?.name ?? focus.jobId : 'No job'
  return (
    <div className="death">
      <ShieldView arms={armsFor(life,bloodline,content)} scale={4}/>
      <h1>{ending ? fillNames(ending.title, life) : 'The End'}</h1>
      {ending && <p>{fillNames(ending.text, life)}</p>}
      <p>
        {life.name} died at age {life.age}. Job: {jobName}.
      </p>
      {life.epitaph && <p className="epitaph" aria-label="Epitaph">{life.epitaph}</p>}
      {bloodline.name && <p className="lineage">Generation {bloodline.generation} of the {bloodline.name} line</p>}
      {canRevive(game) && <button className="big-button secondary" disabled={busy||!revive} onClick={revive}>
        {revive?'Revive once':'Revive · Not available right now'}
      </button>}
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
