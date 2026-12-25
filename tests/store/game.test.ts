import { describe, expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { createGameStore } from '../../src/store/game'
import { newGame } from '../../src/engine/life'
import { memorySaveStore, serialize, deserialize } from '../../src/platform/save'
import type { SaveStore } from '../../src/platform/save'

import { openChoice } from '../helpers/fixtures'

const content = loadContent()
const mk = (save: SaveStore = memorySaveStore(), seed = 42) =>
  createGameStore(save, content, { seedSource: () => seed })

async function playToDeath(store: ReturnType<typeof mk>) {
  for (let i = 0; i < 5000 && store.getState().status === 'playing'; i++) {
    const g = store.getState().game!
    if (g.pending.length > 0) await store.getState().choose(openChoice(g, content))
    else await store.getState().ageUp()
  }
}

describe('game store', () => {
  it('init with empty save starts a life at age 0', async () => {
    const store = mk()
    expect(store.getState().status).toBe('loading')
    await store.getState().init()
    expect(store.getState().status).toBe('playing')
    expect(store.getState().game!.life.age).toBe(0)
  })

  it('resumes the same age and pending from the same SaveStore', async () => {
    const save = memorySaveStore()
    const a = mk(save)
    await a.getState().init()
    for (let i = 0; i < 200 && a.getState().game!.pending.length === 0 && a.getState().status === 'playing'; i++) {
      await a.getState().ageUp()
    }
    const b = mk(save, 999)
    await b.getState().init()
    expect(b.getState().game!.life.age).toBe(a.getState().game!.life.age)
    expect(b.getState().game!.pending).toEqual(a.getState().game!.pending)
    expect(b.getState().game).toEqual(a.getState().game)
  })

  it('choose with no pending is a no-op; bad index is a no-op', async () => {
    const store = mk()
    await store.getState().init()
    const before = store.getState().game
    await expect(store.getState().choose(0)).resolves.toBeUndefined()
    expect(store.getState().game).toEqual(before)
    for (let i = 0; i < 200 && store.getState().game!.pending.length === 0; i++) await store.getState().ageUp()
    const g = store.getState().game
    await expect(store.getState().choose(99)).resolves.toBeUndefined()
    expect(store.getState().game).toEqual(g)
  })

  it('ageUp is a no-op while an event is pending', async () => {
    const store = mk()
    await store.getState().init()
    for (let i = 0; i < 200 && store.getState().game!.pending.length === 0; i++) await store.getState().ageUp()
    const g = store.getState().game
    await store.getState().ageUp()
    expect(store.getState().game).toEqual(g)
  })

  it('death sets status dead and endingId; newLife keeps meta', async () => {
    const store = mk()
    await store.getState().init()
    await playToDeath(store)
    expect(store.getState().status).toBe('dead')
    const g = store.getState().game!
    expect(g.endingId).toBeTruthy()
    expect(g.pending).toEqual([])
    expect(g.meta.totalLives).toBe(1)
    await store.getState().newLife()
    expect(store.getState().status).toBe('playing')
    expect(store.getState().game!.meta.totalLives).toBe(1)
    expect(store.getState().game!.life.age).toBe(0)
  })

  it('newLife is a no-op while playing', async () => {
    const store = mk()
    await store.getState().init()
    const g = store.getState().game
    await store.getState().newLife()
    expect(store.getState().game).toEqual(g)
  })

  it('a dead save reloads as dead', async () => {
    const save = memorySaveStore()
    const a = mk(save)
    await a.getState().init()
    await playToDeath(a)
    const b = mk(save)
    await b.getState().init()
    expect(b.getState().status).toBe('dead')
  })

  it('survives a failing SaveStore and a corrupt save', async () => {
    const bad: SaveStore = {
      load: async () => { throw new Error('x') },
      save: async () => { throw new Error('x') },
      clear: async () => {},
      backup: async () => { throw new Error('x') },
    }
    const s = mk(bad)
    await s.getState().init()
    await s.getState().ageUp()
    expect(s.getState().status).toBe('playing')
    expect(s.getState().saveError).toBe(true)
    await s.getState().retrySave()
    expect(s.getState().saveError).toBe(true)
    const corrupt = memorySaveStore()
    await corrupt.save('{nope')
    const c = mk(corrupt)
    await c.getState().init()
    expect(c.getState().game!.life.age).toBe(0)
  })

  it('rejects overlapping transitions and stale event choices', async () => {
    let delayed = false
    let release!: () => void
    const save: SaveStore = {
      load: async () => null,
      save: async () => {
        if (delayed) await new Promise<void>((resolve) => { release = resolve })
      },
      clear: async () => {},
      backup: async () => {},
    }
    const store = mk(save)
    await store.getState().init()
    delayed = true
    const first = store.getState().ageUp()
    const second = store.getState().ageUp()
    await second
    expect(store.getState().game!.life.age).toBe(1)
    expect(store.getState().actionInProgress).toBe(true)
    release()
    await first
    expect(store.getState().actionInProgress).toBe(false)

    delayed = false
    let game = store.getState().game!
    for (let i = 0; i < 200 && game.pending.length === 0; i++) {
      await store.getState().ageUp()
      game = store.getState().game!
    }
    if (game.pending.length > 0) {
      const oldEventId = game.pending[0]
      const event = content.eventsById.get(oldEventId)!
      const choiceId = event.choices[0].id ?? '0'
      delayed = true
      const firstChoice = store.getState().choose(oldEventId, choiceId)
      const duplicateChoice = store.getState().choose(oldEventId, choiceId)
      await duplicateChoice
      expect(store.getState().actionInProgress).toBe(true)
      release()
      await firstChoice
      const after = store.getState().game
      delayed = false
      await store.getState().choose(oldEventId, choiceId)
      expect(store.getState().game).toBe(after)
    }
  })

  it('retries the latest in-memory save after a failed write', async () => {
    let fails = true
    let latest = ''
    const save: SaveStore = {
      load: async () => null,
      save: async (raw) => {
        if (fails) throw new Error('quota')
        latest = raw
      },
      clear: async () => {},
      backup: async () => {},
    }
    const store = mk(save)
    await store.getState().init()
    expect(store.getState().saveError).toBe(true)
    await store.getState().ageUp()
    const newest = store.getState().game
    fails = false
    await store.getState().retrySave()
    expect(store.getState().saveError).toBe(false)
    expect(deserialize(latest)).toEqual(newest)
  })

  it('autosaves after actions', async () => {
    const save = memorySaveStore()
    const s = mk(save)
    await s.getState().init()
    await s.getState().ageUp()
    expect(deserialize(await save.load())).toEqual(s.getState().game)
    expect(serialize(s.getState().game!)).toBe(await save.load())
  })

  it('drops pending and chains that name events missing from content', async () => {
    const save = memorySaveStore()
    const base = newGame(42, content)
    await save.save(serialize({ ...base, pending: ['gone'], chains: [{ id: 'gone', atAge: 99 }] }))
    const s = mk(save)
    await s.getState().init()
    const g = s.getState().game!
    expect(g.pending).not.toContain('gone')
    expect(g.chains.map((c) => c.id)).not.toContain('gone')
    expect(s.getState().status).toBe('playing')
    await s.getState().ageUp()
    expect(s.getState().game!.life.age).toBe(1)
  })
  it('drops unknown saved item ids and warns instead of crashing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const save = memorySaveStore()
    const game = newGame(44, content)
    await save.save(serialize({
      ...game,
      life: {
        ...game.life,
        inventory: [{ uid: 'i1', itemId: 'missing_blade', years: 10, soulName: 'Northwind' }],
        equipped: { weapon: 'i1' },
        nextItemUid: 2,
      },
    }))
    const store = mk(save)
    await store.getState().init()
    expect(store.getState().game!.life.inventory).toEqual([])
    expect(store.getState().game!.life.equipped).toEqual({})
    expect(warn).toHaveBeenCalledWith('Dropped unknown saved item \"missing_blade\".')
    warn.mockRestore()
  })

  describe('train actions', () => {
    it('act spends a point and autosaves', async () => {
      const save = memorySaveStore()
      const a = mk(save)
      await a.getState().init()
      if (a.getState().game!.pending.length > 0) await a.getState().choose(openChoice(a.getState().game!, content))
      await a.getState().act({ type: 'rest' })
      expect(a.getState().game!.life.actionPoints).toBe(2)
      const b = mk(save, 999)
      await b.getState().init()
      expect(b.getState().game!.life.actionPoints).toBe(2)
    })
    it('act with no points left is a no-op', async () => {
      const store = mk()
      await store.getState().init()
      for (let i = 0; i < 3; i++) await store.getState().act({ type: 'rest' })
      const before = store.getState().game
      await store.getState().act({ type: 'rest' })
      expect(store.getState().game).toBe(before)
    })
    it('act while an event is pending is a no-op', async () => {
      const store = mk()
      await store.getState().init()
      for (let i = 0; i < 200 && store.getState().game!.pending.length === 0; i++) await store.getState().ageUp()
      const before = store.getState().game
      expect(before!.pending.length).toBeGreaterThan(0)
      await store.getState().act({ type: 'rest' })
      expect(store.getState().game).toBe(before)
    })
  })

  describe('older and newer saves', () => {
    it('a throwing backup still starts a new game', async () => {
      const raw = JSON.stringify({ version: 99 })
      const bad: SaveStore = {
        load: async () => raw,
        save: async () => {},
        clear: async () => {},
        backup: async () => { throw new Error('x') },
      }
      const s = mk(bad)
      await s.getState().init()
      expect(s.getState().status).toBe('playing')
    })
    it('backs up a save from a newer game version before starting fresh', async () => {
      const save = memorySaveStore()
      const raw = JSON.stringify({ version: 99, life: { name: 'Future' } })
      await save.save(raw)
      const store = mk(save)
      await store.getState().init()
      expect(save.backups).toEqual([raw])
      expect(store.getState().status).toBe('playing')
      expect(store.getState().game!.life.age).toBe(0)
    })
    it('does not back up a merely corrupt save', async () => {
      const save = memorySaveStore()
      await save.save('{nope')
      await mk(save).getState().init()
      expect(save.backups).toEqual([])
    })
    it('loads a Plan 1 save and keeps playing', async () => {
      const save = memorySaveStore()
      const g = newGame(3, content)
      const {
        actionPoints: _a, mana: _m, manaMax: _mm, mastery: _ms, techniques: _t,
        questBoard: _q, deepestFloor: _d, guild: _guild, dive: _dive, people: _people,
        inventory: _inventory, equipped: _equipped, nextItemUid: _uid, ...v1life
      } = g.life
      delete (v1life as Record<string, unknown>).class
      delete (v1life as Record<string, unknown>).standing
      delete (v1life as Record<string, unknown>).magic
      delete (v1life as Record<string, unknown>).evolution
      delete (v1life as Record<string, unknown>).tribeRank
      const { bloodline: _bloodline, ...v1state } = g
      await save.save(JSON.stringify({ ...v1state, version: 1, life: v1life }))
      const store = mk(save)
      await store.getState().init()
      expect(store.getState().game!.life.name).toBe(g.life.name)
      expect(store.getState().game!.life.actionPoints).toBe(3)
      await store.getState().ageUp()
      expect(store.getState().game!.life.age).toBe(1)
    })
  })
})

describe('Plan 3 store behaviour', () => {
  const diving = () => {
    const g = newGame(5, content)
    return {
      ...g,
      life: {
        ...g.life, age: 20, gold: 0,
        guild: { guildId: 'lantern_guild', rank: 'F' as const, reputation: 0 },
        dive: { dungeonId: 'mossgrave_hollow', floor: 2, loot: 10, xp: 30, items: [] },
        deepestFloor: { mossgrave_hollow: 2 },
      },
    }
  }

  it('reloads mid-dive and keeps the year blocked until the dive ends', async () => {
    const save = memorySaveStore()
    await save.save(serialize(diving()))
    const store = mk(save)
    await store.getState().init()
    expect(store.getState().game!.life.dive).toEqual({ dungeonId: 'mossgrave_hollow', floor: 2, loot: 10, xp: 30, items: [] })
    await store.getState().ageUp()
    expect(store.getState().game!.life.age).toBe(20)
    await store.getState().act({ type: 'dive_retreat' })
    expect(store.getState().game!.life.dive).toBeUndefined()
    await store.getState().ageUp()
    expect(store.getState().game!.life.age).toBe(21)
  })

  it('migrates a version 4 mid-dive save, then retreats with its empty found-item list', async () => {
    const save = memorySaveStore()
    const game = diving()
    const { inventory: _inventory, equipped: _equipped, nextItemUid: _uid, dive, ...oldLife } = game.life
    const { items: _items, ...oldDive } = dive!
    await save.save(JSON.stringify({ ...game, version: 4, life: { ...oldLife, dive: oldDive } }))
    const store = mk(save)
    await store.getState().init()
    expect(store.getState().game!.version).toBe(9)
    expect(store.getState().game!.life.dive).toEqual({ dungeonId: 'mossgrave_hollow', floor: 2, loot: 10, xp: 30, items: [] })
    await store.getState().act({ type: 'dive_retreat' })
    expect(store.getState().game!.life).toMatchObject({ gold: 10, inventory: [] })
    expect(store.getState().game!.life.dive).toBeUndefined()
  })

  it('settles a death inside an action into an ending', async () => {
    const g = newGame(5, content)
    let rngState = 1
    while (rngState < 100000) {
      const { rngFromState } = await import('../../src/engine/rng')
      if (rngFromState(rngState).d100() <= 95) break
      rngState++
    }
    const dying = {
      ...g, rngState,
      life: {
        ...g.life, age: 20, health: 1, stats: { ...g.life.stats, str: 0, luk: 0 },
        guild: { guildId: 'lantern_guild', rank: 'S+' as const, reputation: 0 },
        questBoard: [{ templateId: 'granary_rats', rank: 'S+' as const }],
      },
    }
    const save = memorySaveStore()
    await save.save(serialize(dying))
    const store = mk(save)
    await store.getState().init()
    await store.getState().act({ type: 'quest', slot: 0 })
    expect(store.getState().status).toBe('dead')
    expect(store.getState().game!.life.deathCause).toBe('quest')
    expect(store.getState().game!.endingId).toBeDefined()
  })

  it('loads a Plan 2 (version 2) save and plays on', async () => {
    const g = newGame(9, content)
    const { questBoard: _q, deepestFloor: _d, people: _p, ...v2life } = g.life
    const { bloodline: _b, ...v2 } = g
    const save = memorySaveStore()
    await save.save(JSON.stringify({ ...v2, version: 2, life: v2life }))
    const store = mk(save)
    await store.getState().init()
    expect(store.getState().game!.version).toBe(9)
    expect(store.getState().game!.life.age).toBe(0)
    await store.getState().ageUp()
    expect(store.getState().game!.life.age).toBe(1)
  })
})

describe('Plan 4: continuing the line', () => {
  it('offers a dead life’s living child after a reload and continues as them', async () => {
    const { finishLife } = await import('../../src/engine/death')
    const { heirCandidates } = await import('../../src/engine/heir')
    const g = newGame(21, content)
    const kid = { id: `p${g.life.people.length + 1}`, name: 'Tamsel', sex: 'f' as const, raceId: g.life.raceId, role: 'child' as const, bornAt: 30, affinity: 60, alive: true, power: 20, health: 100, inParty: false, traits: [], ambition: null, remembers: [], debt: 0, regard: 60 }
    const deadKid = { ...kid, id: `p${g.life.people.length + 2}`, name: 'Lost', alive: false, diedAt: 35 }
    const over = finishLife({ ...g, life: { ...g.life, age: 50, alive: false, deathCause: 'old_age', people: [...g.life.people, kid, deadKid] } }, content)
    const save = memorySaveStore()
    await save.save(serialize(over))
    const store = mk(save)
    await store.getState().init()
    expect(store.getState().status).toBe('dead')
    expect(heirCandidates(store.getState().game!).map((p) => p.name)).toEqual(['Tamsel'])
    await store.getState().continueAs(deadKid.id)
    expect(store.getState().status).toBe('dead')
    await store.getState().continueAs(kid.id)
    expect(store.getState().status).toBe('playing')
    expect(store.getState().game!.life).toMatchObject({ name: 'Tamsel', age: 20 })
    expect(store.getState().game!.bloodline.generation).toBe(2)
    const again = mk(save)
    await again.getState().init()
    expect(again.getState().game!.life.name).toBe('Tamsel')
  })
})
