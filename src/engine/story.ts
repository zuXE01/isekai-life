import { makePerson, writeBack } from './people'
import { activeArcs, fadeArc, startArcs } from './arcs'
import { meetsRequires } from './conditions'
import { eligibleSeed, seedExpired } from './seeds'
import { seasonOf } from './world'
import type { Content, GameState } from './types'
import type { Rng } from './rng'

function eventEligible(id: string, state: GameState, content: Content): boolean {
  const event = content.eventsById.get(id)
  return Boolean(event && state.life.age >= event.ageRange[0] && state.life.age <= event.ageRange[1] &&
    meetsRequires(state.life, event.requires, content, state))
}

function addPending(cards: string[], id: string | undefined, state: GameState, limit: number): boolean {
  if (!id || cards.length >= limit || state.pending.includes(id) || cards.includes(id)) return false
  cards.push(id)
  return true
}

/** Resolve the scheduled story layer for one Age +1 tap without consuming blocked cards. */
export function storyStep(state: GameState, content: Content, rng: Rng, limit = 4): { state: GameState; cards: string[] } {
  let next = startArcs(state, content, rng)
  // Once the lost day is back, the lantern and the villains have nothing left to want.
  if (next.world.flags.tomorrow_came) {
    for (const { id } of activeArcs(next)) {
      if (id === 'unsigner') {
        const { life, logs } = writeBack(next.life)
        next = { ...next, life: { ...life, log: [...life.log, ...logs.map((text) => ({ age: life.age, text }))] } }
      }
      const kind = content.arcs.find((arc) => arc.id === id)?.kind
      if (kind === 'villain' || kind === 'mystery') next = fadeArc(next, id)
    }
  }
  const cards: string[] = []

  const due = activeArcs(next).filter(entry => entry.nextAt <= next.life.age)
    .sort((a, b) => a.nextAt - b.nextAt)
  for (const arc of due) {
    if (cards.length >= limit) break
    const definition = content.arcs.find((entry) => entry.id === arc.id)
    const beat = definition?.beats[arc.beat]
    if ((beat?.event === 'bench_trial' || beat?.event === 'river_trial') && !next.life.flags.bench_trial) continue
    if ((beat?.event === 'bench_notes' || beat?.event === 'river_notes') && !next.life.flags.bench_peer && eventEligible(beat.event,next,content)) {
      const peer = makePerson(next.life,content,rng,'friend',{age:next.life.age,raceId:next.life.raceId})
      next = {...next,life:{...next.life,people:[...next.life.people,peer],flags:{...next.life.flags,bench_peer:peer.id,bench_name:peer.name}}}
    }
    if (beat && eventEligible(beat.event, next, content)) {
      if (addPending(cards, beat.event, next, limit)) break
    } else if (next.life.age >= arc.nextAt + 10) {
      next = fadeArc(next, arc.id)
      const fadeId = `${arc.id}_fade`
      if (eventEligible(fadeId, next, content) && addPending(cards, fadeId, next, limit)) break
    }
  }

  const seed = eligibleSeed(next, content)
  if (seed && addPending(cards, seed.event, next, limit)) {
    next = {
      ...next,
      seeds: next.seeds.filter((entry) => entry !== seed),
      life: seed.carry==='bloodline' ? { ...next.life, flags: { ...next.life.flags, ancestor_name: seed.plantedBy } } : next.life,
    }
  }
  next = { ...next, seeds: next.seeds.filter((entry) => !seedExpired(next, entry)) }

  const epilogue = next.chains.find((chain) => chain.id.startsWith('epilogue_') && chain.atAge <= next.life.age && eventEligible(chain.id, next, content))
  if (epilogue && addPending(cards, epilogue.id, next, limit)) {
    next = { ...next, chains: next.chains.filter((chain) => chain !== epilogue) }
  }

  const season = seasonOf(next.world.year)
  const kingdom = content.kingdoms.find((entry) => entry.id === next.life.kingdom)
  const festival = kingdom?.festivals?.find((entry) =>
    entry.season === season && next.world.year - (next.world.festivalsSeen[entry.id] ?? -100) >= 3 &&
    entry.cards.some((id) => eventEligible(id, next, content)),
  )
  if (festival && rng.chance(0.6)) {
    const event = festival.cards.filter((id) => eventEligible(id, next, content))
    const id = event.length ? event[rng.int(0, event.length - 1)] : undefined
    if (addPending(cards, id, next, limit)) {
      next = { ...next, world: { ...next.world, festivalsSeen: { ...next.world.festivalsSeen, [festival.id]: next.world.year } } }
    }
  }

  const dream = content.events.find((event) => event.kind === 'dream' && !next.life.seenEvents.includes(event.id) &&
    eventEligible(event.id, next, content) &&
    (event.requires?.dreamOf === undefined || activeArcs(next).some((entry) => entry.id === event.requires!.dreamOf) ||
      next.seeds.some((entry) => entry.id === event.requires!.dreamOf &&
        (entry.carry === 'bloodline' ? entry.from - next.world.year : entry.from - next.life.age) <= 3)))
  if (dream) addPending(cards, dream.id, next, limit)

  return { state: next, cards }
}
