import { roleNames } from '../../engine/career'
import ProfileScreen from './ProfileScreen'
import { yearsPerTap } from '../../engine/year'
import { useState } from 'react'
import { availableActions, type Action } from '../../engine/actions'
import { combatPower } from '../../engine/combat'
import { partyBonus } from '../../engine/people'
import {rich} from '../components/Rich'
import {baseAP} from '../../engine/ap'
import RoutineSheet from '../components/RoutineSheet'
import type { Content, GameState } from '../../engine/types'
import LifeLine from '../components/LifeLine'
import Chronicle from '../components/Chronicle'
import { armsFor } from '../heraldry/arms'
import ShieldView from '../heraldry/ShieldView'

import AdventureSheet from '../components/AdventureSheet'
import DivePanel from '../components/DivePanel'
import DungeonSplash from '../components/DungeonSplash'
import EventCard from '../components/EventCard'
import GuildBadge from '../components/GuildBadge'
import MasteryList from '../components/MasteryList'

import Journal from '../components/Journal'
import Powers from '../components/Powers'
import { NewAbilityPulls } from '../components/Pull'
import { NewPathPull } from '../components/TarotPull'
import ClassReveal from '../components/ClassReveal'
import Calling from '../components/Calling'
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
  retrySave?: () => Promise<void>
  busy?: boolean
}

export default function LifeScreen({ game, content, onAgeUp, onChoose, onAct, retrySave, busy = false }: Props) {
  const { life } = game
  const maxAP=life.annualAP??Math.max(baseAP(life.age),life.actionPoints)
  const [routine,setRoutine]=useState(false)
  const [journal,setJournal]=useState(false)
  const [powers,setPowers]=useState(false)
  const [profile,setProfile]=useState(false)
  const [showTrials,setShowTrials] = useState(false)
  const [abilityPull, setAbilityPull] = useState(false)
  const [pathPull, setPathPull] = useState(false)
  const [classPull, setClassPull] = useState(false)
  const [training, setTraining] = useState(false)
  const [adventuring, setAdventuring] = useState(false)
  const [socialising, setSocialising] = useState(false)
  const [gearing, setGearing] = useState(false)
  const [worlding, setWorlding] = useState(false)
  // Log length when the player last acted from a sheet or the dive panel; the lines after it are "what just happened".
  const [mark, setMark] = useState<number | null>(null)
  const results = busy || retrySave || mark === null ? [] : life.log.slice(mark).map((l) => l.text)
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
  const active = roleNames(life,content)
  const kingdom = kingdomOf(life, content)
  const activePath = life.path && content.paths.find((entry) => entry.id === life.path!.pathId)
  // The same line where the strange days begin.
  const frayed = (life.sanity ?? 100) <= 55
  const activeStep = activePath?.steps.find((step) => step.step === life.path?.step)
  const event = game.pending.length > 0 ? content.eventsById.get(game.pending[0]) : undefined
  const diving = life.dive !== undefined
  const occupied = game.pending.length > 0 || diving

  const lifespan = life.flags.demon_sovereign || life.skills.some(s=>s.skillId==='true_immortal') ? 0 : content.races.find(r=>r.id===life.raceId)?.lifespan ?? 0
  return (
    <div className="life">
      <header className="life-header">
        <span key={life.age} className="current-age" data-testid="age">Age {life.age}</span>
        <h1>{game.bloodline.name ? `${life.name} ${game.bloodline.name}` : life.name}</h1>
        <p>
          {pathLabel ? `${pathLabel} · ` : ''}{race} · {life.jobs.length ? <>Class {active.combat} · Job {active.profession}</> : 'No class yet'}
          <> · <span data-testid="kingdom">{kingdom?.name ?? life.kingdom}</span> · standing {standingOf(life)}
            {content.races.find((entry) => entry.id === life.raceId)?.family === 'monstrous' && (
              <> (<span className="standing">{standingTier(standingOf(life))}</span>)</>
            )}
          </>
        </p>
        {activePath && activeStep && (
          <p data-testid="path-state">
            {activePath.name} · Step {activeStep.step}, {activeStep.title} · Digestion {life.path!.digestion}% · <span className={frayed ? 'frayed' : undefined}>Sanity {life.sanity ?? 100}{frayed && ', fraying'}</span>
          </p>
        )}
      </header>
      <GuildBadge life={life} content={content} />
      <button className="profile-trigger" aria-label="Open profile" disabled={occupied || busy} onClick={()=>setProfile(true)}>
        <ShieldView arms={armsFor(life,game.bloodline,content)} scale={4}/>
      </button>
      {profile && <ProfileScreen game={game} content={content} close={()=>setProfile(false)}/>}
      <LifeLine age={life.age} lifespan={lifespan}/>
      <div className="vitals"><span className={life.health<=30?'low':undefined}><img src={import.meta.env.BASE_URL+'art/icons/stats/health.png'} alt="Health" width="18"/> {life.health}{life.health<=30 && ' · low'}</span><span><img src={import.meta.env.BASE_URL+'art/icons/stats/mana.png'} alt="Mana" width="18"/>{life.magic.awakened?'Mana '+life.mana+'/'+life.manaMax:' Dormant'}</span><span>{rich(life.gold+' gold')}</span>
        <span className="vital-buttons"><button disabled={occupied||busy} onClick={()=>setPowers(true)}>Powers</button><button disabled={occupied||busy} onClick={()=>setJournal(true)}>Journal</button></span></div>
      {journal&&<Journal game={game} content={content} close={()=>setJournal(false)}/>}
      {life.flags.apprentice===true&&<small>Master training · {life.flags.apprentice_years??0}/3 years</small>}
      {powers && <Powers busy={busy} practice={availableActions(game,content).find(o=>o.action.type==='train_class')} act={()=>onAct({type:'train_class'})} life={life} content={content} close={()=>setPowers(false)} train={()=>{setPowers(false);setMark(null);setTraining(true)}}/>}
      <MasteryList life={life} content={content} onTrial={() => { setMark(null); setShowTrials(true); setTraining(true) }} />


      {Object.entries(life.acquiredAt??{}).filter(([,age])=>age===life.age).slice(-1).map(([id])=>{
        const ability=content.skills.find(s=>s.id===id)??content.techniques.find(t=>t.id===id)
        return ability && <button className="new-ability" key={id} data-ability-tier={ability.tier} disabled={busy||occupied} onClick={()=>setProfile(true)}>✦ Learned · <b className="tier-name">{ability.name}</b></button>
      })}
      {!!life.vocation && availableActions(game,content).some(o=>o.enabled && o.action.type==='evolve_class') &&
        <button className="new-ability" disabled={busy||occupied} onClick={()=>{setMark(null);setTraining(true)}}>✦ Your class can evolve</button>}
      <ClassReveal life={life} content={content} busy={busy} onAct={onAct} onOpen={setClassPull}/>
      <NewAbilityPulls life={life} content={content} onOpen={setAbilityPull}/>
      <NewPathPull life={life} content={content} onOpen={setPathPull}/>
      <Calling life={life} content={content} busy={busy} occupied={occupied || abilityPull || pathPull || classPull} onAct={onAct}/>
      <Chronicle game={game} content={content}/>
      <div className="footer">
        <div className={`footer-buttons${!diving ? ' footer-row-5' : ''}`}>
          <button className="big-button secondary" onClick={() => { setMark(null); setTraining(true) }} disabled={busy || occupied}>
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
        </button><button className="big-button secondary routine-open" disabled={busy||occupied} onClick={()=>setRoutine(true)}>
          Routine · <span aria-label={`Action points: ${life.actionPoints} of ${maxAP}`}>{life.actionPoints}/{maxAP} AP</span>
        </button></div>
        {routine && <RoutineSheet life={life} years={yearsPerTap(life,content)} busy={busy} close={()=>setRoutine(false)} save={entries=>{onAct({type:'routine',entries});setRoutine(false)}}/>}
      </div>
      {training && !event && !diving && (
        <TrainSheet showTrials={showTrials} retrySave={retrySave} results={results} life={life} content={content} options={availableActions(game, content)} onAct={actHere} onClose={() => { setTraining(false); setShowTrials(false) }} busy={busy} />
      )}
      {adventuring && !event && !diving && (
        <AdventureSheet
          world={game.world}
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
      {diving && !event && (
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
      <DungeonSplash life={life} content={content} />
      {event && <EventCard event={event} life={life} content={content} onChoose={onChoose} busy={busy} worldYear={game.world.year} world={game.world} />}
    </div>
  )
}
