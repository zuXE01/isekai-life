import { keepers } from '../content/keepers'
import { guildLore, kingdomLore, peopleLore, riftLore, sceneLore, stairLore } from '../content/lore'
import { STAIR } from '../content/stair'
import type { Content, GameState } from './types'

export interface LoreEntry {
  id: string
  /** Missing while even the name is a secret. */
  name?: string
  known: boolean
  /** Empty until known. */
  text: string[]
  /** Where it belongs, such as a ruler's dungeon and floor. */
  note?: string
}
export interface LoreSection { id: string; title: string; hint: string; entries: LoreEntry[] }

const PREFIX = 'lore_'
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Everything this life has found out, plus what earlier lives left written down in this world. */
function discoveries({ life, world }: GameState, content: Content): Set<string> {
  const found = new Set(Object.keys(world.flags).filter((flag) => flag.startsWith(PREFIX) && world.flags[flag]).map((flag) => flag.slice(PREFIX.length)))
  const add = (kind: string, id: string) => found.add(`${kind}_${id}`)
  add('kingdom', life.kingdom)
  add('kingdom', life.origin.kingdom)
  for (const { id } of content.kingdoms) {
    if (life.flags[`been_${id}`] || life.seenEvents.includes(`world_arrive_${id}`)) add('kingdom', id)
  }
  add('people', life.raceId)
  for (const person of life.people) add('people', person.raceId)
  if (life.guild) add('guild', life.guild.guildId)
  for (const [id, floor] of Object.entries(life.deepestFloor)) if (floor > 0) add('dungeon', id.startsWith('rift_') ? 'rifts' : id)
  if (world.flags.stair_known) add('dungeon', STAIR)
  for (const { id } of content.bosses) if (life.flags[`boss_${id}`]) add('ruler', id)
  const scenes = new Set(content.arcs.flatMap((arc) => arc.beats.map((beat) => beat.event)))
  for (const id of life.seenEvents) if (scenes.has(id)) add('scene', id)
  for (const { itemId } of keepers) {
    if (life.seenEvents.some((id) => id === `keeper_${itemId}` || id === `keeper_${itemId}_again`)) add('keeper', itemId)
  }
  for (const event of content.worldEvents) {
    if (world.events.some(({ id }) => id === event.id) || world.history?.some(({ title }) => title === event.name)) add('event', event.id)
  }
  return found
}

/** Write a finished life's discoveries into the world, so later lives still know them. */
export function rememberLore(state: GameState, content: Content): GameState['world'] {
  const notes = Object.fromEntries([...discoveries(state, content)].map((id) => [PREFIX + id, true]))
  return { ...state.world, flags: { ...state.world.flags, ...notes } }
}

export function loreOf(state: GameState, content: Content): LoreSection[] {
  const found = discoveries(state, content)
  const entry = (kind: string, id: string, name: string, text: (string | undefined)[], secret = false, note?: string): LoreEntry => {
    const known = found.has(`${kind}_${id}`)
    return {
      id, known, text: known ? text.filter((line): line is string => Boolean(line)) : [],
      ...(known || !secret ? { name: upper(name) } : {}), ...(known && note ? { note } : {}),
    }
  }
  const stair = content.dungeons.find(({ id }) => id === STAIR)
  const dungeonName = (id: string) => content.dungeons.find((dungeon) => dungeon.id === id)?.name ?? id
  return [
    { id: 'kingdoms', title: 'Kingdoms', hint: 'Travel there to learn more.',
      entries: content.kingdoms.map((k) => entry('kingdom', k.id, k.name, [k.text, kingdomLore[k.id]])) },
    { id: 'peoples', title: 'Peoples', hint: 'Be born as one, or get to know one.',
      entries: content.races.map((r) => entry('people', r.id, r.name, [
        peopleLore[r.id], r.lifespan ? `They live for about ${r.lifespan} years.` : 'They do not grow old.',
      ])) },
    { id: 'guilds', title: 'Guilds', hint: 'Join one to hear what it tells its members.',
      entries: content.guilds.map((g) => entry('guild', g.id, g.name, [g.text, guildLore[g.id]])) },
    { id: 'dungeons', title: 'Dungeons', hint: 'Clear a floor to learn what is down there.',
      entries: [
        ...content.dungeons.filter(({ id }) => id !== STAIR && !id.startsWith('rift_')).map((d) => entry('dungeon', d.id, d.name, [d.text])),
        entry('dungeon', 'rifts', 'The Rifts', [riftLore], true),
        ...(stair ? [entry('dungeon', STAIR, stair.name, [stair.text, stairLore], true)] : []),
      ] },
    { id: 'rulers', title: 'Dungeon rulers', hint: 'Defeat the ones who rule each dungeon.',
      entries: content.bosses.map((b) => entry('ruler', b.id, b.name, [b.text], true, `${dungeonName(b.dungeon)} · Floor ${b.floor}`)) },
    { id: 'stories', title: 'Stories', hint: 'Live through them. Some only find certain people.',
      entries: content.arcs.map((arc) => {
        const seen = arc.beats.filter((beat) => found.has(`scene_${beat.event}`))
        return {
          id: arc.id, known: seen.length > 0,
          text: seen.map(({ event }) => sceneLore[event] ?? content.eventsById.get(event)?.text ?? '').filter(Boolean),
          ...(seen.length ? { name: arc.title, note: `${seen.length} of ${arc.beats.length} scenes` } : {}),
        }
      }) },
    { id: 'keepers', title: 'Keepers', hint: 'People who stopped ageing. They find you.',
      entries: keepers.map((k) => entry('keeper', k.itemId, k.name, [k.hour], true, content.items.find(({ id }) => id === k.itemId)?.name)) },
    { id: 'events', title: 'Great events', hint: 'Wait for the world to change.',
      entries: content.worldEvents.map((e) => entry('event', e.id, e.name, [e.startNews, e.endNews], true)) },
  ]
}
