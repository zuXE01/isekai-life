import {baseAP} from './ap'
import { rollStats } from './life'
import { personAge } from './people'
import { rngFromState } from './rng'
import type { Content, GameState, Life, Person, StatKey } from './types'
import { inheritEssence } from './paths'
import { inheritedEarthStrength } from './earth'

const INHERIT_STATS: StatKey[] = ['str', 'mag', 'cha', 'luk']
const MAX_PER_LIFE = 10
const MAX_TOTAL = 20

/** Add 10% of the parent's top stat (ties: str, mag, cha, luk) to the line's bonus: ≤ 10 per life, ≤ 20 per stat. */
export function inheritBonus(parent: Life, current: Partial<Record<StatKey, number>>): Partial<Record<StatKey, number>> {
  const top = INHERIT_STATS.reduce((best, k) => (parent.stats[k] > parent.stats[best] ? k : best))
  const gain = Math.min(MAX_PER_LIFE, Math.floor(parent.stats[top] / 10))
  return { ...current, [top]: Math.min(MAX_TOTAL, (current[top] ?? 0) + gain) }
}

/** The living children of a finished life, who can carry the line on. */
export function heirCandidates(state: GameState): Person[] {
  if (state.life.alive || state.endingId === undefined) return []
  return state.life.people.filter((p) => p.alive && p.role === 'child')
}

/** Start the next life as one of the dead player's living children. Pure. */
export function continueAsHeir(state: GameState, childId: string, content: Content): GameState {
  const parent = state.life
  if (parent.alive) throw new Error('continueAsHeir: the life is not over')
  if (state.endingId === undefined) throw new Error('continueAsHeir: the life is not finished')
  const child = heirCandidates(state).find((p) => p.id === childId)
  if (!child) throw new Error('continueAsHeir: not an heir')
  const race = content.races.find((r) => r.id === child.raceId)
  if (!race) throw new Error(`continueAsHeir: unknown race ${child.raceId}`)

  const rng = rngFromState(state.rngState)
  const inheritedBonus = inheritBonus(parent, state.bloodline.inheritedBonus)
  const stats = rollStats(race, rng, inheritedBonus)
  const age = personAge(parent, child)
  const shift = -child.bornAt

  // The heir's family: the dead player, the surviving spouse, and the other living children.
  const kin: Omit<Person, 'id'>[] = [
    {
      name: parent.name, sex: parent.sex, raceId: parent.raceId, role: 'parent', bornAt: age - parent.age,
      affinity: child.affinity, alive: false, power: 0, inParty: false, diedAt: age,
      health: 0, traits: [], ambition: null, remembers: [], debt: 0, regard: child.affinity,
    },
  ]
  for (const p of parent.people) {
    if (!p.alive || p.id === child.id) continue
    if (p.role !== 'spouse' && p.role !== 'child') continue
    const { id: _id, ...rest } = p
    kin.push({ ...rest, role: p.role === 'spouse' ? 'parent' : 'sibling', bornAt: p.bornAt + shift, inParty: false })
  }
  const people: Person[] = kin.map((p, i) => ({ ...p, id: `p${i + 1}` }))

  const surname = state.bloodline.name
  const cheat = parent.skills.find((s) => s.skillId === parent.cheatSkill)
  const tier = cheat?.tier ?? content.skills.find((s) => s.id === parent.cheatSkill)?.tier ?? 'unique'
  const first = surname
    ? `You are ${child.name} ${surname}, child of ${parent.name}. The ${surname} line continues.`
    : `You are ${child.name}, child of ${parent.name}. Your family line continues.`

  const innate=race.id==='elf'||race.id==='slime'
  let life: Life = {
    id: `life-${state.seed}-${state.meta.totalLives}`,
    name: child.name,
    appearance:child.appearance,
    sex: child.sex,
    raceId: race.id,
    ...(race.family === 'monstrous' ? {} : { class: parent.class ?? 'commoner' }),
    standing: Object.fromEntries(Object.entries(parent.standing).map(([kingdom, value]) => [
      kingdom,
      race.family === 'monstrous' ? Math.trunc(value / 2) : value,
    ])),
    magic: { awakened: innate, knownSchools: innate?[race.id==='elf'?'gale':'tide']:[], awakenRolls: 0 },
    evolution: { stage: 0, form: null, guise: false },
    ...(race.id === 'goblin' ? { tribeRank: parent.raceId === 'goblin' ? parent.tribeRank ?? 1 : 1 } : {}),
    raceLevels: race.raceLevels,
    age,
    alive: true,
    kingdom: parent.kingdom,
    origin: { earthDeath: '', kingdom: parent.kingdom, ...(race.family === 'monstrous' ? {} : { class: parent.class ?? 'commoner' }) },
    stats,
    health: 100,
    happiness: 70,
    gold: Math.floor(parent.gold / 2),
    cheatSkill: parent.cheatSkill,
    jobs: [],
    xp: 0,
    skills: [{ skillId: parent.cheatSkill, tier }],
    flags: { heir: true },
    cooldowns: {},
    seenEvents: [],
    log: [{ age, text: first }],
    actionPoints: baseAP(age),
    manaMax: innate?8:0,
    mana: innate?8:0,
    mastery: {},
    techniques: [],
    questBoard: [],
    deepestFloor: {},
    inventory: [],
    equipped: {},
    nextItemUid: 1,
    properties: [],
    businesses: [],
    nextHoldingUid: 1,
    people,
    memories: [...parent.memories]
      .sort((a, b) => b.weight - a.weight || a.age - b.age)
      .slice(0, 3)
      .map((memory, index) => ({ ...memory, id: `${memory.id}_inherited_${state.bloodline.generation + 1}_${index}`, age, weight: 1, inherited: true })),
    arcs: [],
    goddess: { favour: Math.trunc(parent.goddess.favour / 2), boonUsed: false },
    earth: { strength: inheritedEarthStrength(state.bloodline.generation + 1), introduced: parent.earth.introduced },
  }
  life.flags = { ...life.flags, ancestor_name: parent.name, parent_name: parent.name }
  const activeParentArc = parent.arcs.find((arc) => !arc.ended)
  if (activeParentArc) {
    const definition = content.arcs.find(arc => arc.id === activeParentArc.id)
    if (definition && (!definition.trigger.requires.secret || parent.secret?.revealed)) life.flags.parent_arc = definition.title
  }
  if (life.earth.strength === 0) life.flags.earth_myth = true
  const inheritedMemory = life.memories[0]
  if (inheritedMemory) life.log[0]!.text += ` A story from ${parent.name} lingered: ${inheritedMemory.text}`
  if (child.bud) {
    life.flags = { ...life.flags, bud_memory: true }
    life.log[0].text += ' A memory of budding stayed with you.'
  }
  const inherited = parent.inventory.find(
    (item) => item.uid === parent.equipped.weapon && item.soulName && content.items.some((x) => x.id === item.itemId),
  )
  if (inherited) {
    life.inventory = [{ ...inherited, uid: 'i1' }]
    life.equipped = { weapon: 'i1' }
    life.nextItemUid = 2
    life.log[0].text += ` You carry ${inherited.soulName}.`
  }
  if (parent.path) {
    life = inheritEssence(life, parent.path.pathId, parent.path.step)
    life.log[0].text += " Your parent's power waits in a vial."
  }

  // Whoever holds the door or walked away is not dead: no grave to visit, and no ghost.
  const gone = parent.deathCause === 'the_door' || parent.deathCause === 'departed'
  const hasGhostThread = !gone && parent.arcs.some((arc) => !arc.ended) &&
    content.eventsById.get('epilogue_ghost')?.chainOnly
  const epilogueKinds = ['will', ...(gone ? [] : ['grave']), hasGhostThread ? 'ghost' : 'letter']
  const chains = epilogueKinds.flatMap((kind, index) => {
    const base = 'epilogue_' + kind
    const alternate = content.eventsById.get(base + '_2')
    const event = alternate?.chainOnly && state.bloodline.generation % 2 === 0 ? alternate : content.eventsById.get(base)
    return event?.chainOnly ? [{ id: event.id, atAge: age + [1, 3, 5][index]! }] : []
  })

  return {
    version: 9,
    seed: state.seed,
    rngState: rng.state(),
    life,
    bloodline: {
      name: surname,
      generation: state.bloodline.generation + 1,
      inheritedBonus,
      ancestors: [...state.bloodline.ancestors, {
        name: parent.name, raceId: parent.raceId, age: parent.age, endingId: state.endingId,
        lastBreakthrough: parent.breakthroughs?.at(-1)?.text,
        ...(parent.epitaph ? { epitaph: parent.epitaph } : {}),
        memories: parent.memories.filter((memory) => memory.weight >= 2).sort((a, b) => b.weight - a.weight).slice(0, 3).map((memory) => memory.text),
      }],
      dawnUsed: state.bloodline.dawnUsed,
      mystery: state.bloodline.mystery ?? { chapter: 0 },
    },
    meta: state.meta,
    // Older buds have already passed the youth deck. Recall their birth at handoff.
    pending: child.bud && race.id==='slime' && age>=14 && content.eventsById.has('slime_bud_memory')
      ? ['slime_bud_memory'] : [],
    chains,
    seeds: state.seeds.filter((seed) => seed.carry === 'bloodline'),
    world: state.world,
    news: state.news.slice(-12),
  }
}
