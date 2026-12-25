import { jobLevelOf, traitsOf } from './vocation'
import { rollCheck } from './checks'
import { clamp } from './effects'
import { adjustGold, hasSkill } from './skills'
import { rngFromState, type Rng } from './rng'
import { price } from './world'
import type { Business, Content, GameState, Life, Property } from './types'

export type OwnedProperty = Life['properties'][number]
export type OwnedBusiness = Life['businesses'][number]

export function propertyOf(owned: OwnedProperty, content: Content): Property | undefined {
  return content.properties.find((property) => property.id === owned.propertyId)
}

export function businessOf(owned: OwnedBusiness, content: Content): Business | undefined {
  return content.businesses.find((business) => business.id === owned.businessId)
}

export function propertyUpgradeCost(property: Property, level: number): number {
  return Math.floor(property.price * 0.5 * (level + 1))
}

/** What a sale puts in this life's purse. Never more than was spent, however golden the touch. */
export function propertySaleGold(life: Life, owned: OwnedProperty, content: Content): number {
  const property = propertyOf(owned, content)
  if (!property) return 0
  const upgrades = Array.from({ length: owned.level }, (_, level) => propertyUpgradeCost(property, level)).reduce((sum, cost) => sum + cost, 0)
  return Math.min(adjustGold(life, propertySaleValue(owned, content)), (owned.paid ?? Infinity) + upgrades)
}

export function businessSaleGold(life: Life, owned: OwnedBusiness, content: Content): number {
  return Math.min(adjustGold(life, businessSaleValue(owned, content)), businessOf(owned, content)?.startCost ?? 0)
}

export function propertySaleValue(owned: OwnedProperty, content: Content): number {
  const property = propertyOf(owned, content)
  if (!property) return 0
  const upgrades = Array.from({ length: owned.level }, (_, level) => propertyUpgradeCost(property, level))
  return Math.floor(0.7 * (property.price + upgrades.reduce((sum, cost) => sum + cost, 0)))
}

export function businessSaleValue(owned: OwnedBusiness, content: Content): number {
  const business = businessOf(owned, content)
  // A well run place sells for more, but its worth is in keeping it.
  return business ? Math.floor(business.startCost * (0.6 + 0.06 * (owned.level - 1))) : 0
}

export function runManage(
  life: Life,
  uid: string,
  content: Content,
  rng: Rng,
): { life: Life; logs: string[] } {
  const owned = life.businesses.find((business) => business.uid === uid)
  const business = owned && businessOf(owned, content)
  if (!owned || !business) throw new Error('manage: unknown business')
  if (owned.level >= 5) throw new Error('manage: business is already at level 5')
  const job = content.jobs.find((entry) => entry.id === business.job)
  const jobLevel = clamp(jobLevelOf(life, business.job), 0, 15)
  const result = rollCheck(life, {
    stat: job?.primary ?? 'cha',
    dc: 30 + 10 * owned.level,
    bonus: Math.floor(jobLevel / 2),
  }, rng, content)
  const businesses = life.businesses.map((entry) =>
    entry.uid === uid ? { ...entry, level: result.success ? Math.min(5, entry.level + 1) : entry.level } : entry,
  )
  const logs = result.success
    ? [`${business.name} grew.`]
    : [`A bad season at ${business.name}.`]
  let next: Life = { ...life, businesses }
  if (!result.success) next.gold = Math.max(0, next.gold - Math.floor(business.startCost * 0.2))
  if (result.fateUsed) next.flags = { ...next.flags, fates_favor_used: true }
  next = updateHoldingFlags(next)
  return { life: next, logs }
}

export function updateHoldingFlags(life: Life): Life {
  const tavern = life.businesses.find((entry) => entry.businessId === 'tavern')
  const topBusinesses = life.businesses.filter((entry) => entry.level >= 5).length
  return {
    ...life,
    flags: {
      ...life.flags,
      ...(life.properties.length >= 4 ? { many_roofs: true } : {}),
      ...(tavern && tavern.level >= 3 ? { tavern_3: true } : {}),
      ...(topBusinesses >= 2 ? { merchant_prince: true } : {}),
    },
  }
}

export function runEconomy(
  life: Life,
  content: Content,
  rng: Rng,
  step: number,
): { life: Life; earned: number; cost: number; logs: string[]; trouble: boolean } {
  let next: Life = {
    ...life,
    properties: life.properties.map((entry) => ({ ...entry })),
    businesses: life.businesses.map((entry) => ({ ...entry })),
    flags: { ...life.flags },
  }
  let earned = 0
  let cost = 0
  let trouble = false
  const hasHoldings = next.properties.length > 0 || next.businesses.length > 0
  const logs: string[] = []

  for (let year = 0; year < step; year++) {
    const home = next.properties.find((entry) => entry.uid === next.home)
    if (home) {
      const property = propertyOf(home, content)
      if (property) next.happiness = clamp(next.happiness + property.happiness + 2 * home.level, 0, 100)
    }

    for (const owned of next.properties.filter((entry) => entry.uid !== next.home)) {
      const property = propertyOf(owned, content)
      if (!property) continue
      const rent = Math.floor(property.rent * (1 + 0.5 * owned.level))
      const adjusted = adjustGold(next, rent)
      next.gold += adjusted
      earned += adjusted
    }

    for (const owned of next.businesses) {
      const business = businessOf(owned, content)
      if (!business) continue
      const jobLevel = clamp(jobLevelOf(next, business.job), 0, 15)
      const income = Math.floor(
        business.baseIncome * owned.level * (1 + jobLevel / 30) * (1 + (traitsOf(next).trade ?? 0) / 100) * rng.int(70, 130) / 100,
      )
      const adjusted = adjustGold(next, income)
      next.gold += adjusted
      earned += adjusted
      next.businesses = next.businesses.map((entry) =>
        entry.uid === owned.uid ? { ...entry, years: entry.years + 1 } : entry,
      )
    }

    const updated: OwnedProperty[] = []
    for (const owned of next.properties) {
      const property = propertyOf(owned, content)
      if (!property) continue
      if (next.gold >= property.upkeep) {
        next.gold -= property.upkeep
        cost += property.upkeep
        updated.push({ ...owned, unpaid: 0 })
      } else {
        updated.push({ ...owned, unpaid: Math.min(2, owned.unpaid + 1) })
        next.happiness = clamp(next.happiness - 5, hasSkill(next, 'infinite_pantry') ? 20 : 0, 100)
        if (owned.unpaid + 1 >= 2) {
          logs.push(`${property.name} was taken for unpaid upkeep.`)
          if (next.home === owned.uid) next.home = undefined
        }
      }
    }
    next.properties = updated.filter((owned) => owned.unpaid < 2)

  }

  if (next.businesses.length > 0) trouble = rng.chance(Math.min(0.5, 0.03 * step))
  next = updateHoldingFlags(next)
  if (hasHoldings) logs.unshift(`Your holdings earned ${earned} gold and cost ${cost}.`)
  return { life: next, earned, cost, logs, trouble }
}

export function holdingSaleTotal(life: Life, content: Content): number {
  return life.properties.reduce((sum, property) => sum + propertySaleGold(life, property, content), 0) +
    life.businesses.reduce((sum, business) => sum + businessSaleGold(life, business, content), 0)
}

export function liquidateHoldings(state: GameState, content: Content): GameState {
  if (state.life.flags.holdings_liquidated) return state
  const amount = holdingSaleTotal(state.life, content)
  let life: Life = {
    ...state.life,
    gold: state.life.gold + amount,
    properties: [],
    businesses: [],
    home: undefined,
    flags: { ...state.life.flags, holdings_liquidated: true },
    log: [...state.life.log, ...(amount > 0 ? [{ age: state.life.age, text: `Your holdings were liquidated for ${amount} gold.` }] : [])],
  }
  life = updateHoldingFlags(life)
  return { ...state, life }
}

export function propertyBuyPrice(life: Life, property: Property, content: Content, world?: GameState['world']): number {
  return price(life, property, content, world)
}

export function adjustEconomyGold(life: Life, amount: number): number {
  return adjustGold(life, amount)
}

export function stateWithRng(state: GameState, rng: Rng): GameState {
  return { ...state, rngState: rng.state() }
}

export function rngForState(state: GameState): Rng {
  return rngFromState(state.rngState)
}
