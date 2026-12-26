import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { keepers } from '../../src/content/keepers'
import { performAction } from '../../src/engine/actions'
import { finishLife } from '../../src/engine/death'
import { newGame } from '../../src/engine/life'
import { loreOf } from '../../src/engine/lore'
import { GameStateSchema } from '../../src/schemas/state'
import type { GameState, Life } from '../../src/engine/types'

const c = loadContent()
const game = (extra: Partial<Life> = {}, raceId = 'human'): GameState => {
  const g = newGame(4, c, undefined, raceId)
  return { ...g, pending: [], life: { ...g.life, age: 20, gold: 500, actionPoints: 7, kingdom: 'verdane', origin: { ...g.life.origin, kingdom: 'verdane' }, people: [], ...extra } }
}
const known = (g: GameState, section: string) => loreOf(g, c).find((s) => s.id === section)!.entries.filter((e) => e.known).map((e) => e.id)
const entry = (g: GameState, section: string, id: string) => loreOf(g, c).find((s) => s.id === section)!.entries.find((e) => e.id === id)!

describe('lore', () => {
  it('starts with only your home and your people', () => {
    const g = game()
    expect(known(g, 'kingdoms')).toEqual(['verdane'])
    expect(known(g, 'peoples')).toEqual(['human'])
    for (const id of ['guilds', 'dungeons', 'rulers', 'stories', 'keepers', 'events']) expect(known(g, id), id).toEqual([])
  })
  it('has something written for every entry, and says how to find it', () => {
    const everything = game({
      seenEvents: [...c.arcs.flatMap((a) => a.beats.map((b) => b.event)), ...keepers.map((k) => `keeper_${k.itemId}`)],
      flags: Object.fromEntries([...c.bosses.map((b) => `boss_${b.id}`), ...c.kingdoms.map((k) => `been_${k.id}`)].map((f) => [f, true])),
    })
    everything.world = { ...everything.world, flags: Object.fromEntries([
      ...c.races.map((r) => `people_${r.id}`), ...c.guilds.map((g) => `guild_${g.id}`), ...c.worldEvents.map((e) => `event_${e.id}`),
      ...c.dungeons.map((d) => `dungeon_${d.id}`), 'dungeon_rifts',
    ].map((id) => [`lore_${id}`, true])) }
    expect(loreOf(everything, c).flatMap((s) => s.entries).filter((e) => !e.known)).toEqual([])
    for (const section of loreOf(everything, c)) {
      expect(section.hint, section.id).toBeTruthy()
      for (const e of section.entries) {
        expect(e.text.length, e.id).toBeGreaterThan(0)
        for (const line of e.text) {
          expect(line.length, e.id).toBeGreaterThan(20)
          expect(line, e.id).not.toMatch(/[{}]/)
        }
      }
    }
  })
  it('learns a kingdom by going there, and keeps the one you left', () => {
    const { state } = performAction(game(), c, { type: 'travel', kingdom: 'ashmoor' })
    const on = performAction({ ...state, pending: [], life: { ...state.life, gold: 500, actionPoints: 7 } }, c, { type: 'travel', kingdom: 'highvale' }).state
    expect(known(on, 'kingdoms').sort()).toEqual(['ashmoor', 'highvale', 'verdane'])
  })
  it('learns from guilds, dungeons, rulers, scenes, Keepers and news', () => {
    const arc = c.arcs.find((a) => a.id === 'the_rival')!
    const g = game({
      guild: { guildId: 'quiet_hands', rank: 'F', reputation: 0 }, deepestFloor: { mossgrave_hollow: 3, rift_verdane: 1 },
      flags: { boss_mossgrave_hollow_5: true }, seenEvents: [arc.beats[0]!.event, 'keeper_world_sword'],
    })
    const state = { ...g, world: { ...g.world, history: [{ year: 3, title: 'The Moonbloom', text: 'x', icon: 'travel' }] } }
    expect(known(state, 'guilds')).toEqual(['quiet_hands'])
    expect(known(state, 'dungeons')).toEqual(['mossgrave_hollow', 'rifts'])
    expect(known(state, 'rulers')).toEqual(['mossgrave_hollow_5'])
    expect(known(state, 'stories')).toEqual(['the_rival'])
    expect(entry(state, 'stories', 'the_rival').text).toHaveLength(1)
    expect(known(state, 'keepers')).toEqual(['world_sword'])
    expect(known(state, 'events')).toEqual(['moon_bloom'])
  })
  it('keeps names secret until found, except places anyone could name', () => {
    const g = game()
    expect(entry(g, 'kingdoms', 'mistral_coast').name).toBe('The Mistral Coast')
    expect(entry(g, 'dungeons', 'cinderdeep').name).toBe('Cinderdeep')
    for (const [section, id] of [['dungeons', 'endless_stair'], ['rulers', 'cinderdeep_5'], ['stories', 'ashen_king'], ['keepers', 'world_sword'], ['events', 'moon_bloom']])
      expect(entry(g, section!, id!).name, id).toBeUndefined()
    const all = loreOf(g, c).flatMap((s) => s.entries).filter((e) => !e.known)
    expect(all.every((e) => e.text.length === 0)).toBe(true)
  })
  it('is remembered by later lives in the same world', () => {
    const arc = c.arcs.find((a) => a.id === 'the_rival')!
    const ended = finishLife(game({ alive: false, deathCause: 'old_age', flags: { been_ashmoor: true, boss_cinderdeep_5: true }, seenEvents: [arc.beats[0]!.event] }), c)
    expect(GameStateSchema.safeParse(ended).success).toBe(true)
    const next = { ...game({ kingdom: 'thornwick' }, 'elf'), world: ended.world }
    expect(known(next, 'kingdoms').sort()).toEqual(['ashmoor', 'thornwick', 'verdane'])
    expect(known(next, 'peoples').sort()).toEqual(['elf', 'human'])
    expect(known(next, 'rulers')).toEqual(['cinderdeep_5'])
    expect(entry(next, 'stories', 'the_rival').text).toHaveLength(1)
  })
})
