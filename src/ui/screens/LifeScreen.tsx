import { useEffect, useRef, useState } from 'react'
import { availableActions, type Action } from '../../engine/actions'
import { ACTION_POINTS_PER_YEAR } from '../../engine/training'
import type { Content, GameState } from '../../engine/types'
import EventCard from '../components/EventCard'
import MasteryList from '../components/MasteryList'
import StatBars from '../components/StatBars'
import TrainSheet from '../components/TrainSheet'

interface Props {
  game: GameState
  content: Content
  onAgeUp: () => void
  onChoose: (i: number) => void
  onAct: (action: Action) => void
}

export default function LifeScreen({ game, content, onAgeUp, onChoose, onAct }: Props) {
  const [training, setTraining] = useState(false)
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
      <MasteryList life={life} content={content} />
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
        <div className="ap" aria-label={`Action points: ${life.actionPoints} of ${ACTION_POINTS_PER_YEAR}`}>
          {Array.from({ length: ACTION_POINTS_PER_YEAR }, (_, i) => (i < life.actionPoints ? '●' : '○')).join('')}
        </div>
        <div className="footer-buttons">
          <button className="big-button secondary" onClick={() => setTraining(true)} disabled={game.pending.length > 0}>
            Train
          </button>
          <button className="big-button" onClick={onAgeUp} disabled={game.pending.length > 0}>
            Age +1
          </button>
        </div>
      </div>
      {training && !event && (
        <TrainSheet options={availableActions(game, content)} onAct={onAct} onClose={() => setTraining(false)} />
      )}
      {event && <EventCard event={event} life={life} content={content} onChoose={onChoose} />}
    </div>
  )
}
