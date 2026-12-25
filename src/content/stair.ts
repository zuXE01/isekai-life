import type { Dungeon } from '../schemas/content'

export const STAIR = 'endless_stair'
/** The Stair is under every kingdom, so it belongs to none. */
export const BENEATH = 'beneath'
export const VOID_FLOOR = 100

export const stair: Dungeon = {
  id: STAIR, name: 'The Endless Stair', kingdom: BENEATH, minRank: 'F',
  text: 'Down past the cellar, past the foundations, past where the ground stops. Someone has swept it.',
  // Tuned so a party power of 210 climbs from 90 to 100 about half the time.
  floors: 9999, baseDanger: 25, dangerPerFloor: 1.6, goldPerFloor: 1, rewardFloor: 20,
  bosses: {}, loot: ['iron_ore', 'steel_ingot', 'healing_draught', 'mana_tonic'],
}
