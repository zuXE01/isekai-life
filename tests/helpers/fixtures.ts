import { choiceBlockReason } from '../../src/engine/conditions'
import type { Content, GameEvent, GameState, Life, Person } from '../../src/engine/types'

type LifeOverrides = Omit<Partial<Life>, 'stats' | 'standing'> & {
  stats?: Partial<Life['stats']>
  standing?: Life['standing'] | number
}

export function makeLife(overrides: LifeOverrides = {}): Life {
  const base: Life = {
    id: 'life-1',
    name: 'Test',
    sex: 'm',
    raceId: 'human',
    class: 'commoner',
    standing: { verdane: 40 },
    kingdom: 'verdane',
    magic: { awakened: true, knownSchools: ['flame', 'tempest'], awakenRolls: 0 },
    evolution: { stage: 0, form: null, guise: false },
    raceLevels: 0,
    age: 0,
    alive: true,
    origin: { earthDeath: 'ed1', kingdom: 'Test Kingdom' },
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
    questBoard: [],
    deepestFloor: {},
    inventory: [],
    equipped: {},
    nextItemUid: 1,
    properties: [],
    businesses: [],
    nextHoldingUid: 1,
    people: [],
    memories: [],
    arcs: [],
    goddess: { favour: 0, boonUsed: false },
    earth: { strength: 1, introduced: [] },
  }
  const kingdom = overrides.kingdom ?? base.kingdom
  const standing = typeof overrides.standing === 'number'
    ? { ...base.standing, [kingdom]: overrides.standing }
    : { ...base.standing, ...overrides.standing }
  return { ...base, ...overrides, kingdom, standing, stats: { ...base.stats, ...overrides.stats } }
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
        { id: 'swordsman', name: 'Swordsman', tier: 'base', maxLevel: 15, primary: 'str', minStats: { str: 25 }, kind: 'combat', awakenable: true },
        { id: 'mage', name: 'Mage', tier: 'base', maxLevel: 15, primary: 'mag', minStats: { mag: 25 }, kind: 'combat', awakenable: true, caster: true },
    ],
    skills: parts.skills ?? [],
    endings: parts.endings ?? [{ id: 'fallback', title: 'A Life Lived', text: 'It ended.', priority: 0 }],
    names: parts.names ?? {
      given: { m: ['Ren'], f: ['Mia'] },
      earthDeaths: [{ id: 'ed1', text: 'You died.', flag: 'ed1' }],
      surnames: ['Testwood', 'Oakrow'],
      soulNames: ['Kindling', 'Quietus'],
    },
    schools: parts.schools ?? [
      { id: 'flame', name: 'Flame', kind: 'magic', stat: 'mag', maxRank: 7, titles: MAGIC_TITLES, text: 'Fire.' },
      { id: 'tempest', name: 'Tempest School', kind: 'martial', stat: 'str', maxRank: 5, titles: MARTIAL_TITLES, text: 'Wind blades.' },
    ],
    techniques: parts.techniques ?? [
      { id: 'ember_spark', name: 'Ember Spark', school: 'flame', circle: 1, tier: 'common', manaCost: 3, text: 'A spark.' },
      { id: 'gale_cut', name: 'Gale Cut', school: 'tempest', circle: 1, tier: 'common', manaCost: 0, text: 'A cut.' },
    ],
    guilds: parts.guilds ?? [
      { id: 'adventurers', name: 'Test Guild', stat: 'str', text: 'Adventurers.' },
      { id: 'tower', name: 'Test Tower', stat: 'mag', text: 'Mages.', requires: { minStat: { mag: 30 } } },
    ],
    regions: parts.regions ?? [],
    dungeons: parts.dungeons ?? [
      { id: 'test_cave', name: 'Test Cave', text: 'Damp.', minRank: 'F', floors: 10, dangerPerFloor: 10, goldPerFloor: 5, bosses: { '5': 'Cave Warden', '10': 'Old Root' }, loot: [], kingdom: 'verdane' },
      { id: 'deep_vault', name: 'Deep Vault', text: 'Deep.', minRank: 'B', floors: 20, dangerPerFloor: 12, goldPerFloor: 20, bosses: {}, loot: [], kingdom: 'ashmoor' },
    ],
    quests: parts.quests ?? [
      { id: 'rats', title: 'Rats in the Granary', text: 'Squeak.', stat: 'str', guilds: ['adventurers', 'tower'] },
      { id: 'escort', title: 'Escort a Cart', text: 'Slow.', stat: 'cha', guilds: ['adventurers', 'tower'] },
      { id: 'herbs', title: 'Gather Moonherbs', text: 'Green.', stat: 'luk', guilds: ['adventurers', 'tower'] },
    ],
    duelists: parts.duelists ?? [
      { id: 'tempest_ace', name: 'Varo', title: 'the Gust', rank: 'D', school: 'tempest', power: 40, purse: 50, rep: 20, text: 'Fast.' },
      { id: 'still_kid', name: 'Pell', title: 'the Pond', rank: 'F', school: 'still_water', power: 10, purse: 5, rep: 5, text: 'Calm.' },
    ],
    items: parts.items ?? [],
    bosses: parts.bosses ?? [
      { id: 'test_cave_5', dungeon: 'test_cave', floor: 5, name: 'Cave Warden', text: 'A stone keeper.', power: 70, gold: 75, trick: { label: 'Turn aside its gaze', stat: 'luk', dc: 40 } },
      { id: 'test_cave_10', dungeon: 'test_cave', floor: 10, name: 'Old Root', text: 'A tangled guardian.', power: 120, gold: 150, trick: { label: 'Cut the root', stat: 'str', dc: 45 } },
    ],
    racePaths: parts.racePaths ?? [
      { raceId: 'human', rebirthLine: 'Born in {kingdom} as a {class}.', birthFamily: 'family', youth: 'school', callings: ['swordsman', 'mage'], stirText: 'A spark stirs.' },
      { raceId: 'slime', rebirthLine: 'Gathered in {kingdom}.', birthFamily: 'none', youth: 'feeding', callings: ['mage'], stirText: 'A ripple stirs.' },
    ],
    evolutions: parts.evolutions ?? [],
    paths: parts.paths ?? [],
    kingdoms: parts.kingdoms ?? [
      { id: 'verdane', name: 'Test Kingdom', text: '', travelCost: 25, priceMod: 1, standing: { kin: 0, beastblood: 0, monstrous: -1 } },
      { id: 'ashmoor', name: 'Ashmoor', text: '', travelCost: 45, priceMod: 1.1, standing: { kin: 0, beastblood: -1, monstrous: -2 } },
      { id: 'highvale', name: 'Highvale', text: '', travelCost: 40, priceMod: 1.15, standing: { kin: 1, beastblood: 0, monstrous: -1 } },
      { id: 'sunreach', name: 'Sunreach', text: '', travelCost: 35, priceMod: 0.9, standing: { kin: 0, beastblood: 1, monstrous: 0 } },
      { id: 'thornwick', name: 'Thornwick', text: '', travelCost: 30, priceMod: 0.95, standing: { kin: -1, beastblood: 1, monstrous: 1 } },
      { id: 'mistral_coast', name: 'the Mistral Coast', text: '', travelCost: 55, priceMod: 1.2, standing: { kin: 0, beastblood: -1, monstrous: 0 } },
    ],
    properties: parts.properties ?? [],
    businesses: parts.businesses ?? [],
    arcs: parts.arcs ?? [],
    worldEvents: parts.worldEvents ?? [],
    earthIdeas: parts.earthIdeas ?? [],
    secrets: parts.secrets ?? [],
    ambitions: parts.ambitions ?? [],
    epitaphs: parts.epitaphs ?? {
      openers: { human: ['A human life.'] }, memory: ['Remembered {memory}.'],
      arc: ['A thread ended.'], closers: { fallback: ['The story closed.'] }, fallback: ['A life was lived.'],
    },
    seasons: parts.seasons ?? { spring: ['Spring.'], summer: ['Summer.'], autumn: ['Autumn.'], winter: ['Winter.'] },
  }
}

export function makePerson(overrides: Partial<Person> = {}): Person {
  const affinity = overrides.affinity ?? 50
  return {
    id: 'p1', name: 'Pal', sex: 'f', raceId: 'human', role: 'friend', bornAt: 0,
    affinity, alive: true, power: 20, health: 100, inParty: false, traits: [], ambition: null,
    remembers: [], debt: 0, regard: affinity, ...overrides,
  }
}

export function makeState(overrides: Partial<GameState> & { life?: Life } = {}): GameState {
  return {
    version: 9,
    seed: 1,
    rngState: 1,
    life: makeLife(),
    bloodline: { name: 'Testwood', generation: 1, inheritedBonus: {}, ancestors: [] },
    meta: { endingsUnlocked: [], recentEvents: [], totalLives: 0 },
    pending: [],
    chains: [],
    seeds: [],
    world: { year: 0, events: [], deeds: [], flags: {}, festivalsSeen: {} },
    news: [],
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
  const i = ev ? ev.choices.findIndex((c) => choiceBlockReason(game.life, c, content, game.world) === null) : -1
  return Math.max(0, i)
}
