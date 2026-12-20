import { choiceBlockReason } from '../../engine/conditions'
import { fillNames } from '../../engine/people'
import type { Content, GameEvent, Life } from '../../engine/types'

interface Props {
  event: GameEvent
  life: Life
  content: Content
  onChoose: (i: number) => void
}

export default function EventCard({ event, life, content, onChoose }: Props) {
  return (
    <div className="overlay">
      <div className="card" role="dialog" aria-modal="true" aria-labelledby="event-title">
        <h2 id="event-title">{fillNames(event.title, life)}</h2>
        <p>{fillNames(event.text, life)}</p>
        {event.choices.map((c, i) => {
          const reason = choiceBlockReason(life, c, content)
          return (
            <button key={i} className="choice" disabled={reason !== null} onClick={() => onChoose(i)}>
              {fillNames(c.label, life)}
              {reason !== null && <span className="reason"> — {reason}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
