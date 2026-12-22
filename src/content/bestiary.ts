import type { Dungeon,Life } from '../engine/types'

function region(kingdom: string, common: string, mythical: string, giants: string) {
  const species = (names: string, rare: boolean) => names.split('|').map((name, index) => ({
    kingdom, name, mythical: rare, id: name.toLowerCase().replaceAll(' ', '_'),
    // Each family has a different mix of resilience and bounty.
    danger: rare ? 12 + index * 3 : index % 5,
    bounty: rare ? 75 + index * 15 : (index % 5) * 2,
  }))
  return {
    kingdom,
    common: species(common, false),
    mythical: species(mythical, true),
    giants: giants.split('|').map((name, i) => ({
      kingdom, name, id: name.toLowerCase().replaceAll(' ', '_'), power: [110, 165, 220][i],
    })),
  }
}

export const regions = [
  region('verdane',
    'Moss Rat|Fern Viper|Thistle Boar|Lantern Toad|Briar Wolf|Bark Mimic|Hollow Stag|Root Crab|Dew Wisp|Sap Beetle|Petal Mantis|Wood Imp|Pollen Drake|Rotcap|Fiddlehead Asp|Oak Golem|Reed Cat|Honey Badger|Vine Strangler|Mulch Worm|Green Hag|Foxglove Spider|Acorn Gremlin|Spore Bat|Lichen Bear',
    'Ivory Unicorn|Elder Dryad|Orchard Kirin|Moonlit Peryton|Vernal Basilisk',
    'Garran the Walking Hill|Old Mother Yew|The Thousand Antlers'),
  region('ashmoor',
    'Coal Rat|Ash Viper|Smelt Hound|Cinder Moth|Lava Toad|Clinker Crab|Brass Gremlin|Smoke Wraith|Scoria Bat|Ember Lynx|Flint Beetle|Sulfur Slug|Ironjaw|Basalt Troll|Fire Salamander|Kiln Mimic|Soot Imp|Pyre Widow|Obsidian Roc|Slag Worm|Ruby Golem|Charred Knight|Magma Ray|Furnace Drake|Flare Wisp',
    'Solar Phoenix|Volcanic Ifrit|Molten Hydra|Obsidian Behemoth|Crown of Sparks',
    'The Red Avalanche|Khor the Bellows|Mount Varr Alive'),
  region('highvale',
    'Snow Hare|Crag Wolf|Ice Mite|White Harpy|Rime Bat|Frost Lynx|Slate Ram|Peak Ogre|Alpine Wisp|Chasm Spider|Wind Hawk|Granite Gargoyle|Horned Yeti|Hail Drake|Mist Cat|Quartz Golem|Thunder Elk|Cloud Jelly|Cliff Wyvern|Tundra Warg|Glass Finch|Storm Crow|Glacier Worm|Shale Mimic|Sky Serpent',
    'Aurora Griffin|Frost Giant|Heavenly Qilin|Thunderbird|Winter Sphinx',
    'Tarn the Peak Breaker|The North Wind Incarnate|Orra of Nine Summits'),
  region('sunreach',
    'Dune Fox|Sand Flea|Sun Cobra|Ochre Scorpion|Dust Devil|Salt Beetle|Mirage Hound|Copper Asp|Sirocco Bat|Bone Vulture|Clay Guardian|Glass Scarab|Desert Ghoul|Cactus Imp|Sand Shark|Oasis Leech|Gold Jackal|Tomb Wight|Lapis Mantis|Sandstone Ogre|Dry Well Mimic|Sunscale Drake|Dune Worm|Brass Lion|Buried Archer',
    'Golden Simurgh|Sand Djinn|Daybreak Chimera|Celestial Scarab|Lion of Noon',
    'The Thirsting City|Azhal the Sun Eater'),
  region('thornwick',
    'Bog Rat|Mire Leech|Marsh Adder|Peat Golem|Fen Witch|Toadstool Imp|Swamp Ghast|Cattail Cat|Mudskipper|Dusk Wisp|Reed Stalker|Gloom Bat|Pitch Slime|Black Heron|Grave Hound|Thorn Lizard|Silt Crab|Mourning Crow|Blood Moth|Tangle Horror|Mire Eel|Pale Revenant|Sedge Spider|Wicker Knight|Drowned Troll',
    'Black Shuck|Marsh Kelpie|Twilight Banshee|Dream Eater|Nine Tailed Fox',
    'The Hollow Procession|Old King Underwater'),
  region('mistral_coast',
    'Salt Rat|Tide Crab|Foam Slime|Anchor Mimic|Reef Serpent|Pearl Oyster|Ink Squid|Brine Hag|Sailfin Drake|Surf Hound|Barnacle Golem|Gull Harpy|Shipwreck Ghost|Coral Viper|Kelp Witch|Lantern Fish|Storm Ray|Hull Borer|Abyssal Eel|Sea Goblin|Pool Siren|Fathom Shark|Quill Urchin|Shell Knight|Wave Wisp',
    'Abyssal Kraken|Pearl Naga|Sea Dragon|Ghost Whale|Crowned Hippocampus',
    'The Fleet Beneath|Vael the Last Tide'),
]

export type Region = ReturnType<typeof region>

export function encounter(areas: Region[], dungeon: Dungeon, floor: number, age: number,life?:Life) {
  const origin=life?.flags.migration_to===dungeon.kingdom && floor%2===1 ? life.flags.migration : dungeon.kingdom
  const area = areas.find(r => r.kingdom === origin)
  if (!area || dungeon.bosses[floor]) return
  // Stable for previews and save reloads. Rotate the local population each year.
  const offset = Array.from(dungeon.id).reduce((n, c) => n + c.charCodeAt(0), 0)
  const turn = offset + floor * 7 + age
  return turn % 13 === 0 ? area.mythical[turn % area.mythical.length] : area.common[turn % area.common.length]
}
