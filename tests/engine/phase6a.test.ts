import { describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions, performAction } from '../../src/engine/actions'
import { continueAsHeir } from '../../src/engine/heir'
import { finishLife } from '../../src/engine/death'
import { runEconomy, runManage } from '../../src/engine/holdings'
import { createRng } from '../../src/engine/rng'
import { price } from '../../src/engine/world'
import { advanceYear } from '../../src/engine/year'
import { deserialize } from '../../src/platform/save'
import { choiceBlockReason } from '../../src/engine/conditions'
import { makeContent, makeLife, makePerson, makeState } from '../helpers/fixtures'

const content = loadContent()

function option(state: ReturnType<typeof makeState>, action: Parameters<typeof performAction>[2]) {
  return availableActions(state, content).find((entry) => JSON.stringify(entry.action) === JSON.stringify(action))
}

describe('Phase 6A kingdoms and holdings', () => {
  it('migrates a v7 save to kingdom ids and version 8, preserving birth text and an active dive', () => {
    const state = makeState({
      version: 7 as never,
      life: makeLife({
        kingdom: undefined as never,
        standing: 22 as never,
        origin: { earthDeath: 'ed1', kingdom: 'No Longer Here' },
        log: [{ age: 0, text: 'Born in No Longer Here.' }],
        dive: { dungeonId: 'old_dungeon', floor: 4, loot: 20, xp: 30, items: [] },
      }),
    })
    const migrated = deserialize(JSON.stringify(state))
    expect(migrated?.version).toBe(9)
    expect(migrated?.life.kingdom).toBe('verdane')
    expect(migrated?.life.origin.kingdom).toBe('verdane')
    expect(migrated?.life.log[0].text).toBe('Born in No Longer Here.')
    expect(migrated?.life.standing.verdane).toBe(22)
    expect(migrated?.life.dive?.floor).toBe(4)
  })

  it('blocks travel and foreign dungeons, and charges the published travel cost', () => {
    const state = makeState({
      life: makeLife({
        age: 20,
        kingdom: 'verdane',
        gold: 100,
        standing: { verdane: 40, ashmoor: 40, highvale: 40, sunreach: 40, thornwick: 40, mistral_coast: 40 },
        guild: { guildId: 'adventurers', rank: 'C', reputation: 0 },
      }),
    })
    expect(option(state, { type: 'travel', kingdom: 'ashmoor' })?.enabled).toBe(true)
    const moved = performAction(state, content, { type: 'travel', kingdom: 'ashmoor' }).state
    expect(moved.life.kingdom).toBe('ashmoor')
    expect(moved.life.actionPoints).toBe(2)
    expect(moved.life.gold).toBe(100 - content.kingdoms.find((kingdom) => kingdom.id === 'ashmoor')!.travelCost)
    expect(moved.life.log.at(-1)?.text).toBe('You travelled to Ashmoor.')
    expect(option({ ...state, life: { ...state.life, kingdom: 'verdane', actionPoints: 0 } }, { type: 'travel', kingdom: 'ashmoor' })?.reason).toBe('No action points left')
    expect(option({ ...state, pending: ['an_event'] }, { type: 'travel', kingdom: 'ashmoor' })?.reason).toBe('Finish the event first')
    expect(option(state, { type: 'dive', dungeon: 'drowned_archive' })?.reason).toBe('In the Mistral Coast: travel there first')
  })

  it('buys a first home, upgrades it, and sells it for the value of paid construction', () => {
    const property = content.properties[0]
    let state = makeState({
      life: makeLife({
        age: 30,
        kingdom: property.kingdom,
        gold: 5000,
        standing: { [property.kingdom]: 40 },
      }),
    })
    const buy = availableActions(state, content).find((entry) => entry.action.type === 'buy_property' && entry.action.property === property.id)!
    state = performAction(state, content, buy.action).state
    expect(state.life.home).toBe('h1')
    expect(state.life.properties).toHaveLength(1)
    const upgrade = availableActions(state, content).find((entry) => entry.action.type === 'upgrade' && entry.action.uid === 'h1')!
    expect(upgrade.label).toContain(property.upgrades[0])
    state = performAction(state, content, upgrade.action).state
    expect(state.life.properties[0].level).toBe(1)
    const gold = state.life.gold
    state = performAction(state, content, { type: 'sell_property', uid: 'h1' }).state
    expect(state.life.gold).toBeGreaterThan(gold)
    expect(state.life.home).toBeUndefined()
    expect(state.life.properties).toHaveLength(0)
  })

  it('uses kingdom price modifiers, per-kingdom standing tiers and the hunted event gate', () => {
    const life = makeLife({
      kingdom: 'mistral_coast',
      standing: { verdane: 40, mistral_coast: -60 },
    })
    expect(price(life, { price: 20 }, content)).toBe(24)
    expect(content.eventsById.get('world_hunted_road')?.requires).toMatchObject({ standingAtMost: -2 })
    const changed = advanceYear(makeState({ life }), content)
    expect(changed.life.happiness).toBe(48)
    expect(life.standing.verdane).toBe(40)
  })

  it('offers arrival choices based on the standing tier in that kingdom', () => {
    const choices = content.eventsById.get('world_arrive_verdane')!.choices
    const accepted = makeLife({ kingdom: 'verdane', standing: { verdane: 40 } })
    const tolerated = makeLife({ kingdom: 'verdane', standing: { verdane: 20 } })
    const feared = makeLife({ kingdom: 'verdane', standing: { verdane: -30 } })

    expect(choices.map((choice) => choiceBlockReason(accepted, choice, content))).toEqual([null, 'Your standing is too high', 'Your standing is too high', null])
    expect(choices.map((choice) => choiceBlockReason(tolerated, choice, content))).toEqual(['Your standing is too low', null, 'Your standing is too high', null])
    expect(choices.map((choice) => choiceBlockReason(feared, choice, content))).toEqual(['Your standing is too low', 'Your standing is too low', null, null])
  })

  it('opens and manages a business, applying job-level bonuses and enforcing level limits', () => {
    const business = content.businesses[0]
    let state = makeState({
      life: makeLife({
        age: 30,
        gold: 5000,
        standing: { verdane: 40 },
        jobs: [{ jobId: business.job, level: 2 }],
      }),
    })
    state = performAction(state, content, { type: 'start_business', business: business.id }).state
    expect(state.life.businesses[0].level).toBe(1)
    expect(state.life.log.at(-1)?.text).toBe(`You opened ${business.name}.`)
    const owned = state.life.businesses[0]
    const testLife = {
      ...state.life,
      jobs: [{ jobId: business.job, level: 10 }],
      stats: { str: 0, mag: 0, cha: 0, luk: 0, kar: 0 },
    }
    const fixedSuccess = { d100: () => 85 } as unknown as ReturnType<typeof createRng>
    const managed = runManage(testLife, owned.uid, content, fixedSuccess)
    expect(managed.life.businesses[0].level).toBe(2)
    expect(managed.logs).toContain(`${business.name} grew.`)
    const failed = runManage({ ...testLife, gold: 100, jobs: [{ jobId: business.job, level: 0 }] }, owned.uid, content,
      { d100: () => 1 } as unknown as ReturnType<typeof createRng>)
    expect(failed.life.businesses[0].level).toBe(1)
    expect(failed.life.gold).toBe(100 - Math.floor(business.startCost * 0.2))
    expect(failed.logs).toContain(`A bad season at ${business.name}.`)
    const capped = makeState({ life: { ...testLife, businesses: [{ ...owned, level: 5 }] } })
    expect(availableActions(capped, content).find((entry) => entry.action.type === 'manage')?.reason).toBe('Already at level 5')
  })

  it('applies each missed upkeep, takes property on year two and preserves the pantry happiness floor', () => {
    const economyContent = {
      ...content,
      properties: content.properties.slice(0, 3).map((property) => ({ ...property, upkeep: 10, rent: 0 })),
    }
    const properties = economyContent.properties.map((property, i) => ({
      uid: `h${i + 1}`,
      propertyId: property.id,
      level: 0,
      unpaid: 0,
    }))
    const life = makeLife({
      gold: 0,
      happiness: 25,
      home: 'h1',
      properties,
      nextHoldingUid: 4,
      skills: [{ skillId: 'infinite_pantry', tier: 'unique' }],
    })
    const first = runEconomy(life, economyContent, createRng(1), 1)
    expect(first.life.gold).toBe(0)
    expect(first.life.properties.map((property) => property.unpaid)).toEqual([1, 1, 1])
    expect(first.life.happiness).toBe(20)
    const second = runEconomy(first.life, economyContent, createRng(2), 1)
    expect(second.life.properties).toEqual([])
    expect(second.life.home).toBeUndefined()
    expect(second.logs.filter((log) => log.includes('was taken for unpaid upkeep'))).toHaveLength(3)
  })

  it('routes yearly earnings through Golden Touch and runs ten integer economy years on a long-lived tap', () => {
    const business = content.businesses[0]
    const owned = { uid: 'b1', businessId: business.id, level: 1, years: 0 }
    const incomeLife = makeLife({ gold: 0, cheatSkill: 'golden_touch', businesses: [owned] })
    const fixedEconomy = { int: () => 100, chance: () => false } as unknown as ReturnType<typeof createRng>
    const economy = runEconomy(incomeLife, content, fixedEconomy, 1)
    expect(economy.earned).toBe(Math.floor(business.baseIncome * 1.25))
    expect(economy.life.businesses[0].years).toBe(1)
    expect(economy.logs.filter((log) => log.startsWith('Your holdings earned'))).toHaveLength(1)

    const longLivedContent = {
      ...content,
      races: content.races.map((race) => race.id === 'human' ? { ...race, lifespan: 0 } : race),
    }
    const state = makeState({
      life: makeLife({
        age: 20,
        businesses: [owned],
      }),
    })
    const after = advanceYear(state, longLivedContent)
    expect(after.life.age).toBe(30)
    expect(after.life.businesses[0].years).toBe(10)
    expect(after.life.log.filter((entry) => entry.text.startsWith('Your holdings earned'))).toHaveLength(1)
    expect(Number.isInteger(after.life.gold)).toBe(true)
  })

  it('liquidates holdings once at death and heirs receive only gold', () => {
    const state = makeState({
      life: makeLife({
        alive: false,
        deathCause: 'old_age',
        age: 50,
        gold: 100,
        people: [makePerson({ id: 'child', role: 'child', bornAt: 30 })],
        properties: [{ uid: 'h1', propertyId: content.properties[0].id, level: 1, unpaid: 0 }],
        businesses: [{ uid: 'b1', businessId: content.businesses[0].id, level: 3, years: 10 }],
        nextHoldingUid: 2,
      }),
    })
    const finished = finishLife(state, content)
    expect(finished.life.gold).toBeGreaterThan(100)
    expect(finished.life.properties).toHaveLength(0)
    expect(finished.life.businesses).toHaveLength(0)
    expect(finished.life.log.some((entry) => entry.text.includes('liquidat'))).toBe(true)
    expect(finishLife(finished, content).life.gold).toBe(finished.life.gold)
    const heir = continueAsHeir(finished, 'child', content)
    expect(heir.life.gold).toBe(Math.floor(finished.life.gold / 2))
    expect(heir.life.properties).toEqual([])
    expect(heir.life.businesses).toEqual([])
  })

  it('provides six kingdoms to minimal content fixtures', () => {
    expect(makeContent().kingdoms).toHaveLength(6)
  })
})
