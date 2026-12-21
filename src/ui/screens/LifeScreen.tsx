import ProfileScreen from './ProfileScreen'
import { yearsPerTap } from '../../engine/year'
import { useState } from 'react'
import { availableActions, type Action } from '../../engine/actions'
import { combatPower } from '../../engine/combat'
import { partyBonus } from '../../engine/people'
import { ACTION_POINTS_PER_YEAR } from '../../engine/training'
import type { Content, GameState } from '../../engine/types'
import LifeLine from '../components/LifeLine'
import Chronicle from '../components/Chronicle'
import { armsFor } from '../heraldry/arms'
import ShieldView from '../heraldry/ShieldView'
import { Pips } from '../kit'
import AdventureSheet from '../components/AdventureSheet'
import DivePanel from '../components/DivePanel'
import EventCard from '../components/EventCard'
import GuildBadge from '../components/GuildBadge'
import MasteryList from '../components/MasteryList'
import Abilities from '../components/Abilities'
import StatLedger from '../components/StatLedger'
import PeopleSheet from '../components/PeopleSheet'
import TrainSheet from '../components/TrainSheet'
import GearSheet from '../components/GearSheet'
import WorldSheet from '../components/WorldSheet'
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
  const [profile,setProfile]=useState(false)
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

  const lifespan = life.flags.demon_sovereign ? 0 : content.races.find(r=>r.id===life.raceId)?.lifespan ?? 0
  return (
    <div className="life">
      <header className="life-header">
        <span key={life.age} className="current-age" data-testid="age">Age {life.age}</span>
        <h1>{game.bloodline.name ? `${life.name} ${game.bloodline.name}` : life.name}</h1>
        <p>
          {pathLabel ? `${pathLabel} · ` : ''}{race} · {jobName ? `${jobName} Lv ${focus.level}` : 'No job yet'}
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
      <button className="profile-trigger" aria-label="Open profile" disabled={occupied || busy} onClick={()=>setProfile(true)}>
        <ShieldView arms={armsFor(life,game.bloodline,content)} scale={4}/>
      </button>
      {profile && <ProfileScreen game={game} content={content} close={()=>setProfile(false)}/>}
      <LifeLine age={life.age} lifespan={lifespan}/>
      <StatLedger life={life} />
      <MasteryList life={life} content={content} />
      <Abilities life={life} content={content} />
      <Chronicle game={game} content={content}/>
      <div className="footer">
        <div className={`footer-buttons${!diving ? ' footer-row-5' : ''}`}>
          <button className="big-button secondary" onClick={() => setTraining(true)} disabled={busy || occupied}>
            Train
          </button>
          <button
            className="big-button secondary"
            onClick={openAdventure}
            disabled={busy || occupied || life.age < 15}
            title={life.age < 15 ? 'From age 15' : undefined}
          >
            Adventure
          </button>
          <button className="big-button secondary" onClick={openPeople} disabled={busy || occupied}>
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
        <div className="advance"><button className="big-button age-plate" onClick={onAgeUp} disabled={busy || occupied}>
          Age +{yearsPerTap(life, content)}
        </button><Pips value={life.actionPoints} max={ACTION_POINTS_PER_YEAR}/></div>
      </div>
      {training && !event && !diving && (
        <TrainSheet options={availableActions(game, content)} onAct={onAct} onClose={() => setTraining(false)} busy={busy} />
      )}
      {adventuring && !event && !diving && (
        <AdventureSheet
          content={content}
          life={life}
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
        <GearSheet life={life} world={game.world} content={content} options={availableActions(game, content)} results={results} onAct={actHere} onClose={() => setGearing(false)} busy={busy} />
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
          power={combatPower(life, content, 'expedition')}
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
