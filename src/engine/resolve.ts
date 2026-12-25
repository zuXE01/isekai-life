import {teacherChoice} from './director'
import { learnCombination } from './resonance'
import { observeTechnique } from './adaptation'
import { secondDawn } from './dawn'
import { rollCheck } from './checks'
import { resolveCardFight } from './combat'
import { choiceBlockReason, dropStale } from './conditions'
import { applyEffects } from './effects'
import { fillNames, withAffinity } from './people'
import { rngFromState } from './rng'
import { rescue, revive } from './rescue'
import { releaseHours } from './keepers'
import { adjustManaCost } from './skills'
import { digestEvent, queueLosingControl } from './paths'
import { updateArc } from './arcs'
import type { Content, Effects, GameState } from './types'

/** Resolve state.pending[0] with the given choice. Pure: returns a new state. */
export function resolveChoice(
  state: GameState,
  content: Content,
  choiceIndex: number,
): { state: GameState; logs: string[] } {
  const eventId = state.pending[0]
  if (eventId === undefined) throw new Error('no pending event')
  const event = content.eventsById.get(eventId)
  if (!event) throw new Error(`unknown event ${eventId}`)
  const choice = event.choices[choiceIndex]
  if (!Number.isInteger(choiceIndex) || !choice) throw new Error('bad choice')
  const blocked = choiceBlockReason(state.life, choice, content, state.world)
  if (blocked !== null) throw new Error(`choice unavailable: ${blocked}`)

  const rng = rngFromState(state.rngState)
  let effects: Effects | undefined
  let branchLog: string | undefined
  let fateUsed = false
  const fight = choice.fight && resolveCardFight(state.life, content, choice.fight.power, rng)

  if (fight) {
    const branch = fight === 'win' ? choice.success : choice.failure
    effects = branch?.effects
    branchLog = branch?.log
  } else if (choice.check) {
    const check = rollCheck(state.life, choice.check, rng, content)
    fateUsed = Boolean(check.fateUsed)
    const branch = check.success ? choice.success : choice.failure
    effects = branch?.effects
    branchLog = branch?.log
  } else {
    const outcome = rng.pickWeighted((choice.outcomes ?? []).map((o) => ({ item: o, weight: o.chance })))
    effects = outcome?.effects
    branchLog = outcome?.log
  }

  const logs: string[] = []
  // Names in the choice's own log refer to the people as they were before its effects (a won-over rival is still named).
  if (branchLog) logs.push(fillNames(branchLog, state.life, content, state.world.year))

  let life = {
    ...state.life,
    mana: state.life.mana - adjustManaCost(state.life, choice.manaCost ?? 0),
    ...(fateUsed ? { flags: { ...state.life.flags, fates_favor_used: true } } : {}),
  }
  const chains = [...state.chains]
  let nextState: GameState = { ...state, chains }
  if (effects) {
    const r = applyEffects(life, effects, content, rng)
    life = r.life
    logs.push(...r.logs)
    if (r.chain) chains.push({ id: r.chain.id, atAge: life.age + r.chain.inYears })
    if (r.death !== undefined) {
      life.alive = false
      life.deathCause = r.death
    }
    life = digestEvent(life, event.tags, content)
    if (r.unlockEnding) life.flags = { ...life.flags, [`ending_${r.unlockEnding}`]: true }
    nextState = { ...nextState, life }
    if (r.story?.arc) {
      // With nobody left to cross out, the story has nothing to give back.
      const nobody = effects.unwrite && !life.unwritten && r.story.arc.advance
      nextState = updateArc(nextState, nobody ? { end: nobody, outcome: 'nobody' } : r.story.arc, content, rng)
      life = nextState.life
    }
    if (r.story?.seed && !nextState.seeds.some((seed) => seed.id === r.story!.seed!.id)) {
      const { id, event: seedEvent, inYears, carry } = r.story.seed
      const now = carry === 'bloodline' ? nextState.world.year : life.age
      const from = now + rng.int(inYears[0], inYears[1])
      nextState.seeds = [...nextState.seeds, {
        id, event: seedEvent, from, to: now + inYears[1], carry, plantedBy: life.name,
      }]
    }
    if (r.story?.releaseHours) nextState.world = releaseHours(nextState.world, r.story.releaseHours, rng, state.pending)
    const deed = r.story?.deed ?? (r.story?.introduceIdea
      ? {
          id: `introduced_${r.story.introduceIdea}`,
          text: `Introduced ${content.earthIdeas.find((idea) => idea.id === r.story!.introduceIdea)?.name ?? r.story.introduceIdea}.`,
          flags: [`introduced_${r.story.introduceIdea}`],
        }
      : undefined)
    if (deed) {
      nextState.world = {
        ...nextState.world,
        deeds: [...nextState.world.deeds, {
          id: deed.id, text: fillNames(deed.text, life, content, nextState.world.year), by: life.name,
          generation: nextState.bloodline.generation, year: nextState.world.year,
        }].slice(-50),
        flags: { ...nextState.world.flags, ...Object.fromEntries(deed.flags.map((flag) => [flag, true])),
          ...Object.fromEntries(('clears' in deed ? deed.clears ?? [] : []).map((flag) => [flag, false])) },
      }
    }
  }

  if (fight === 'driven') {
    life.health = Math.min(life.health, 10)
    logs.push('You got away, barely.')
  }
  if (fight === 'deadly') {
    const saved = rescue(life)
    if (saved) {
      life = saved.life
      logs.push(saved.log)
    } else {
      life.health = 0
      life.alive = false
      life.deathCause = choice.fight?.cause ?? 'duel'
    }
  }

  const revived = life.alive && life.health <= 0 ? revive(life) : undefined
  if (revived) {
    life = revived.life
    logs.push(revived.log)
  }
  if (life.alive && life.health <= 0) {
    life.alive = false
    life.deathCause = 'health'
  }

  life=teacherChoice(life,event.id)
  if ((event.id === 'bench_notes' || event.id === 'river_notes') && life.flags.bench_peer) {
    const decision = effects?.arc?.value
    const delta = decision === 'tutor' ? 8 : decision === 'share' ? 4 : decision === 'refuse' ? -2 : 0
    life = {...life, people:life.people.map(person =>
      person.id === life.flags.bench_peer && person.alive && delta ? withAffinity(person,delta).person : person)}
  }
  if (choice.requires?.knowsTechnique) life = learnCombination(observeTechnique(life, content, choice.requires.knowsTechnique),content)
  life.seenEvents = life.seenEvents.includes(event.id) ? life.seenEvents : [...life.seenEvents, event.id]
  if (event.cooldown) life.cooldowns = { ...life.cooldowns, [event.id]: life.age + event.cooldown }
  let pending = dropStale(life, state.pending.slice(1), content)
  if (life.alive && life.age >= 16 && !life.magic.awakened && life.health <= 10 && !life.flags.magic_near_death_queued) {
    life.flags = { ...life.flags, magic_near_death_queued: true }
    pending = ['magic_near_death', ...pending.filter((id) => id !== 'magic_near_death')]
  }
  if(!life.alive) life.finalMoment=fillNames(event.title,life,content,nextState.world.year)+' / '+fillNames(choice.label,life,content,nextState.world.year)
  life.log = [...life.log, ...logs.map((text) => ({ age: life.age, text: fillNames(text, life, content, nextState.world.year) }))]

  return {
    state: secondDawn(queueLosingControl({ ...nextState, life, chains, pending, rngState: rng.state() }), content),
    logs,
  }
}
