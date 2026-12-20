import { oldAgeChance } from './death'
import type { Rng } from './rng'
import type { Content, Life, Person, Role } from './types'

export const ROLES: readonly Role[] = ['parent', 'sibling', 'friend', 'rival', 'lover', 'spouse', 'child']

const DEFAULT_AFFINITY: Partial<Record<Role, number>> = { friend: 30, rival: -30, lover: 50 }

export function personAge(life: Life, p: Person): number {
  return life.age - p.bornAt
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
  const taken = new Set([life.name, ...life.people.filter((p) => p.alive).map((p) => p.name)])
  let name = list[rng.int(0, list.length - 1)]
  for (let i = 0; i < 5 && taken.has(name); i++) name = list[rng.int(0, list.length - 1)]
  return name
}

/** A new person in this life's frame. The id is the next free `p<n>`. */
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
  return {
    id: `p${life.people.length + 1}`,
    name: pickName(life, content, rng, sex),
    sex,
    raceId,
    role,
    bornAt: life.age - age,
    affinity: opts.affinity ?? DEFAULT_AFFINITY[role] ?? 0,
    alive: true,
    power: rng.int(10, 50),
    inParty: false,
    tribeMember: opts.tribeMember,
    bud: opts.bud,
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

export function partyBonus(life: Life): number {
  return life.people.filter((p) => p.alive && p.inParty).reduce((n, p) => n + Math.floor(p.power / 4), 0)
}

/** Replace {role} placeholders with the name of the closest living person of that role, or "someone". */
export function fillNames(text: string, life: Life): string {
  return text.replace(/\{(\w+)\}/g, (whole, role: string) => {
    if (!(ROLES as readonly string[]).includes(role)) return whole
    return livingWithRole(life, role as Role)[0]?.name ?? 'someone'
  })
}

const clampAffinity = (n: number) => Math.max(-100, Math.min(100, Math.round(n)))

/** Change one person's affinity; a rival who reaches 20 becomes a friend. */
export function withAffinity(p: Person, delta: number): { person: Person; logs: string[] } {
  const affinity = clampAffinity(p.affinity + delta)
  if (p.role === 'rival' && affinity >= 20) {
    return { person: { ...p, affinity, role: 'friend' }, logs: [`${p.name} is no longer your rival.`] }
  }
  return { person: { ...p, affinity }, logs: [] }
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
      ...(soulShaken ? { flags: { ...life.flags, soul_shaken: true } } : {}),
    },
    logs,
  }
}
