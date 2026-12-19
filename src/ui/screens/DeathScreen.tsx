import type { Content, GameState } from '../../engine/types'

export default function DeathScreen({ game, content, onNewLife }: { game: GameState; content: Content; onNewLife: () => void }) {
  const { life } = game
  const ending = content.endings.find((e) => e.id === game.endingId)
  const focus = life.jobs.find((j) => j.jobId === life.focusJob) ?? life.jobs[0]
  const jobName = focus ? content.jobs.find((j) => j.id === focus.jobId)?.name ?? focus.jobId : 'No job'
  return (
    <div className="death">
      <h1>{ending?.title ?? 'The End'}</h1>
      <p>{ending?.text}</p>
      <p>
        {life.name} died at age {life.age}. Job: {jobName}.
      </p>
      <button className="big-button" onClick={onNewLife}>
        New Life
      </button>
    </div>
  )
}
