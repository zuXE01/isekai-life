import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { keepers } from '../../src/content/keepers'
import { STAIR } from '../../src/content/stair'
import { availableActions, performAction } from '../../src/engine/actions'
import { finishLife } from '../../src/engine/death'
import { finaleState } from '../../src/engine/finale'
import { rollOrigin } from '../../src/engine/origin'
import { fillNames } from '../../src/engine/people'
import { resolveChoice } from '../../src/engine/resolve'
import type { GameState } from '../../src/engine/types'
import { advanceYear } from '../../src/engine/year'
import { deserialize, serialize } from '../../src/platform/save'

const content = loadContent()

/** Play the whole story in one save, across several lives. */
function play(reload: boolean) {
  const cards: string[] = []
  const keep = (state: GameState) => reload ? deserialize(serialize(state))! : state
  // A born climber, so the story and not the dice decides how each life goes.
  const grow = (state: GameState): GameState => ({ ...state, pending: [], chains: [], life: {
    ...state.life, age: 30, health: 100, actionPoints: 10, raceLevels: 95, vocation: undefined, skills: [], cheatSkill: 'infinite_pantry',
    raceId: 'human', stats: { str: 100, mag: 100, cha: 100, luk: 100, kar: 0 }, flags: { ...state.life.flags, goddess_fight: true, keeper_met: true },
  } })
  const nextLife = (state: GameState) => grow(rollOrigin(state.seed + 1, content, state.meta, keep(state)).game)
  const answer = (state: GameState, label?: string) => {
    const event = content.eventsById.get(state.pending[0]!)!
    cards.push(event.id)
    const index = label ? event.choices.findIndex((c) => fillNames(c.label, state.life, content).startsWith(label)) : event.choices.length - 1
    return resolveChoice(state, content, index).state
  }
  /** Climb a set number of landings, topping up health so only the story ends the life. */
  const climb = (state: GameState, to: number) => {
    let s = performAction(state, content, { type: 'dive', dungeon: STAIR }).state
    while (s.life.dive && s.life.dive.floor < to) {
      s = performAction({ ...s, life: { ...s.life, health: 100, raceLevels: 900, flags: { ...s.life.flags, goddess_fight: true } } }, content, { type: 'dive_deeper' }).state
    }
    const out = s.life.dive ? performAction(s, content, { type: 'dive_retreat' }).state : s
    return { ...out, pending: [], life: { ...out.life, raceLevels: 95, health: 100 } }
  }
  const year = (state: GameState) => {
    const next = advanceYear({ ...state, pending: [] }, content)
    return { ...next, pending: [], life: { ...next.life, alive: true, deathCause: undefined, health: 100, age: 30, actionPoints: 10 } }
  }
  const visit = (state: GameState) => performAction({ ...state, life: { ...state.life, flags: { ...state.life.flags, void_year: false } } }, content, { type: 'visit_void' }).state
  const die = (state: GameState) => finishLife({ ...state, life: { ...state.life, alive: false, deathCause: state.life.deathCause ?? 'old_age' } }, content)

  // Life one hears of the Stair. It takes three lives to reach the bottom.
  let game = grow(rollOrigin(42, content, { endingsUnlocked: [], recentEvents: [], totalLives: 0 }).game)
  game = { ...game, world: { ...game.world, year: 1, flags: { ...game.world.flags, mystery_chapter_5_first: true, mystery_clue: true, keeper_world_bow_gone: true } } }
  game = year(game)
  expect(availableActions(game, content).map((o) => o.label)).toContain('Go down the Endless Stair (from floor 1)')
  for (const landing of [30, 60, 100]) {
    game = climb(game, landing)
    expect(game.world.flags[`stair_landing_${landing}`]).toBe(true)
    if (landing < 100) game = nextLife(die(game))
  }
  expect(game.world.flags.void_open).toBe(true)

  // The same life walks the Void to the end and takes Wendell's place.
  while (cards.at(-1) !== 'hero_talk') game = year(answer(visit(game)))
  const holder = game.life.name
  game = answer(visit(game), 'Take their place')
  expect(game.life.alive).toBe(false)
  game = die(game)
  expect(game.endingId).toBe('held_the_door')

  // The next one finds them there, frees three hours and opens the door.
  game = visit(nextLife(game))
  expect(fillNames(content.eventsById.get(game.pending[0]!)!.text, game.life, content)).toContain(holder)
  game = answer(game, 'Not today')
  for (const { itemId } of keepers.filter((k) => !game.world.flags[`keeper_${k.itemId}_gone`]).slice(0, 2)) {
    const card = content.eventsById.get(`keeper_${itemId}`)!
    const fight = card.choices.findIndex((c) => c.fight)
    const bare = { ...game, pending: [card.id], life: { ...game.life, inventory: [], raceLevels: 900 } }
    game = { ...resolveChoice(bare, content, fight).state, pending: [] }
    game = { ...game, life: { ...game.life, raceLevels: 95 } }
  }
  while (!cards.slice(cards.lastIndexOf('finale_held_by_you') + 1).includes('tenant_3')) game = year(answer(visit(game)))
  game = answer(visit(game), `Free ${holder}`)
  expect(finaleState(game.world)).toBe('free')
  game = die(game)
  expect(game.endingId).toBe('wednesday')

  // Everyone after that gets mornings.
  game = answer(visit(nextLife(game)))
  return { cards, flags: game.world.flags, endings: game.meta.endingsUnlocked, name: game.life.name }
}

it('can be played from first rumour to Wednesday, across six lives', () => {
  const { cards, endings } = play(false)
  expect(cards).toContain('hero_first_names')
  expect(cards.at(-1)).toBe('void_morning')
  expect(endings).toEqual(expect.arrayContaining(['held_the_door', 'wednesday']))
})

it('plays the same when saved and loaded between lives', () => {
  expect(play(true)).toEqual(play(false))
})
