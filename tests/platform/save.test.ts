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
      expect(deserialize(JSON.stringify(old))).toEqual(s)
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
  it('localSaveStore never throws when storage throws', async () => {
    const boom = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: boom, setItem: boom, removeItem: boom })
    await expect(localSaveStore.load()).resolves.toBeNull()
    await expect(localSaveStore.save('x')).resolves.toBeUndefined()
    await expect(localSaveStore.clear()).resolves.toBeUndefined()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('migrates a Plan 1 (version 1) save with an open event card', () => {
    const { s } = stateWithPending()
    const { actionPoints: _a, mana: _m, manaMax: _mm, mastery: _ms, techniques: _t, ...v1life } = s.life
    const v1 = { ...s, version: 1, life: v1life }
    const re = deserialize(JSON.stringify(v1))!
    expect(re).not.toBeNull()
    expect(re.version).toBe(4)
    expect(re.pending[0]).toBe(s.pending[0])
    expect(re.life.actionPoints).toBe(3)
    expect(re.life.mastery).toEqual({})
    expect(re.life.techniques).toEqual([])
    expect(re.life.manaMax).toBe(5 + Math.floor(s.life.stats.mag / 10))
    expect(re.life.mana).toBe(re.life.manaMax)
  })

  it('migrates a Plan 2 (version 2) save with an open event card', () => {
    const { s } = stateWithPending()
    const { questBoard: _q, deepestFloor: _d, guild: _g, dive: _v, ...v2life } = s.life
    const v2 = { ...s, version: 2, life: v2life }
    const re = deserialize(JSON.stringify(v2))!
    expect(re).not.toBeNull()
    expect(re.version).toBe(4)
    expect(re.pending[0]).toBe(s.pending[0])
    expect(re.life.questBoard).toEqual([])
    expect(re.life.deepestFloor).toEqual({})
    expect(re.life.guild).toBeUndefined()
    expect(re.life.dive).toBeUndefined()
  })

  it('migrates a Plan 3 (version 3) save to no people and an empty bloodline', () => {
    const { s } = stateWithPending()
    const { people: _p, ...v3life } = s.life
    const { bloodline: _b, ...rest } = s
    const v3 = { ...rest, version: 3, life: v3life }
    const re = deserialize(JSON.stringify(v3))!
    expect(re).not.toBeNull()
    expect(re.version).toBe(4)
    expect(re.pending[0]).toBe(s.pending[0])
    expect(re.life.people).toEqual([])
    expect(re.bloodline).toEqual({ name: '', generation: 1, inheritedBonus: {}, ancestors: [] })
  })

  it('reads the version of a raw save', () => {
    expect(saveVersion('{"version":7}')).toBe(7)
    expect(saveVersion('{nope')).toBeNull()
    expect(saveVersion(null)).toBeNull()
    expect(saveVersion('{"version":"x"}')).toBeNull()
  })
  it('local backup never throws', async () => {
    const boom = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: boom, setItem: boom, removeItem: boom })
    await expect(localSaveStore.backup('x')).resolves.toBeUndefined()
    vi.unstubAllGlobals()
  })
})
