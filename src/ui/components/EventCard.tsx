import type { GameEvent } from '../../engine/types'

export default function EventCard({ event, onChoose }: { event: GameEvent; onChoose: (i: number) => void }) {
  return (
    <div className="overlay">
      <div className="card" role="dialog" aria-modal="true" aria-labelledby="event-title">
        <h2 id="event-title">{event.title}</h2>
        <p>{event.text}</p>
        {event.choices.map((c, i) => (
          <button key={i} className="choice" onClick={() => onChoose(i)}>
            {c.label}
          </button>
        ))}
      </div>
    </div>
  )
}
