import { useEffect, useRef, useState } from 'react'
import { availableActions, type Action } from '../../engine/actions'
import { combatPower } from '../../engine/combat'
import { partyBonus } from '../../engine/people'
import { ACTION_POINTS_PER_YEAR } from '../../engine/training'
import type { Content, GameState } from '../../engine/types'
import ActivityIcon from '../components/ActivityIcon'
import AdventureSheet from '../components/AdventureSheet'
import DivePanel from '../components/DivePanel'
import EventCard from '../components/EventCard'
import GuildBadge from '../components/GuildBadge'
import MasteryList from '../components/MasteryList'
import StatBars from '../components/StatBars'
import PeopleSheet from '../components/PeopleSheet'
import TrainSheet from '../components/TrainSheet'
import GearSheet from '../components/GearSheet'
import WorldSheet from '../components/WorldSheet'
import Threads from '../components/Threads'
import NewsStrip from '../components/NewsStrip'
import { raceName } from '../../engine/evolution'
import { standingTier } from '../../engine/society'
import { kingdomOf, standingOf } from '../../engine/world'

interface Props {
  game: GameState
  content: Content
  onAgeUp: () => void
  onChoose: (eventId: string, choiceId: string) => void
  onAct: (action: Action) => void
  busy?: boolean
}

export default function LifeScreen({ game, content, onAgeUp, onChoose, onAct, busy = false }: Props) {
  const { life } = game
  const [training, setTraining] = useState(false)
  const [adventuring, setAdventuring] = useState(false)
  const [socialising, setSocialising] = useState(false)
  const [gearing, setGearing] = useState(false)
  const [worlding, setWorlding] = useState(false)
  // Log length when the player last acted from a sheet or the dive panel; the lines after it are "what just happened".
  const [mark, setMark] = useState<number | null>(null)
  const results = mark === null ? [] : life.log.slice(mark).map((l) => l.text)
  const actHere = (a: Action) => {
    setMark(life.log.length)
    onAct(a)
  }
  const openAdventure = () => {
    setMark(null)
    setAdventuring(true)
  }
  const openPeople = () => {
    setMark(null)
    setSocialising(true)
  }
  const race = raceName(life, content)
  const pathLabel = life.class ? life.class[0].toUpperCase() + life.class.slice(1) : undefined
  const focus = life.jobs.find((j) => j.jobId === life.focusJob) ?? life.jobs[0]
  const jobName = focus ? content.jobs.find((j) => j.id === focus.jobId)?.name ?? focus.jobId : undefined
  const kingdom = kingdomOf(life, content)
  const activePath = life.path && content.paths.find((entry) => entry.id === life.path!.pathId)
  const activeStep = activePath?.steps.find((step) => step.step === life.path?.step)
  const event = game.pending.length > 0 ? content.eventsById.get(game.pending[0]) : undefined
  const diving = life.dive !== undefined
  const occupied = game.pending.length > 0 || diving

  const logEnd = useRef<HTMLLIElement>(null)
  useEffect(() => {
    logEnd.current?.scrollIntoView?.({ block: 'end' })
  }, [life.log.length])

  return (
    <div className="life">
      <header className="life-header">
        <h1>{game.bloodline.name ? `${life.name} ${game.bloodline.name}` : life.name}</h1>
        <p>
          <span data-testid="age">Age {life.age}</span> · {pathLabel ? `${pathLabel} · ` : ''}{race} · {jobName ? `${jobName} Lv ${focus.level}` : 'No job yet'}
          <> · <span data-testid="kingdom">{kingdom?.name ?? life.kingdom}</span> · standing {standingOf(life)}
            {content.races.find((entry) => entry.id === life.raceId)?.family === 'monstrous' && (
              <> (<span className="standing">{standingTier(standingOf(life))}</span>)</>
            )}
          </>
        </p>
        {activePath && activeStep && (
          <p data-testid="path-state">
            {activePath.name} · Step {activeStep.step}, {activeStep.title} · Digestion {life.path!.digestion}% · Sanity {life.sanity ?? 100}
          </p>
        )}
      </header>
      <GuildBadge life={life} content={content} />
      <StatBars life={life} />
      <MasteryList life={life} content={content} />
      <ul className="log">
        {life.log.map((l, i) => (
          <li key={i}>
            <span className="log-age">{l.age}</span>
            {l.text}
          </li>
        ))}
        {(life.arcs.some((arc) => !arc.ended) || game.news.length > 0) && (
          <li className="story-feed">
            <Threads life={life} content={content} />
            <NewsStrip news={game.news} />
          </li>
        )}
        <li ref={logEnd} aria-hidden="true" style={{ padding: 0 }} />
      </ul>
      <div className="footer">
        <div className="ap" aria-label={`Action points: ${life.actionPoints} of ${ACTION_POINTS_PER_YEAR}`}>
          {Array.from({ length: ACTION_POINTS_PER_YEAR }, (_, i) => (i < life.actionPoints ? '●' : '○')).join('')}
        </div>
        <div className={`footer-buttons${!diving ? ' footer-row-5' : ''}`}>
          <button className="big-button secondary" onClick={() => setTraining(true)} disabled={busy || occupied}>
            <ActivityIcon name="train" size={32} />
            Train
          </button>
          <button
            className="big-button secondary"
            onClick={openAdventure}
            disabled={busy || occupied || life.age < 15}
            title={life.age < 15 ? 'From age 15' : undefined}
          >
            <ActivityIcon name="dungeon" size={32} />
            Adventure
          </button>
          <button className="big-button secondary" onClick={openPeople} disabled={busy || occupied}>
            <ActivityIcon name="relationships" size={32} />
            People
          </button>
          <button className="big-button secondary" onClick={() => setGearing(true)} disabled={busy || occupied}>
            Gear
          </button>
          {!diving && (
            <button className="big-button secondary" onClick={() => setWorlding(true)} disabled={busy || occupied}>
              World
            </button>
          )}
        </div>
        <button className="big-button age-plate" onClick={onAgeUp} disabled={busy || occupied}>
          Age +1
        </button>
      </div>
      {training && !event && !diving && (
        <TrainSheet options={availableActions(game, content)} onAct={onAct} onClose={() => setTraining(false)} busy={busy} />
      )}
      {adventuring && !event && !diving && (
        <AdventureSheet
          options={availableActions(game, content)}
          power={combatPower(life, content)}
          results={results}
          onAct={actHere}
          onClose={() => setAdventuring(false)}
          busy={busy}
        />
      )}
      {socialising && !event && !diving && (
        <PeopleSheet
          life={life}
          options={availableActions(game, content)}
          results={results}
          onAct={actHere}
          onClose={() => setSocialising(false)}
          busy={busy}
        />
      )}
      {gearing && !event && !diving && (
        <GearSheet life={life} content={content} options={availableActions(game, content)} results={results} onAct={actHere} onClose={() => setGearing(false)} busy={busy} />
      )}
      {worlding && !event && !diving && (
        <WorldSheet
          life={life}
          content={content}
          options={availableActions(game, content)}
          results={results}
          onAct={actHere}
          onClose={() => setWorlding(false)}
          busy={busy}
        />
      )}
      {diving && (
        <DivePanel
          life={life}
          dungeon={content.dungeons.find((d) => d.id === life.dive!.dungeonId)}
          options={availableActions(game, content)}
          power={combatPower(life, content)}
          party={partyBonus(life)}
          results={results}
          onAct={actHere}
          content={content}
          busy={busy}
        />
      )}
      {event && <EventCard event={event} life={life} content={content} onChoose={onChoose} busy={busy} worldYear={game.world.year} />}
    </div>
  )
}
