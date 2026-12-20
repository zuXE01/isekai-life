import { checkDeath } from './death'
import { meetsRequires } from './conditions'
import { clamp } from './effects'
import { ageGear } from './gear'
import { pickEvents } from './events'
import { rollQuestBoard } from './guild'
import { agePeople, driftAffinity } from './people'
import { rngFromState, type Rng } from './rng'
import { ACTION_POINTS_PER_YEAR } from './training'
import type { Content, GameState, Life } from './types'

/** Years one tap advances for a race of this lifespan at this age (lifespan 0 = ageless). */
export function tapStep(lifespan: number, age: number): number {
  const longLived = lifespan > 150 || lifespan === 0
  return longLived && age >= 20 ? 10 : 1
}

export function yearsPerTap(life: Life, content: Content): number {
  const race = content.races.find((r) => r.id === life.raceId)
  return race ? tapStep(race.lifespan, life.age) : 1
}

export function runMilestones(
  life: Life,
  content: Content,
  rng: Rng,
): { life: Life; logs: string[] } {
  if (life.age < 12 || life.jobs.length > 0) return { life, logs: [] }
  const candidates = content.jobs.filter(
    (j) => j.tier === 'base' && j.awakenable && meetsRequires(life, j.requires, content),
  )
  const job = rng.pickWeighted(
    candidates.map((j) => ({ item: j, weight: 1 + life.stats[j.primary] / 10 })),
  )
  if (!job) return { life, logs: [] }
  return {
    life: { ...life, jobs: [{ jobId: job.id, level: 1 }], focusJob: job.id },
    logs: [`At the Awakening Ceremony, your Calling is revealed: ${job.name}.`],
  }
}

function agingLoss(life: Life, lifespan: number): number {
  // Ageless: 5 per tap from 200, +5 more each century, so Rest cannot outpace it forever.
  if (lifespan === 0) return life.age >= 200 ? 5 * (1 + Math.floor((life.age - 200) / 100)) : 0
  const base = Math.max(0, life.age - 50) / 10
  return Math.round(lifespan <= 150 ? base : (base * 75) / lifespan)
}

export function advanceYear(state: GameState, content: Content): GameState {
  if (state.pending.length > 0) throw new Error('advanceYear: an event is still pending')
  if (!state.life.alive) throw new Error('advanceYear: life is over')
  if (state.life.dive) throw new Error('advanceYear: finish the dive first')

  const rng = rngFromState(state.rngState)
  const race = content.races.find((r) => r.id === state.life.raceId)
  const step = yearsPerTap(state.life, content)

  let life: Life = {
    ...state.life,
    age: state.life.age + step,
    actionPoints: ACTION_POINTS_PER_YEAR,
    mana: state.life.manaMax,
  }
  life.health = clamp(life.health - agingLoss(life, race?.lifespan ?? 75), 0, 100)
  life = { ...life, people: driftAffinity(life.people, step) }
  const aged = agePeople(life, content, rng)
  life = aged.life
  const gear = ageGear(life, content, step, rng)
  life = gear.life

  const ms = runMilestones(life, content, rng)
  life = ms.life
  if (life.guild) life = { ...life, questBoard: rollQuestBoard(life, content, rng) }
  const logs = [...aged.logs, ...gear.logs, ...ms.logs]

  // Due chains: eligible ones go to the front of pending, ineligible are dropped.
  const chained: string[] = []
  const remaining: GameState['chains'] = []
  for (const c of state.chains) {
    if (c.atAge > life.age) {
      remaining.push(c)
      continue
    }
    const ev = content.eventsById.get(c.id)
    if (ev && meetsRequires(life, ev.requires, content) && !chained.includes(c.id)) {
      chained.push(c.id)
    }
  }

  const draft: GameState = { ...state, life, chains: remaining, pending: chained }
  const extra = Math.max(0, rng.int(1, 3) - chained.length)
  const picked = pickEvents(draft, content, rng, extra).filter((id) => !chained.includes(id))
  let pending = [...chained, ...picked]

  const cause = checkDeath(life, content, rng)
  if (cause) {
    life = { ...life, alive: false, deathCause: cause }
    pending = []
    logs.push(`You died (${cause.replace('_', ' ')}).`)
    return {
      ...state,
      life: { ...life, log: [...life.log, ...logs.map((text) => ({ age: life.age, text }))] },
      chains: remaining,
      pending,
      rngState: rng.state(),
    }
  }

  if (pending.length === 0) logs.push('A quiet year passes.')
  life = { ...life, log: [...life.log, ...logs.map((text) => ({ age: life.age, text }))] }

  return { ...state, life, chains: remaining, pending, rngState: rng.state() }
}
