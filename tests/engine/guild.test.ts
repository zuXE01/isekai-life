import { describe, expect, it } from 'vitest'
import {
  canRequestPromotion, promotionDc, questNumbers, rankIndex, rankLabel, rollQuestBoard, RANKS, REP_TO_PROMOTE,
} from '../../src/engine/guild'
import { createRng, rngFromState } from '../../src/engine/rng'
import { makeContent, makeLife } from '../helpers/fixtures'

const content = makeContent()

describe('guild ranks', () => {
  it('orders ranks F to S+', () => {
    expect(RANKS).toEqual(['F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+'])
    expect(rankIndex('F')).toBe(0)
    expect(rankIndex('S+')).toBe(7)
    expect(REP_TO_PROMOTE).toEqual([100, 250, 500, 900, 1500, 2500, 4000])
  })
  it('labels S+ as Legend', () => {
    expect(rankLabel('S+')).toBe('S+ Legend')
    expect(rankLabel('C')).toBe('C')
  })
  it('scales the promotion dc with rank', () => {
    expect(promotionDc('C')).toBe(36)
    expect(promotionDc('S')).toBe(57)
    expect(promotionDc('F')).toBe(15)
  })
  it('allows a promotion request at the reputation threshold, never at S+', () => {
    expect(canRequestPromotion({ guildId: 'a', rank: 'F', reputation: 99 })).toBe(false)
    expect(canRequestPromotion({ guildId: 'a', rank: 'F', reputation: 100 })).toBe(true)
    expect(canRequestPromotion({ guildId: 'a', rank: 'S+', reputation: 999999 })).toBe(false)
  })
})

describe('quest numbers', () => {
  it('pays and risks by quest rank', () => {
    expect(questNumbers('D', 'D')).toEqual({ dc: 30, gold: 180, rep: 30, xp: 40, risk: 20 })
  })
  it('is harder above your rank', () => {
    expect(questNumbers('C', 'D').dc).toBe(50)
  })
})

describe('quest board', () => {
  it('is empty without a guild', () => {
    expect(rollQuestBoard(makeLife(), content, createRng(1))).toEqual([])
  })
  it('offers two quests at rank and one above, with no repeats', () => {
    const life = makeLife({ guild: { guildId: 'adventurers', rank: 'D', reputation: 0 } })
    const board = rollQuestBoard(life, content, createRng(3))
    expect(board.map((q) => q.rank)).toEqual(['D', 'D', 'C'])
    expect(new Set(board.map((q) => q.templateId)).size).toBe(3)
  })
  it('never offers a rank above S+', () => {
    const life = makeLife({ guild: { guildId: 'adventurers', rank: 'S+', reputation: 0 } })
    expect(rollQuestBoard(life, content, createRng(5)).map((q) => q.rank)).toEqual(['S+', 'S+', 'S+'])
  })
  it('only uses templates of the life’s guild', () => {
    const c = makeContent({
      quests: [
        { id: 'a', title: 'A', text: '', stat: 'str', guilds: ['adventurers'] },
        { id: 'b', title: 'B', text: '', stat: 'str', guilds: ['tower'] },
      ],
    })
    const life = makeLife({ guild: { guildId: 'adventurers', rank: 'F', reputation: 0 } })
    expect(rollQuestBoard(life, c, createRng(2)).every((q) => q.templateId === 'a')).toBe(true)
  })
  it('is deterministic for the same rng state', () => {
    const life = makeLife({ guild: { guildId: 'adventurers', rank: 'E', reputation: 0 } })
    expect(rollQuestBoard(life, content, rngFromState(77))).toEqual(rollQuestBoard(life, content, rngFromState(77)))
  })
})
