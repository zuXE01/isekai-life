import { choiceBlockReason } from '../../src/engine/conditions'
import type { Content, GameEvent, GameState, Life } from '../../src/engine/types'

type LifeOverrides = Omit<Partial<Life>, 'stats'> & { stats?: Partial<Life['stats']> }

export function makeLife(overrides: LifeOverrides = {}): Life {
  const base: Life = {
    id: 'life-1',
    name: 'Test',
    sex: 'm',
    raceId: 'human',
    raceLevels: 0,
    age: 0,
    alive: true,
    origin: { earthDeath: 'ed1', kingdom: 'Test Kingdom', familyTier: 'peasant' },
    stats: { str: 10, mag: 10, cha: 10, luk: 10, kar: 0 },
    health: 80,
    happiness: 50,
    gold: 0,
    cheatSkill: 'cheat1',
    jobs: [],
    xp: 0,
    skills: [],
    flags: {},
    cooldowns: {},
    seenEvents: [],
    log: [],
    actionPoints: 3,
    mana: 6,
    manaMax: 6,
    mastery: {},
    techniques: [],
  }
  return { ...base, ...overrides, stats: { ...base.stats, ...overrides.stats } }
}

export const MAGIC_TITLES = ['Apprentice', 'Adept', 'Expert', 'Master', 'Archmage', 'Paragon', 'Mythic']
export const MARTIAL_TITLES = ['Novice', 'Student', 'Disciple', 'Master', 'Grandmaster', 'Paragon', 'Mythic']

export function makeContent(parts: Partial<Omit<Content, 'eventsById'>> = {}): Content {
  const events = parts.events ?? []
  return {
    events,
    eventsById: new Map(events.map((e) => [e.id, e])),
    races: parts.races ?? [
      { id: 'human', name: 'Human', family: 'kin', lifespan: 75, raceLevels: 0, statMods: {}, weight: 10 },
      { id: 'slime', name: 'Slime', family: 'monstrous', lifespan: 0, raceLevels: 15, statMods: {}, weight: 1 },
    ],
    jobs: parts.jobs ?? [
      { id: 'swordsman', name: 'Swordsman', tier: 'base', maxLevel: 15, primary: 'str', kind: 'combat', awakenable: true },
      { id: 'mage', name: 'Mage', tier: 'base', maxLevel: 15, primary: 'mag', kind: 'combat', awakenable: true, caster: true },
    ],
    skills: parts.skills ?? [],
    endings: parts.endings ?? [{ id: 'fallback', title: 'A Life Lived', text: 'It ended.', priority: 0 }],
    names: parts.names ?? {
      given: { m: ['Ren'], f: ['Mia'] },
      kingdoms: ['Test Kingdom'],
      earthDeaths: [{ id: 'ed1', text: 'You died.', flag: 'ed1' }],
    },
    schools: parts.schools ?? [
      { id: 'flame', name: 'Flame', kind: 'magic', stat: 'mag', maxRank: 7, titles: MAGIC_TITLES, text: 'Fire.' },
      { id: 'tempest', name: 'Tempest School', kind: 'martial', stat: 'str', maxRank: 5, titles: MARTIAL_TITLES, text: 'Wind blades.' },
    ],
    techniques: parts.techniques ?? [
      { id: 'ember_spark', name: 'Ember Spark', school: 'flame', circle: 1, manaCost: 3, text: 'A spark.' },
      { id: 'gale_cut', name: 'Gale Cut', school: 'tempest', circle: 1, manaCost: 0, text: 'A cut.' },
    ],
  }
}

export function makeState(overrides: Partial<GameState> & { life?: Life } = {}): GameState {
  return {
    version: 2,
    seed: 1,
    rngState: 1,
    life: makeLife(),
    meta: { endingsUnlocked: [], recentEvents: [], totalLives: 0 },
    pending: [],
    chains: [],
    ...overrides,
  }
}

export function makeEvent(overrides: Partial<GameEvent> = {}): GameEvent {
  return {
    id: 'e1',
    title: 'Event',
    text: 'Something happens.',
    ageRange: [0, 100],
    weight: 1,
    choices: [{ label: 'Ok', outcomes: [{ chance: 1, effects: {} }] }],
    ...overrides,
  }
}

/** Index of the first choice of the pending event the life can pick right now (0 if none is known). */
export function openChoice(game: GameState, content: Content): number {
  const ev = content.eventsById.get(game.pending[0])
  const i = ev ? ev.choices.findIndex((c) => choiceBlockReason(game.life, c, content) === null) : -1
  return Math.max(0, i)
}
