import { heirCandidates } from '../../engine/heir'
import { fillNames, personAge } from '../../engine/people'
import type { Content, GameState } from '../../engine/types'

interface Props {
  game: GameState
  content: Content
  onNewLife: () => void
  onContinueAs: (childId: string) => void
}

export default function DeathScreen({ game, content, onNewLife, onContinueAs }: Props) {
  const { life, bloodline } = game
  const ending = content.endings.find((e) => e.id === game.endingId)
  const focus = life.jobs.find((j) => j.jobId === life.focusJob) ?? life.jobs[0]
  const jobName = focus ? content.jobs.find((j) => j.id === focus.jobId)?.name ?? focus.jobId : 'No job'
  return (
    <div className="death">
      <h1>{ending ? fillNames(ending.title, life) : 'The End'}</h1>
      {ending && <p>{fillNames(ending.text, life)}</p>}
      <p>
        {life.name} died at age {life.age}. Job: {jobName}.
      </p>
      {life.epitaph && <p className="epitaph" aria-label="Epitaph">{life.epitaph}</p>}
      {bloodline.name && <p className="lineage">Generation {bloodline.generation} of the {bloodline.name} line</p>}
      {heirCandidates(game).map((child) => (
        <button key={child.id} className="big-button secondary" onClick={() => onContinueAs(child.id)}>
          Continue as {child.name} (age {personAge(life, child)})
        </button>
      ))}
      <button className="big-button" onClick={onNewLife}>
        New Life
      </button>
    </div>
  )
}
