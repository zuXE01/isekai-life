import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions, performAction } from '../../src/engine/actions'
import { continueAsHeir } from '../../src/engine/heir'
import { newGame } from '../../src/engine/life'
import { makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = loadContent()

function gameOfRace(raceId: string) {
  for (let seed = 1; seed < 1000; seed++) {
    const game = newGame(seed, content)
    if (game.life.raceId === raceId) return game
  }
  throw new Error(`Could not find a ${raceId} seed`)
}

describe('race-specific starts', () => {
  it('starts a slime without family and uses its race-path rebirth line', () => {
    const game = gameOfRace('slime')
    expect(game.life.people).toEqual([])
    expect(game.life.class).toBeUndefined()
    expect(game.life.kingdom).toBe('thornwick')
    expect(game.life.standing[game.life.kingdom]).toBe(-40)
    const kingdomName = content.kingdoms.find((kingdom) => kingdom.id === game.life.kingdom)!.name
    const line = content.racePaths.find((path) => path.raceId === 'slime')!.rebirthLine
      .replace('{race}', 'Slime')
      .replace('{kingdom}', kingdomName)
      .replace('{class}', 'commoner')
    expect(game.life.log[0].text).toBe(line)
  })

  it('starts goblins with tribe members sharing a surname', () => {
    const game = gameOfRace('goblin')
    expect(game.life.people.length).toBeGreaterThanOrEqual(2)
    expect(game.life.people.length).toBeLessThanOrEqual(4)
    expect(game.life.people.every((person) => person.tribeMember)).toBe(true)
    expect(new Set(game.life.people.map((person) => person.name.split(' ').slice(-1)[0])).size).toBe(1)
    expect(game.life.tribeRank).toBe(1)
  })
})

describe('monster relationships and heirs', () => {
  it('enforces slime bud stage, cooldown, and living-bud cap', () => {
    const base = makeState({
      life: makeLife({ raceId: 'slime', class: undefined, age: 20, evolution: { stage: 0, form: null, guise: false } }),
    })
    expect(availableActions(base, content).find((option) => option.action.type === 'bud')?.reason).toBe('Needs evolution stage 1')
    const ready = {
      ...base,
      life: { ...base.life, evolution: { stage: 1, form: 'slime_ooze', guise: false } },
    }
    const budded = performAction(ready, content, { type: 'bud' })
    expect(budded.state.life.people.filter((person) => person.bud).length).toBe(1)
    expect(budded.state.life.cooldowns.bud).toBe(25)
    expect(budded.logs).toContain('A small piece of you broke away and looked back at you. A bud.')
    expect(availableActions(budded.state, content).find((option) => option.action.type === 'bud')?.reason).toBe('Available at age 25')
    const full = {
      ...ready,
      life: { ...ready.life, people: Array.from({ length: 6 }, (_, index) => makePerson({ id: `bud${index}`, role: 'child', raceId: 'slime', bud: true })) },
    }
    expect(availableActions(full, content).find((option) => option.action.type === 'bud')?.reason).toBe('You already have six living buds')
  })

  it('allows a goblin to marry a tribe lover while feared, but not an outsider', () => {
    const lover = makePerson({ role: 'lover', affinity: 80, tribeMember: true, bornAt: 0 })
    const state = makeState({
      life: makeLife({ raceId: 'goblin', class: undefined, age: 30, standing: -60, gold: 200, people: [lover] }),
    })
    expect(availableActions(state, content).find((option) => option.action.type === 'marry')?.enabled).toBe(true)
    const married = performAction(state, content, { type: 'marry', person: lover.id })
    expect(married.state.life.people[0].role).toBe('spouse')
    expect(married.state.life.gold).toBe(100)
    const outsider = { ...state, life: { ...state.life, people: [{ ...lover, tribeMember: false }] } }
    expect(availableActions(outsider, content).find((option) => option.action.type === 'marry')?.reason).toMatch(/needs standing 40/)
  })

  it('blocks feared monsters from shops and guilds but does not block wild dungeon access', () => {
    const monster = makeLife({ raceId: 'slime', class: undefined, age: 30, standing: -60 })
    const blocked = availableActions(makeState({ life: monster }), content)
    expect(blocked.find((option) => option.action.type === 'join_guild')?.reason).toMatch(/^People here fear you/)
    const shopItem = content.items.find((item) => item.shop && item.minRank === undefined)!
    expect(blocked.find((option) => option.action.type === 'buy' && option.action.item === shopItem.id)?.reason).toMatch(/^People here fear you/)
    const member = makeLife({ ...monster, guild: { guildId: content.guilds[0].id, rank: 'F', reputation: 0 } })
    expect(availableActions(makeState({ life: member }), content).find((option) => option.action.type === 'dive')?.enabled).toBe(true)
  })

  it('requires affinity 80 for a soul bond and sets the bond flag', () => {
    const person = makePerson({ affinity: 79 })
    const state = makeState({ life: makeLife({ raceId: 'slime', class: undefined, people: [person] }) })
    expect(availableActions(state, content).find((option) => option.action.type === 'soul_bond')?.reason).toBe('Needs affinity 80')
    const ready = { ...state, life: { ...state.life, people: [{ ...person, affinity: 80 }] } }
    const result = performAction(ready, content, { type: 'soul_bond', person: person.id })
    expect(result.state.life.flags.soul_bonded).toBe(true)
    expect(result.state.life.people[0].bonded).toBe(true)
  })

  it('creates a stage-zero slime bud heir at half standing with its memory', () => {
    const state = makeState({
      endingId: 'fallback',
      life: makeLife({
        raceId: 'slime',
        class: undefined,
        age: 50,
        standing: -61,
        alive: false,
        people: [makePerson({ id: 'bud1', role: 'child', raceId: 'slime', bud: true, bornAt: 40 })],
      }),
    })
    const heir = continueAsHeir(state, 'bud1', content)
    expect(heir.life.raceId).toBe('slime')
    expect(heir.life.evolution.stage).toBe(0)
    expect(heir.life.standing[heir.life.kingdom]).toBe(-30)
    expect(heir.life.flags.bud_memory).toBe(true)
  })

  it('passes a Kin heir their class and standing', () => {
    const state = makeState({
      endingId: 'fallback',
      life: makeLife({
        age: 50,
        raceId: 'human',
        class: 'noble',
        standing: 67,
        alive: false,
        people: [makePerson({ id: 'child2', role: 'child', raceId: 'human', bornAt: 30 })],
      }),
    })
    const heir = continueAsHeir(state, 'child2', content)
    expect(heir.life.class).toBe('noble')
    expect(heir.life.standing[heir.life.kingdom]).toBe(67)
  })

  it('carries goblin tribe rank to a classless heir with half standing', () => {
    const state = makeState({
      endingId: 'fallback',
      life: makeLife({
        raceId: 'goblin',
        class: undefined,
        age: 50,
        tribeRank: 4,
        standing: -60,
        alive: false,
        people: [makePerson({ id: 'child1', role: 'child', raceId: 'goblin', bornAt: 20 })],
      }),
    })
    const heir = continueAsHeir(state, 'child1', content)
    expect(heir.life.class).toBeUndefined()
    expect(heir.life.tribeRank).toBe(4)
    expect(heir.life.standing[heir.life.kingdom]).toBe(-30)
  })
})
