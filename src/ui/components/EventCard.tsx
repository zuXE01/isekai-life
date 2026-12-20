import { choiceBlockReason } from '../../engine/conditions'
import { fillNames } from '../../engine/people'
import { checkOdds, hasSkill } from '../../engine/skills'
import type { Content, GameEvent, Life } from '../../engine/types'

interface Props {
  event: GameEvent
  life: Life
  content: Content
  onChoose: (eventId: string, choiceId: string) => void
  busy?: boolean
}

export default function EventCard({ event, life, content, onChoose, busy = false }: Props) {
  const path = content.racePaths.find((item) => item.raceId === life.raceId)
  const text = fillNames(event.text, life).replace(/\{raceStir\}/g, path?.stirText ?? 'Something stirs within you.')
  const choices = event.choices.filter((choice) =>
    life.magic.awakened || (!choice.manaCost && !choice.requires?.knowsTechnique),
  )
  return (
    <div className="overlay">
      <div className="card" role="dialog" aria-modal="true" aria-labelledby="event-title">
        <h2 id="event-title">{fillNames(event.title, life)}</h2>
        <p>{text}</p>
        {choices.map((c, i) => {
          const reason = choiceBlockReason(life, c, content)
          return (
            <button key={c.id ?? i} className="choice" disabled={busy || reason !== null} onClick={() => onChoose(event.id, c.id ?? String(i))}>
              {fillNames(c.label, life)}
              {c.check && (hasSkill(life, 'appraisal_eye') || hasSkill(life, 'eye_of_verdicts')) &&
                <span className="odds"> ({Math.round(checkOdds(life, c.check, content) * 100)}%)</span>}
              {reason !== null && <span className="reason"> — {reason}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
