import { traitsOf } from './vocation'
import { clamp } from './effects'
import type { Content, Item, Life, StatKey } from './types'
import type { Rng } from './rng'

export const MATERIALS = ['iron', 'steel', 'silversteel', 'starmetal', 'dragonbone', 'aetherite'] as const
export const MATERIAL_POWER = [4, 8, 12, 18, 26, 36] as const
export const GRADES = ['common', 'fine', 'rare', 'heroic'] as const
export const GRADE_BONUS = [0, 3, 7, 12] as const
export const INVENTORY_MAX = 20

export interface OwnedItem {
  uid: string
  itemId: string
  years: number
  soulName?: string
  arcane?: { pathId: string; step: number }
}

export function itemOf(owned: OwnedItem, content: Content): Item | undefined {
  return content.items.find((item) => item.id === owned.itemId)
}

/** Vials are named by what is in them; everything else by its item. */
export function itemName(owned: OwnedItem, content: Content): string {
  const name = itemOf(owned, content)?.name ?? owned.itemId
  const path = owned.arcane && content.paths.find((entry) => entry.id === owned.arcane!.pathId)
  if (!path) return name
  return owned.itemId === 'essence' ? `${path.name} Essence` : `${path.name} Elixir · Step ${owned.arcane!.step}`
}

export function equippedItem(life: Life, slot: 'weapon' | 'armor' | 'accessory', content: Content): Item | undefined {
  const uid = life.equipped[slot]
  if (!uid) return undefined
  const owned = life.inventory.find((item) => item.uid === uid)
  const item = owned && itemOf(owned, content)
  return item?.slot === slot ? item : undefined
}

export function weaponPower(life: Life, content: Content): number {
  const item = equippedItem(life, 'weapon', content)
  if (!item || item.power === undefined || item.stat === undefined) return 0
  const owned = life.inventory.find((x) => x.uid === life.equipped.weapon)!
  return item.power + Math.floor(effectiveStat(life, item.stat, content) * (item.scaling ?? 10) / 100) + soulGrowth(owned)
}

export function effectiveStat(life: Life, stat: StatKey, content: Content): number {
  const base = life.stats[stat]
  if (stat === 'kar') return base
  let value = base
  for (const slot of ['armor', 'accessory'] as const) {
    const item = equippedItem(life, slot, content)
    if (item?.bonus?.stat === stat) value += item.bonus.amount
    if (item?.secondary?.stat === stat) value += item.secondary.amount
  }
  return clamp(value, 0, 100)
}

export function armorGuard(life: Life, content: Content): number {
  return equippedItem(life, 'armor', content)?.guard ?? 0
}

export function reduceLoss(loss: number, life: Life, content: Content): number {
  const reduced = loss > 0 && (life.cheatSkill === 'iron_body' || life.skills.some((skill) => skill.skillId === 'iron_body'))
    ? Math.ceil(loss * 0.75)
    : loss
  return reduced > 0 ? Math.max(1, reduced - armorGuard(life, content) - (traitsOf(life).guard ?? 0)) : 0
}

export function addItem(life: Life, itemId: string, content?: Content): { life: Life; added: boolean } {
  if (life.inventory.length >= INVENTORY_MAX) return { life, added: false }
  const uid = `i${life.nextItemUid}`
  const inventory = [...life.inventory, { uid, itemId, years: 0 }]
  let flags = life.flags
  if (content) {
    const heroic = inventory.filter((owned) => itemOf(owned, content)?.grade === 'heroic').length
    if (heroic >= 3 && !flags.heroic_hoard) flags = { ...flags, heroic_hoard: true }
  }
  return {
    life: { ...life, inventory, nextItemUid: life.nextItemUid + 1, flags },
    added: true,
  }
}

export function soulGrowth(owned: OwnedItem): number {
  return owned.soulName ? Math.min(15, Math.floor((owned.years - 10) / 2)) : 0
}

export function ageGear(life: Life, content: Content, step: number, rng: Rng): { life: Life; logs: string[] } {
  const uid = life.equipped.weapon
  if (!uid) return { life, logs: [] }
  const current = life.inventory.find((item) => item.uid === uid)
  if (!current || itemOf(current, content)?.slot !== 'weapon') return { life, logs: [] }
  const years = current.years + step
  const updated: OwnedItem = { ...current, years }
  const inventory = life.inventory.map((item) => item.uid === uid ? updated : item)
  const flags = { ...life.flags }
  const logs: string[] = []
  if (years >= 10 && !updated.soulName && content.names.soulNames.length > 0) {
    const used = new Set(life.inventory.map((item) => item.soulName).filter((name): name is string => !!name))
    const available = content.names.soulNames.filter((name) => !used.has(name))
    const names = available.length > 0 ? available : content.names.soulNames
    updated.soulName = names[rng.int(0, names.length - 1)]
    inventory[inventory.findIndex((item) => item.uid === uid)] = updated
    flags.soul_forged = true
    logs.push(`Your ${itemOf(current, content)!.name} awakened. You call it ${updated.soulName}.`)
  }
  if (years >= 30 && updated.soulName) flags.soul_forged_30 = true
  return { life: { ...life, inventory, flags }, logs }
}

