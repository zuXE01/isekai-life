import { ages } from './ageing'
import { oldAgeChance } from './death'
import { memoryText } from './memory'
import type { Rng } from './rng'
import type { Content, Life, Person, Role } from './types'

export const ROLES: readonly Role[] = ['parent', 'sibling', 'friend', 'rival', 'lover', 'spouse', 'child']
export const TRAITS = ['proud', 'greedy', 'loyal', 'reckless', 'kind', 'jealous', 'ambitious', 'timid', 'pious', 'cunning', 'honest', 'restless'] as const

const DEFAULT_AFFINITY: Partial<Record<Role, number>> = { friend: 30, rival: -30, lover: 50 }

export function personAge(life: Life, p: Person): number {
  return life.age - p.bornAt
}

/** An id nobody has, counting someone who was unwritten and may come back. */
function nextPersonId(life: Life): string {
  const taken = [...life.people, ...(life.unwritten ? [life.unwritten] : [])].map((p) => Number(/^p(\d+)$/.exec(p.id)?.[1] ?? 0))
  return `p${Math.max(life.people.length, ...taken) + 1}`
}

/** Living people of a role, highest affinity first (stable for ties). */
export function livingWithRole(life: Life, role: Role): Person[] {
  return life.people
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.alive && p.role === role)
    .sort((a, b) => b.p.affinity - a.p.affinity || a.i - b.i)
    .map(({ p }) => p)
}

function pickName(life: Life, content: Content, rng: Rng, sex: 'm' | 'f'): string {
  const list = content.names.given[sex]
  const taken = new Set([life.name, ...(life.unwritten ? [life.unwritten.name] : []), ...life.people.filter((p) => p.alive).map((p) => p.name)])
  let name = list[rng.int(0, list.length - 1)]
  for (let i = 0; i < 5 && taken.has(name); i++) name = list[rng.int(0, list.length - 1)]
  return name
}

/** A new person in this life's frame. The id is the next free `p<n>`. */
import { face,inheritedFace } from './appearance'

/** Put whoever was unwritten back where they were. */
export function writeBack(life: Life): { life: Life; logs: string[] } {
  if (!life.unwritten) return { life, logs: [] }
  const { unwritten, ...rest } = life
  const affinity = Math.min(100, unwritten.affinity + 20)
  return {
    life: { ...rest, people: [...rest.people, { ...unwritten, inParty: false, affinity }] },
    logs: [`${unwritten.name} is at the door, asking why you look like that.`],
  }
}

export function makePerson(
  life: Life,
  content: Content,
  rng: Rng,
  role: Role,
  opts: { age?: number; raceId?: string; affinity?: number; sex?: 'm' | 'f'; tribeMember?: boolean; bud?: boolean } = {},
): Person {
  const sex = opts.sex ?? (rng.chance(0.5) ? 'm' : 'f')
  const raceId =
    opts.raceId ??
    (rng.chance(0.7) ? life.raceId : (rng.pickWeighted(content.races.map((r) => ({ item: r.id, weight: r.weight }))) ?? life.raceId))
  // Near the player's age, but no older than a grown adult of their own race (a short-lived friend of an elf is not 150).
  const lifespan = content.races.find((r) => r.id === raceId)?.lifespan ?? 0
  const near = Math.max(0, life.age + rng.int(-3, 3))
  const age = opts.age ?? (lifespan > 0 ? Math.min(near, Math.floor(0.7 * lifespan)) : near)
  const affinity = opts.affinity ?? ((DEFAULT_AFFINITY[role] ?? 0) +
    (life.cheatSkill === 'kindred_heart' && role in DEFAULT_AFFINITY ? 20 : 0))
  const traits = [TRAITS[rng.int(0, TRAITS.length - 1)]!]
  if (rng.chance(0.35)) {
    const second = TRAITS[rng.int(0, TRAITS.length - 1)]!
    if (!traits.includes(second)) traits.push(second)
  }
  const ambitionKind = rng.pickWeighted(content.ambitions.map((ambition) => ({ item: ambition.kind, weight: 1 })))
  // Somebody unwritten still has a face, and nobody else gets it.
  const faceSeed = life.id + ':' + (life.people.length + (life.unwritten ? 1 : 0))
  return {
    id: nextPersonId(life),
    appearance: role === 'child' ? inheritedFace(faceSeed, life.appearance ?? face(life.id)) : face(faceSeed),
    name: pickName(life, content, rng, sex),
    sex,
    raceId,
    role,
    bornAt: life.age - age,
    affinity,
    alive: true,
    power: rng.int(10, 50),
    health: 100,
    inParty: false,
    tribeMember: opts.tribeMember,
    bud: opts.bud,
    traits,
    ambition: rng.chance(0.35) && ambitionKind ? { kind: ambitionKind, progress: 0 } : null,
    remembers: [],
    debt: 0,
    regard: affinity,
  }
}

/** Two parents and 0–2 older siblings, all of the player's race. */
export function birthFamily(life: Life, content: Content, rng: Rng): Person[] {
  const path = content.racePaths.find((entry) => entry.raceId === life.raceId)
  if (path?.birthFamily === 'none') return []
  let draft: Life = { ...life, people: [] }
  const add = (p: Person) => {
    draft = { ...draft, people: [...draft.people, p] }
  }
  if (path?.birthFamily === 'tribe') {
    const surname = content.names.surnames[rng.int(0, content.names.surnames.length - 1)] ?? 'Stone'
    for (let i = 0, count = rng.int(2, 4); i < count; i++) {
      const sex = rng.chance(0.5) ? 'm' : 'f'
      const taken = new Set([life.name, ...draft.people.map((person) => person.name.split(' ')[0])])
      const names = content.names.given[sex]
      let given = names[rng.int(0, names.length - 1)]
      for (let attempt = 0; attempt < 8 && taken.has(given); attempt++) given = names[rng.int(0, names.length - 1)]
      const person = makePerson(draft, content, rng, 'friend', {
        sex,
        raceId: life.raceId,
        age: rng.int(2, 12),
        affinity: rng.int(20, 70),
        tribeMember: true,
      })
      add({ ...person, name: `${taken.has(given) ? `${given}${i + 1}` : given} ${surname}` })
    }
    return draft.people
  }
  for (const sex of ['m', 'f'] as const) {
    add(makePerson(draft, content, rng, 'parent', { sex, raceId: life.raceId, age: rng.int(20, 35), affinity: rng.int(40, 80) }))
  }
  const siblings = rng.int(0, 2)
  for (let i = 0; i < siblings; i++) {
    add(makePerson(draft, content, rng, 'sibling', { raceId: life.raceId, age: rng.int(1, 8), affinity: rng.int(20, 60) }))
  }
  return draft.people
}

/** The lover a wedding card is about. */
export function betrothed(life: Life): Person | undefined {
  return livingWithRole(life, 'spouse').length ? undefined : livingWithRole(life, 'lover').find((p) => personAge(life, p) >= 18)
}

export function partyBonus(life: Life): number {
  return life.people.filter((p) => p.alive && p.inParty).reduce((n, p) => n + Math.floor(p.power / 4), 0)
}

/** Replace {role} placeholders with the name of the closest living person of that role, or "someone". */
export function fillNames(text: string, life: Life, content?: Content, worldYear = 0): string {
  const season = ['spring', 'summer', 'autumn', 'winter'][((worldYear % 4) + 4) % 4] as 'spring' | 'summer' | 'autumn' | 'winter'
  return text.replace(/\{(\w+)(?::([^}]+))?\}/g, (whole, token: string, id?: string) => {
    if (token === 'youthEcho') return life.flags.youth_echo ? ({
  "human": "The baker waves from the gate. Today you get to count the lunch money.",
  "elf": "The feather lifts off the page and points into the wind.",
  "dwarf": "A new line in the margin reads \"Shortcut to our bench.\"",
  "goblin": "An eggshell cracks in your pocket. A gosling answers the chief.",
  "slime": "The mouse stays beside you when the great shadow falls.",
  "wolfkin": "The pup you waited for saves you a place by the fire.",
  "catkin": "Your little shadow has learned to silence a bell with one paw."
} as Record<string,string>)[life.raceId]+' ' : ''
    if (token === 'tideAfter') return life.flags.used_tide ? 'The books were lost, but the child you helped is here to sign her name.' : 'Your rescued register lies open. The ink still smells faintly of river mud.'
    if (token === 'galeAfter') return life.flags.used_gale ? 'He has hung a second bell on the shore.' : 'A new coil of rope waits on every post.'
    if (token === 'stoneAfter') return life.flags.used_stone ? 'Two wedding rings are embroidered on a scrap of canvas.' : 'Inside is a tiny painted umbrella.'
    if (token === 'lesson') return content?.schools.find(s => s.id === life.flags.bench_school)?.kind === 'martial' ? 'the footwork for a turning guard' : 'the three loops of a casting circle'
    if (token === 'classmate') return String(life.flags.bench_name ?? 'your classmate')
    if (token.startsWith('bench')) {
      const branch = life.arcs.find(a=>a.id==='empty_bench' || a.id==='river_lesson')?.branch
      const name = String(life.flags.bench_name ?? 'your classmate')
      const alive = life.people.some(p=>p.id===life.flags.bench_peer && p.alive)
      if (token === 'benchDelivery') return (alive ? name : 'A relative of ' + name) + ' brings you a new edition of the notebook.'
      if (token === 'benchCredit') return branch?.trial === 'own' ? 'Your old signature is printed beneath the correction.' : 'The publishers have finally named the first edition as the source.'
      if (token === 'benchEvidence') return branch?.notes === 'share' ? 'The same bird perches in both margins.' : branch?.notes === 'tutor' ? (alive ? name + ' explains the missing turn.' : 'A note in the margin explains the turn you practised together.') : life.flags.river_school ? 'The other slate bears Iri’s initials.' : 'The second book belongs to Iri.'
    }
    if (token === 'years') return content && !ages(life, content) ? '' : `${id === '10' ? 'ten' : id} years and `
    if (token === 'toll') return content && !ages(life, content) ? '30 health' : `${id === '10' ? 'ten' : id} years`
    if (token === 'holder') return String(life.flags.door_holder ?? 'someone you used to be')
    if (token === 'unwritten') return life.unwritten?.name ?? 'someone'
    // {if:story.key=value|text} adds text when an earlier choice in that story matches. The story "flag" reads the life's flags.
    if (token === 'if') {
      const [, story, key, value, line] = /^(\w+)\.(\w+)=(\w+)\|(.*)$/.exec(id ?? '') ?? []
      const actual = story === 'flag' ? life.flags[key!] ?? false : life.arcs.find((arc) => arc.id === story)?.branch[key!]
      return story && String(actual) === value ? line! : ''
    }
    if (token === 'name') return life.name
    if (token === 'kingdom') return content?.kingdoms.find((entry) => entry.id === life.kingdom)?.name ?? life.kingdom
    if (token === 'class') return life.class ?? 'commoner'
    if (token === 'raceStir') return content?.racePaths.find((entry) => entry.raceId === life.raceId)?.stirText ?? 'Something stirs within you.'
    if (token === 'memory') return memoryText(life, id ?? '') || 'an old memory'
    if (token === 'traitPerson') return life.people.find((person) => person.alive && person.traits.length > 0)?.name ?? 'someone'
    if (token === 'debtor') return life.people.find((person) => person.alive && person.debt !== 0)?.name ?? 'someone'
    if (token === 'parent' && typeof life.flags.parent_name === 'string' && !livingWithRole(life, 'parent').length) return life.flags.parent_name
    if (token === 'lateParent') return String(life.flags.parent_name ?? life.flags.ancestor_name ?? 'your parent')
    if (token === 'ancestor') return typeof life.flags.ancestor_name === 'string' ? life.flags.ancestor_name : 'your ancestor'
    if (token === 'parentMemory') return life.memories.find((memory) => memory.inherited)?.text ?? 'a story from long ago'
    if (token === 'parentArc') return typeof life.flags.parent_arc === 'string' ? life.flags.parent_arc : 'an unfinished thread'
    if (token === 'season') {
      const options = content?.seasons[season] ?? []
      return options.length > 0 ? options[life.age % options.length]! : season
    }
    if (!(ROLES as readonly string[]).includes(token)) return whole
    return livingWithRole(life, token as Role)[0]?.name ?? 'someone'
  })
}

const clampAffinity = (n: number) => Math.max(-100, Math.min(100, Math.round(n)))

/** Change one person's affinity; a rival who reaches 20 becomes a friend. */
export function withAffinity(p: Person, delta: number, cause: 'normal' | 'gift' | 'insult' = 'normal'): { person: Person; logs: string[] } {
  let adjusted = delta
  if (adjusted < 0 && p.traits.includes('loyal')) adjusted = Math.ceil(adjusted / 2)
  if (cause === 'gift' && adjusted > 0 && p.traits.includes('kind')) adjusted *= 2
  if (cause === 'insult' && adjusted < 0 && p.traits.includes('proud')) adjusted *= 2
  const affinity = clampAffinity(p.affinity + adjusted)
  const regard = clampAffinity(p.regard + adjusted)
  if (p.role === 'rival' && affinity >= 20) {
    return { person: { ...p, affinity, regard, role: 'friend' }, logs: [`${p.name} is no longer your rival.`] }
  }
  return { person: { ...p, affinity, regard }, logs: [] }
}


/** Every living person's affinity moves toward 0 by `years`, never past it. */
export function driftAffinity(people: Person[], years: number): Person[] {
  return people.map((p) => {
    if (!p.alive || p.affinity === 0) return p
    const step = Math.min(Math.abs(p.affinity), years)
    return { ...p, affinity: p.affinity - Math.sign(p.affinity) * step }
  })
}

const CLOSE: Role[] = ['parent', 'spouse', 'child']

/** Old age comes for the people around you too (ageless races excepted). */
export function agePeople(life: Life, content: Content, rng: Rng): { life: Life; logs: string[] } {
  const logs: string[] = []
  let happiness = life.happiness
  let soulShaken = false
  const people = life.people.map((p) => {
    if (!p.alive) return p
    const lifespan = content.races.find((r) => r.id === p.raceId)?.lifespan ?? 75
    const chance = oldAgeChance(personAge(life, p), lifespan)
    if (chance <= 0 || !rng.chance(chance)) return p
    logs.push(`${p.name}, your ${p.role}, died.`)
    happiness -= CLOSE.includes(p.role) ? 15 : 5
    if (p.role === 'spouse' || p.role === 'child') soulShaken = true
    return { ...p, alive: false, inParty: false, diedAt: life.age }
  })
  const pantry = life.cheatSkill === 'infinite_pantry' || life.skills.some((skill) => skill.skillId === 'infinite_pantry')
  return {
    life: {
      ...life,
      people,
      happiness: Math.max(pantry ? 20 : 0, Math.min(100, happiness)),
      ...(soulShaken ? { flags: { ...life.flags, soul_shaken: true,
        ...(life.people.some((p,i) => p.alive && p.role === 'spouse' && !people[i].alive)
          ? { married: false, widowed: true } : {}),
      } } : {}),
    },
    logs,
  }
}
