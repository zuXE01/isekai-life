import { choiceBlockReason } from '../../engine/conditions'
import { fillNames } from '../../engine/people'
import type { Content, GameEvent, Life } from '../../engine/types'

interface Props {
  event: GameEvent
  life: Life
  content: Content
  onChoose: (eventId: string, choiceId: string) => void
  busy?: boolean
}

export default function EventCard({ event, life, content, onChoose, busy = false }: Props) {
  return (
    <div className="overlay">
      <div className="card" role="dialog" aria-modal="true" aria-labelledby="event-title">
        <h2 id="event-title">{fillNames(event.title, life)}</h2>
        <p>{fillNames(event.text, life)}</p>
        {event.choices.map((c, i) => {
          const reason = choiceBlockReason(life, c, content)
          return (
            <button key={c.id ?? i} className="choice" disabled={busy || reason !== null} onClick={() => onChoose(event.id, c.id ?? String(i))}>
              {fillNames(c.label, life)}
              {reason !== null && <span className="reason"> — {reason}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
