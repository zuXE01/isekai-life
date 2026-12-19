import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { advanceYear } from '../../src/engine/year'
import { newGame } from '../../src/engine/life'
import { resolveChoice } from '../../src/engine/resolve'
import { deserialize, localSaveStore, memorySaveStore, migrations, serialize } from '../../src/platform/save'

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
})
