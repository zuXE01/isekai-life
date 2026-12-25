import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions, performAction } from '../../src/engine/actions'
import { evolve } from '../../src/engine/evolution'
import { newGame } from '../../src/engine/life'
import type { GameState, Life } from '../../src/engine/types'

const c = loadContent()
const at = (raceId: string, stage: number, extra: Partial<Life> = {}): GameState => {
  const g = newGame(4, c, undefined, raceId)
  return { ...g, pending: [], life: {
    ...g.life, age: 20, health: 100, actionPoints: 10,
    evolution: { stage: stage as Life['evolution']['stage'], form: null, guise: false }, ...extra,
  } }
}
/** Entry to a dungeon, standing in its kingdom so only rank matters. */
const entry = (raceId: string, stage: number, rank: string, extra: Partial<Life> = {}) => {
  const d = c.dungeons.find((x) => x.minRank === rank && !x.id.startsWith('rift_'))!
  return availableActions(at(raceId, stage, { kingdom: d.kingdom, ...extra }), c)
    .find((o) => o.action.type === 'dive' && o.action.dungeon === d.id)!
}
const guild = (rank: string) => ({ guildId: 'lantern_guild', rank, reputation: 0 }) as Life['guild']

describe('monsters in dungeons', () => {
  it('enter without a guild, as deep as their form allows', () => {
    for (const race of ['slime', 'goblin']) {
      const open = [0, 1, 2, 3].map((stage) => ['F', 'E', 'D', 'C', 'B', 'A'].filter((r) => entry(race, stage, r).enabled).join(''))
      expect(open, race).toEqual(['F', 'FED', 'FEDCB', 'FEDCBA'])
    }
  })
  it('are told which form a dungeon needs', () => {
    expect(entry('slime', 0, 'D').reason).toBe('Needs your first evolution')
    expect(entry('goblin', 1, 'B').reason).toBe('Needs your second evolution')
    expect(entry('goblin', 1, 'A').reason).toBe('Needs your third evolution')
    expect(entry('goblin', 1, 'B', { guild: guild('F') }).reason).toBe('Needs rank B or your second evolution')
  })
  it('keep the better of form and guild rank', () => {
    expect(entry('slime', 0, 'C', { guild: guild('B') }).enabled).toBe(true)
    expect(entry('slime', 2, 'B', { guild: guild('F') }).enabled).toBe(true)
  })
  it('can clear floors and keep the loot with no guild', () => {
    const start = at('goblin', 1, { kingdom: 'verdane', stats: { str: 80, mag: 60, cha: 40, luk: 60, kar: 0 } })
    const runs = Array.from({ length: 10 }, (_, i) => performAction({ ...start, rngState: (i + 1) * 7919 }, c, { type: 'dive', dungeon: 'mossgrave_hollow' }))
    const won = runs.find((r) => r.logs.join(' ').includes('cleared'))!
    expect(won.state.life.guild).toBeUndefined()
    expect(won.state.life.deepestFloor.mossgrave_hollow).toBe(1)
    expect(performAction(won.state, c, { type: 'dive_retreat' }).state.life.gold).toBeGreaterThan(start.life.gold)
  })
  it('stay shut out of guilds while feared', () => {
    const joins = availableActions(at('slime', 1), c).filter((o) => o.action.type === 'join_guild')
    expect(joins.length).toBeGreaterThan(0)
    expect(joins.every((o) => !o.enabled && o.reason?.startsWith('People here fear you'))).toBe(true)
  })
  it('leaves everyone else needing a guild', () => {
    expect(entry('human', 0, 'F')).toMatchObject({ enabled: false, reason: 'Join a guild first' })
    expect(entry('wolfkin', 0, 'D', { guild: guild('F') }).reason).toBe('Needs rank D')
  })
})

describe('evolving', () => {
  it('says which dungeons the new form opens', () => {
    expect(evolve(at('slime', 0).life, 'slime_ooze', c).logs.join(' ')).toContain('Dungeons up to rank D are open to you')
    expect(evolve(at('slime', 2, { raceLevels: 45 }).life, 'slime_tide', c).logs.join(' ')).toContain('Every dungeon is open to you')
  })
  it('marks the forms that pass as human', () => {
    const choices = c.events.filter((e) => e.id.startsWith('evolve_')).flatMap((e) => e.choices)
    for (const form of c.evolutions) {
      const choice = choices.find((x) => JSON.stringify(x).includes(`"${form.id}"`))!
      expect(choice.label.includes('People take you for human'), form.id).toBe(Boolean(form.guise))
    }
  })
})
