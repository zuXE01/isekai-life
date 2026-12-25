import type { Content, Life } from '../../engine/types'

interface Props {
  life: Life
  content: Content
}

export default function Threads({ life, content }: Props) {
  const active = life.arcs.filter(arc => !arc.ended &&
    (life.secret?.revealed || !content.arcs.find(a => a.id === arc.id)?.trigger.requires.secret))
  if (active.length === 0) return null
  return (
    <section className="story-threads" aria-label="Active story threads">
      <h2>Threads</h2>
      <ul>
        {active.map((arc) => {
          const definition = content.arcs.find((entry) => entry.id === arc.id)
          const beat = definition?.beats[arc.beat]
          const hint = (beat?.event === 'bench_trial' || beat?.event === 'river_trial') && !life.flags.bench_trial
            ? 'Reach 100 school XP to continue'
            : content.eventsById.get(beat?.event ?? '')?.title
          return (
            <li key={arc.id}>
              <span>Thread: {definition?.title ?? arc.id}</span>
              {hint && <span className="thread-hint">{hint}</span>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
