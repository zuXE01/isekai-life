import type { Item } from '../schemas/content'

const ranks = ['F','E','D','C','B','A','S','SS','SSS','SSS+','World'] as const
const titles = [
  'Willow Rook Rust Linen Acorn',
  'Badger Bramble Pewter Cedar Finch',
  'Foxfire Juniper Heron Quartz Tundra',
  'Fireopal Typhoon Mistwood Falcon Coral',
  'Bloodstone Glacier Thundercloud Firefly Basilisk',
  'Royal Sunstone Nightfall Leviathan Sunken',
  'Archon Starfall Angelic Hellfire Everwinter',
  'Comet Riftborn Nebula Moonveil Oracle',
  'Doomtide Zenith Dawnstar Seraphim Dreamwoven',
  'Eternity Genesis Heavenbound Starforge Infinity',
]
const forms = {
  armor: ['Cuirass','Hauberk','Mantle','Vest','Plate'],
  accessory: ['Ring','Amulet','Brooch','Diadem','Earring'],
}
const world = {
  armor: [
    'Carapace of the First Sun','Vestments of Midnight','Wings of the North Wind',
    'Heart of the Volcano','Citadel of Glass','Shell of the Deep','The Ivory Sentinel',
    'Shroud of the Red Moon','Garden of Arms','The Last Bastion',
  ],
  accessory: [
    'Loop of Time','Tear of the Ocean','Eye of the Eclipse','Crown of Roots','Star of Winter',
    'Ouroboros Seal','Key to Tomorrow','Butterfly of Dawn','Seven Peaks','The Falling Sun',
  ],
}
const stats = ['str','mag','luk','cha'] as const

export const regalia: Item[] = (['armor','accessory'] as const).flatMap(slot =>
  ranks.flatMap((gearRank, tier) => {
    const relic = gearRank === 'World'
    const names = relic ? world[slot] : titles[tier].split(' ').flatMap(title =>
      forms[slot].map(form => title + ' ' + form))
    return names.map((name, i): Item => {
      // Twelve ordered stat pairs with two allocations, then one specialist.
      const primary = i % 4
      const secondary = (primary + 1 + Math.floor(i % 12 / 4)) % 4
      const armor = slot === 'armor'
      const base = armor ? 4 + Math.floor(tier / 3) : 4 + tier
      const amount = relic ? (armor ? 8 : 16) : i === 24 ? base + 2 : base - Math.floor(i / 12)
      return {
        id: slot + '_' + name.toLowerCase().replaceAll(' ', '_'), name, slot, gearRank,
        text: relic ? 'World-class ' + slot + '.' : forms[slot][i % 5],
        shop: !relic, minRank: tier < 7 ? gearRank as Item['minRank'] : 'S+',
        price: relic ? 7500 + 250 * i : [30,75,155,335,685,1305,1900,2650,3450,4400][tier] + i * (tier + 1),
        ...(armor && { guard: relic ? 12 : tier + 1 }),
        bonus: { stat: stats[primary], amount },
        ...(i !== 24 && { secondary: { stat: stats[secondary], amount: relic ? 6 : 1 + Math.floor(i / 12) } }),
      }
    })
  }),
)

