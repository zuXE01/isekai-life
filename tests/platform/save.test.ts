import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { advanceYear } from '../../src/engine/year'
import { newGame } from '../../src/engine/life'
import { resolveChoice } from '../../src/engine/resolve'
import { deserialize, localSaveStore, memorySaveStore, migrations, saveVersion, serialize } from '../../src/platform/save'

function stateWithPending() {
  const content = loadContent()
  let s = newGame(7, content)
  for (let i = 0; i < 200 && s.pending.length === 0 && s.life?.alive !== false; i++) s = advanceYear(s, content)
  return { content, s }
}

describe('saves', () => {
  it('round-trips', () => {
    const s = newGame(1, loadContent())
    expect(deserialize(serialize(s))).toEqual(s)
  })
  it('returns null for corrupt or invalid input', () => {
    expect(deserialize('{not json')).toBeNull()
    expect(deserialize('{"version":1}')).toBeNull()
    expect(deserialize(null)).toBeNull()
    expect(deserialize('{"version":99}')).toBeNull()
  })
  it('keeps a pending event and identical outcome after reload', () => {
    const { content, s } = stateWithPending()
    expect(s.pending.length).toBeGreaterThan(0)
    const re = deserialize(serialize(s))!
    expect(re.pending[0]).toEqual(s.pending[0])
    expect(resolveChoice(re, content, 0)).toEqual(resolveChoice(s, content, 0))
  })
  it('migrates a version 0 save', () => {
    const s = newGame(2, loadContent())
    const old = { ...s, version: 0 }
    migrations[0] = (x) => ({ ...(x as object), version: 1 })
    try {
      // Old saves never recorded the class at birth, so migration leaves it out.
      const { class: _birthClass, ...origin } = s.life.origin
      expect(deserialize(JSON.stringify(old))).toEqual({ ...s, life: { ...s.life, origin } })
    } finally {
      delete migrations[0]
    }
    expect(deserialize(JSON.stringify(old))).toBeNull()
  })
  it('memory store works', async () => {
    const m = memorySaveStore()
    expect(await m.load()).toBeNull()
    await m.save('x')
    expect(await m.load()).toBe('x')
    await m.clear()
    expect(await m.load()).toBeNull()
  })
  it('surfaces local storage save failures while load and clear remain defensive', async () => {
    const boom = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: boom, setItem: boom, removeItem: boom })
    await expect(localSaveStore.load()).resolves.toBeNull()
    await expect(localSaveStore.save('x')).rejects.toThrow('blocked')
    await expect(localSaveStore.clear()).resolves.toBeUndefined()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('migrates a Plan 1 (version 1) save with an open event card', () => {
    const { s } = stateWithPending()
    const {
      actionPoints: _a, mana: _m, manaMax: _mm, mastery: _ms, techniques: _t,
      questBoard: _q, deepestFloor: _d, guild: _g, dive: _v, people: _p,
      inventory: _inventory, equipped: _equipped, nextItemUid: _uid, ...v1life
    } = s.life
    delete (v1life as Record<string, unknown>).class
    delete (v1life as Record<string, unknown>).standing
    delete (v1life as Record<string, unknown>).magic
    delete (v1life as Record<string, unknown>).evolution
    delete (v1life as Record<string, unknown>).tribeRank
    const { bloodline: _b, ...oldState } = s
    const v1 = { ...oldState, version: 1, life: v1life }
    const re = deserialize(JSON.stringify(v1))!
    expect(re).not.toBeNull()
    expect(re.version).toBe(9)
    expect(re.pending[0]).toBe(s.pending[0])
    expect(re.life.actionPoints).toBe(3)
    expect(re.life.mastery).toEqual({})
    expect(re.life.techniques).toEqual([])
    expect(re.life.manaMax).toBe(5 + Math.floor(s.life.stats.mag / 10))
    expect(re.life.mana).toBe(re.life.manaMax)
  })

  it('migrates a Plan 2 (version 2) save with an open event card', () => {
    const { s } = stateWithPending()
    const {
      questBoard: _q, deepestFloor: _d, guild: _g, dive: _v, people: _p,
      inventory: _inventory, equipped: _equipped, nextItemUid: _uid, ...v2life
    } = s.life
    delete (v2life as Record<string, unknown>).class
    delete (v2life as Record<string, unknown>).standing
    delete (v2life as Record<string, unknown>).magic
    delete (v2life as Record<string, unknown>).evolution
    delete (v2life as Record<string, unknown>).tribeRank
    const { bloodline: _b, ...oldState } = s
    const v2 = { ...oldState, version: 2, life: v2life }
    const re = deserialize(JSON.stringify(v2))!
    expect(re).not.toBeNull()
    expect(re.version).toBe(9)
    expect(re.pending[0]).toBe(s.pending[0])
    expect(re.life.questBoard).toEqual([])
    expect(re.life.deepestFloor).toEqual({})
    expect(re.life.guild).toBeUndefined()
    expect(re.life.dive).toBeUndefined()
  })

  it('migrates a Plan 3 (version 3) save to no people and an empty bloodline', () => {
    const { s } = stateWithPending()
    const { people: _p, inventory: _inventory, equipped: _equipped, nextItemUid: _uid, ...v3life } = s.life
    delete (v3life as Record<string, unknown>).class
    delete (v3life as Record<string, unknown>).standing
    delete (v3life as Record<string, unknown>).magic
    delete (v3life as Record<string, unknown>).evolution
    delete (v3life as Record<string, unknown>).tribeRank
    const { bloodline: _b, ...rest } = s
    const v3 = { ...rest, version: 3, life: v3life }
    const re = deserialize(JSON.stringify(v3))!
    expect(re).not.toBeNull()
    expect(re.version).toBe(9)
    expect(re.pending[0]).toBe(s.pending[0])
    expect(re.life.people).toEqual([])
    expect(re.bloodline).toEqual({ name: '', generation: 1, inheritedBonus: {}, ancestors: [], mystery: { chapter: 0 } })
  })

  it('reads the version of a raw save', () => {
    expect(saveVersion('{"version":7}')).toBe(7)
    expect(saveVersion('{nope')).toBeNull()
    expect(saveVersion(null)).toBeNull()
    expect(saveVersion('{"version":"x"}')).toBeNull()
  })
  it('migrates a version 4 save with and without a mid-dive state', () => {
    const current = newGame(123, loadContent())
    const toV4 = (life: typeof current.life) => {
      const { inventory: _inventory, equipped: _equipped, nextItemUid: _uid, dive, ...oldLife } = life
      delete (oldLife as Record<string, unknown>).class
      delete (oldLife as Record<string, unknown>).standing
      delete (oldLife as Record<string, unknown>).magic
      delete (oldLife as Record<string, unknown>).evolution
      delete (oldLife as Record<string, unknown>).tribeRank
      const oldDive = dive ? (({ items: _items, ...rest }) => rest)(dive) : undefined
      return { ...current, version: 4, life: { ...oldLife, dive: oldDive } }
    }
    for (const old of [
      toV4(current.life),
      toV4({ ...current.life, dive: { dungeonId: 'old_ruins', floor: 4, loot: 20, xp: 60, items: [] } }),
    ]) {
      const result = deserialize(JSON.stringify(old))
      expect(result?.version).toBe(9)
      expect(result?.life.inventory).toEqual([])
      expect(result?.life.equipped).toEqual({})
      expect(result?.life.nextItemUid).toBe(1)
      if (result?.life.dive) expect(result.life.dive.items).toEqual([])
    }
  })
  it('local backup never throws', async () => {
    const boom = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: boom, setItem: boom, removeItem: boom })
    await expect(localSaveStore.backup('x')).resolves.toBeUndefined()
    vi.unstubAllGlobals()
  })
  it('migrates a v5 monster without losing its people, magic or studied schools', () => {
    const current = newGame(81, loadContent())
    const v5Life = {
      ...current.life,
      raceId: 'slime',
      origin: { ...current.life.origin, familyTier: 'peasant' },
      mana: 12,
      manaMax: 12,
      mastery: { flame: { rank: 2, progress: 10 } },
      people: [{ id: 'p1', name: 'Old Parent', sex: 'f', raceId: 'slime', role: 'parent', bornAt: -30, affinity: 70, alive: true, power: 0, inParty: false }],
    }
    const migrated = deserialize(JSON.stringify({
      ...current, version: 5, life: { ...v5Life, class: undefined, standing: undefined, magic: undefined, evolution: undefined, tribeRank: undefined },
    }))!
    expect(migrated.version).toBe(9)
    expect(migrated.life.class).toBeUndefined()
    expect(migrated.life.standing[migrated.life.kingdom]).toBe(-60)
    expect(migrated.life.magic).toEqual({ awakened: true, knownSchools: ['flame'], awakenRolls: 0 })
    expect(migrated.life.people[0].name).toBe('Old Parent')
  })

  it('migrates a v5 human noble into class without retaining origin.familyTier', () => {
    const current = newGame(82, loadContent())
    const migrated = deserialize(JSON.stringify({
      ...current,
      version: 5,
      life: {
        ...current.life,
        raceId: 'human',
        origin: { ...current.life.origin, familyTier: 'noble' },
        class: undefined,
        standing: undefined,
        magic: undefined,
        evolution: undefined,
      },
    }))!
    expect(migrated.life.class).toBe('noble')
    expect(migrated.life.origin).not.toHaveProperty('familyTier')
  })

  it('migrates a v6 save into version 9 without losing gear or pending events', () => {
    const current = newGame(83, loadContent())
    const v6 = {
      ...current,
      version: 6,
      pending: ['adult_guild_quest'],
      life: {
        ...current.life,
        inventory: [{ uid: 'i1', itemId: 'iron_short_sword', years: 4, soulName: 'Kindling' }],
        equipped: { weapon: 'i1' },
      },
    }
    const migrated = deserialize(JSON.stringify(v6))
    expect(migrated?.version).toBe(9)
    expect(migrated?.pending).toEqual(['adult_guild_quest'])
    expect(migrated?.life.inventory[0]).toEqual(v6.life.inventory[0])
    expect(migrated?.life.equipped.weapon).toBe('i1')
  })

  it('migrates a generation-three version-8 save with bounded Earth memory and seeded people', () => {
    const current = newGame(720, loadContent())
    const source = {
      ...current,
      version: 8,
      bloodline: { ...current.bloodline, generation: 3 },
      life: {
        ...current.life,
        earth: undefined,
        people: [{
          id: 'p-old', name: 'Old Friend', sex: 'f', raceId: 'human', role: 'friend',
          bornAt: 0, affinity: 37, alive: true, power: 20, inParty: false,
        }],
      },
    }
    const migrated = deserialize(JSON.stringify(source))
    expect(migrated?.version).toBe(9)
    expect(migrated?.life.earth).toEqual({ strength: 0.25, introduced: [] })
    expect(migrated?.life.people[0]).toMatchObject({
      traits: expect.any(Array), ambition: null, remembers: [], debt: 0, regard: 37,
    })
  })
})
