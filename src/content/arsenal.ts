import type { Item, Rank } from '../schemas/content'

// Each row alternates two grades. Heavier variants trade scaling for base power.
const tiers = [
  ['F', 'iron', 'Reed Ash Briar Copper Flint'],
  ['E', 'steel', 'Wolf Pine Frost Raven Thorn'],
  ['D', 'silversteel', 'Mist Kestrel Tide Ember Hollow'],
  ['C', 'starmetal', 'Moon Dawn Storm Cinder Dusk'],
  ['B', 'dragonbone', 'Drake Wyrm Basilisk Wyvern Hydra'],
  ['A', 'aetherite', 'Oracle Seraph Tempest Phoenix Eclipse'],
  ['S', 'aetherite', 'Astral Sunfire Void Celestial Abyssal'],
  ['SS', 'aetherite', 'Titan Sovereign Empyrean Eternal Infinite'],
  ['SSS', 'aetherite', 'Genesis Oblivion Paradox Aeon Primordial'],
  ['SSS+', 'aetherite', 'Godfall Heavenrend Doomstar Fatebound Worldheart'],
] as const

const forms = [
  ['sword', 'Sabre', 'str'], ['bow', 'Longbow', 'luk'],
  ['staff', 'Crook', 'mag'], ['hammer', 'Maul', 'str'],
  ['dagger', 'Dirk', 'luk'], ['grimoire', 'Codex', 'mag'],
  ['spear', 'Pike', 'str'], ['crossbow', 'Arbalest', 'luk'],
  ['wand', 'Sceptre', 'mag'], ['axe', 'Cleaver', 'str'],
  ['whip', 'Lash', 'luk'], ['scythe', 'Reaper', 'mag'],
  ['gauntlets', 'Knuckles', 'str'], ['sword', 'Rapier', 'luk'],
  ['staff', 'Spire', 'mag'], ['greatsword', 'Claymore', 'str'],
  ['bow', 'Recurve', 'luk'], ['dagger', 'Ritual Knife', 'mag'],
  ['axe', 'Halberd', 'str'], ['wand', 'Divining Rod', 'luk'],
] as const

const relics = [
  ['The Last Sunrise', 'sword', 'str'],
  ['Needle of Fate', 'dagger', 'luk'],
  ['The Unwritten Hour', 'grimoire', 'mag'],
  ['Mountain Eater', 'hammer', 'str'],
  ['Horizon String', 'bow', 'luk'],
  ['Axis of the Heavens', 'staff', 'mag'],
  ['Anchor of Creation', 'spear', 'str'],
  ['Fortune’s Debt', 'scythe', 'luk'],
  ['The First Word', 'wand', 'mag'],
  ['Thronebreaker', 'greatsword', 'str'],
] as const

export const arsenal: Item[] = tiers.flatMap(([weaponRank, material, titles], tier) =>
  forms.map(([weaponType, form, stat], i): Item => {
    const name = titles.split(' ')[Math.floor(i / 4)] + ' ' + form
    const grade = tier < 6 ? (i % 2 ? 'fine' : 'common') : (i % 2 ? 'heroic' : 'rare')
    const power = [4, 8, 12, 18, 26, 36, 43, 50, 57, 64][tier] + (i % 2) * (tier < 6 ? 3 : 5)
    const scaling = 6 + Math.floor(i / 2) + (i % 2 ? 0 : 3)
    return {
      id: name.toLowerCase().replaceAll(' ', '_'), name, slot: 'weapon', weaponType,
      text: `A ${material} ${form.toLowerCase()}.`, shop: true,
      minRank: tier < 7 ? weaponRank as Rank : 'S+', weaponRank,
      material, grade, stat, power, scaling, price: power ** 2 + scaling * (tier + 1),
    }
  }),
)

relics.forEach(([name, weaponType, stat], i) => {
  arsenal.push({
    id: 'world_' + weaponType, name, slot: 'weapon', weaponType,
    text: `One of the ten world-class weapons.`, shop: false, minRank: 'S+',
    weaponRank: 'World', material: 'aetherite', grade: 'heroic',
    stat, power: 78, scaling: 18 + i, price: 7500 + 250 * i,
  })
})
