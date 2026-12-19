import { useEffect, useRef } from 'react'
import type { Content, GameState } from '../../engine/types'
import EventCard from '../components/EventCard'
import StatBars from '../components/StatBars'

interface Props {
  game: GameState
  content: Content
  onAgeUp: () => void
  onChoose: (i: number) => void
}

export default function LifeScreen({ game, content, onAgeUp, onChoose }: Props) {
  const { life } = game
  const race = content.races.find((r) => r.id === life.raceId)?.name ?? life.raceId
  const focus = life.jobs.find((j) => j.jobId === life.focusJob) ?? life.jobs[0]
  const jobName = focus ? content.jobs.find((j) => j.id === focus.jobId)?.name ?? focus.jobId : undefined
  const event = game.pending.length > 0 ? content.eventsById.get(game.pending[0]) : undefined

  const logEnd = useRef<HTMLLIElement>(null)
  useEffect(() => {
    logEnd.current?.scrollIntoView?.({ block: 'end' })
  }, [life.log.length])

  return (
    <div className="life">
      <header className="life-header">
        <h1>{life.name}</h1>
        <p>
          <span data-testid="age">Age {life.age}</span> · {race} · {jobName ? `${jobName} Lv ${focus.level}` : 'No job yet'}
        </p>
      </header>
      <StatBars life={life} />
      <ul className="log">
        {life.log.map((l, i) => (
          <li key={i}>
            <span className="log-age">{l.age}</span>
            {l.text}
          </li>
        ))}
        <li ref={logEnd} aria-hidden="true" style={{ padding: 0 }} />
      </ul>
      <div className="footer">
        <button className="big-button" onClick={onAgeUp} disabled={game.pending.length > 0}>
          Age +1
        </button>
      </div>
      {event && <EventCard event={event} onChoose={onChoose} />}
    </div>
  )
}
