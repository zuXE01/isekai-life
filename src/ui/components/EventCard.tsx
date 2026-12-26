import {rich} from './Rich'
import Modal from './Modal'
import Tarot from './Tarot'
import CastArt from './CastArt'
import { castForEvent } from '../castArt'
import { choiceBlockReason, meetsRequires } from '../../engine/conditions'
import { fightPower, nearlyHopeless } from '../../engine/combat'
import { costsControl, pathOffered } from '../../engine/paths'
import { fillNames } from '../../engine/people'
import { couldKill } from '../../engine/risk'
import { checkOdds, hasSkill } from '../../engine/skills'
import type { Content, GameEvent, GameState, Life } from '../../engine/types'

interface Props {
  event: GameEvent
  life: Life
  content: Content
  onChoose: (eventId: string, choiceId: string) => void
  busy?: boolean
  worldYear?: number
  world?: GameState['world']
}

export default function EventCard({ event, life, content, onChoose, busy = false, worldYear = 0, world }: Props) {
  const path = content.racePaths.find((item) => item.raceId === life.raceId)
  const text = fillNames(event.text, life, content, worldYear).replace(/\{raceStir\}/g, path?.stirText ?? 'Something stirs within you.')
  const kind = event.kind ?? 'card'
  const tags=event.tags ?? []
  const field=tags.some(t=>['people','hunted','dilemma'].includes(t))?'gules':
    tags.some(t=>['travel','farmer','scout'].includes(t))?'vert':
    kind==='dream'||tags.includes('mage')?'purpure':'azure'
  const offeredId = pathOffered(event)
  const offered = content.paths.find((item) => item.id === offeredId)
  const cast = castForEvent(event.id)
  const speaker = event.speaker ? fillNames(event.speaker, life, content, worldYear) : undefined
  const choices = event.choices.map((choice, index) => ({ choice, index })).filter(({ choice }) =>
    (life.magic.awakened || (!choice.manaCost && !choice.requires?.knowsTechnique)) &&
    (!choice.requires?.arcBranch || choice.locked || meetsRequires(life, { arcBranch: choice.requires.arcBranch }, content)),
  )
  return (
    <Modal label="event-title" cardKind={kind}>
      <div className={`card story-card story-card--${kind}`} data-card-kind={kind} data-field={field}>
        <h2 id="event-title">{fillNames(event.title, life, content, worldYear)}</h2>
        {offered ? <Tarot path={offered} /> : cast && <CastArt id={cast} />}
        {kind === 'letter' && speaker && <p className="card-signature" aria-label={`Letter from ${speaker}`}>Letter from {speaker}</p>}
        {kind === 'rumour' && <p className="card-voice" aria-label="Rumour">They say…</p>}
        {kind === 'diary' && speaker && <p className="card-signature" aria-label={`Diary entry by ${speaker}`}>From the diary of {speaker}</p>}
        {kind === 'dream' && <p className="card-voice" aria-label="A dream">A dream</p>}
        <p className={kind === 'diary' ? 'card-prose card-prose--diary' : 'card-prose'}>{rich(text)}</p>
        {kind === 'letter' && speaker && <p className="card-signoff">— {speaker}</p>}
        {choices.map(({ choice: c, index: i }) => {
          const reason = choiceBlockReason(life, c, content, world)
          const technique = content.techniques.find(t=>c.requires?.knowsTechnique?.includes(t.id) && life.techniques.includes(t.id))
          const school = technique && content.schools.find(s=>s.id===technique.school)
          const binds = school && life.mastery[school.id]?.rank && !life.growth?.[school.kind]
          return (
            <button key={c.id ?? i} className="choice" disabled={busy || reason !== null} onClick={() => onChoose(event.id, c.id ?? String(i))}>
              {rich(fillNames(c.label, life, content, worldYear))}
              {!!binds && !reason && <span className="reason"> · Binds {school?.name} for life</span>}
              {c.check && (hasSkill(life, 'appraisal_eye') || hasSkill(life, 'eye_of_verdicts')) &&
                <span className="odds seal"> ({Math.round(checkOdds(life, c.check, content) * 100)}%)</span>}
              {!c.fight && !reason && couldKill(life, c, content) && <span className="reason"> · This could kill you</span>}
              {c.fight && <span className="reason"> · Their power {c.fight.power} · yours {fightPower(life, content)}
                {nearlyHopeless(life, content, c.fight.power) && ' · You will almost certainly die'}</span>}
              {reason === null && costsControl(life, c) && <span className="reason"> · This could kill you</span>}
              {reason !== null && <span className="reason"><span aria-hidden="true"> 🔒</span> — {reason}</span>}
            </button>
          )
        })}
      </div>
    </Modal>
  )
}
