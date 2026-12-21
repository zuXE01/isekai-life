import { describe, expect, it } from 'vitest'
import { newGame } from '../../src/engine/life'
import { GameStateSchema } from '../../src/schemas/state'
import { makeContent } from '../helpers/fixtures'

const content = makeContent({
  skills: [
    { id: 'c1', name: 'C1', tier: 'unique', text: 't', cheat: true, rarity: 'common' },
    { id: 'c2', name: 'C2', tier: 'unique', text: 't', cheat: true, rarity: 'legendary' },
    { id: 'n1', name: 'N1', tier: 'common', text: 't', cheat: false },
  ],
})

describe('newGame', () => {
  it('starts a v4 life with no guild, board, records or dive', () => {
    const g = newGame(7, content)
    expect(g.version).toBe(9)
    expect(g.life.people.length).toBeGreaterThanOrEqual(0)
    expect(g.bloodline.generation).toBe(1)
    expect(g.life.questBoard).toEqual([])
    expect(g.life.deepestFloor).toEqual({})
    expect(g.life.guild).toBeUndefined()
    expect(g.life.dive).toBeUndefined()
  })

  it('is deterministic for a seed', () => {
    expect(newGame(42, content)).toEqual(newGame(42, content))
  })
  it('produces a schema-valid state with bounded stats', () => {
    for (let s = 0; s < 50; s++) {
      const g = newGame(s, content)
      expect(GameStateSchema.safeParse(g).success).toBe(true)
      expect(g.life.stats.kar).toBe(0)
      expect(content.skills.find((k) => k.id === g.life.cheatSkill)?.cheat).toBe(true)
    }
  })
  it('raceLevels equals its race raceLevels', () => {
    for (let s = 0; s < 50; s++) {
      const g = newGame(s, content)
      expect(g.life.raceLevels).toBe(content.races.find((r) => r.id === g.life.raceId)!.raceLevels)
    }
  })
  it('sets the earth death flag and a reborn log line', () => {
    const g = newGame(7, content)
    expect(g.life.flags.ed1).toBe(true)
    expect(g.life.log[0].text).toContain(content.kingdoms.find((kingdom) => kingdom.id === g.life.kingdom)!.name)
    expect(g.life.id).toBe('life-7-0')
  })
})
