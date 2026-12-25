import { BENEATH } from '../content/stair'
import { sellHour } from './keepers'
import {historyStep,record} from './history'
import { effectiveStanding, standingTier, standingTierValue } from './society'
import type { Content, GameState, Kingdom, Life } from './types'
import type { Rng } from './rng'

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const
export type Season = typeof SEASONS[number]

export function seasonOf(year: number): Season {
  return SEASONS[((year % 4) + 4) % 4]!
}

export function kingdomOf(life: Life, content: Content): Kingdom | undefined {
  return content.kingdoms.find((kingdom) => kingdom.id === life.kingdom)
}

export function standingOf(life: Life): number {
  return effectiveStanding(life)
}

export function standingValue(life: Life): -2 | 0 | 1 {
  return standingTierValue(life)
}

export function kingdomPriceMod(life: Life, content: Content, state?: GameState['world']): number {
  const base = kingdomOf(life, content)?.priceMod ?? 1
  const active = state?.events ?? []
  const flags=state?.flags
  return (flags?.['city_'+life.kingdom]?0.9:1)*(flags?.['annexed_'+life.kingdom]?1.1:1)*active.reduce((mod, event) => {
    const definition = content.worldEvents.find((entry) => entry.id === event.id)
    if (!definition?.priceMod) return mod
    const affected = definition.kingdoms === 'all' || event.kingdom === life.kingdom || event.kingdoms?.includes(life.kingdom)
    return affected ? mod * definition.priceMod : mod
  }, base)
}

export function price(life: Life, item: { price: number }, content: Content, world?: GameState['world']): number {
  return Math.round(item.price * kingdomPriceMod(life, content, world))
}

export function worldDangerMod(life: Life, world: GameState['world'], content: Content, kingdom = life.kingdom): number {
  if (kingdom === BENEATH) return 1
  const f=world.flags
  return (f['war_'+kingdom]?1.2:1)*(f['guild_'+kingdom]?0.85:1)*(f['lord_'+kingdom]?1.25:1)*world.events.reduce((mod, event) => {
    const definition = content.worldEvents.find((entry) => entry.id === event.id)
    if (!definition?.dangerMod) return mod
    const affected = definition.kingdoms === 'all' || event.kingdom === kingdom || event.kingdoms?.includes(kingdom)
    return affected ? mod * definition.dangerMod : mod
  }, 1)
}

function appendNews(news: GameState['news'], year: number, text: string) {
  return [...news, { year, text }].slice(-12)
}

const SALE_EVERY = 20
const WARNED_FOR = 40
/** A long life would otherwise watch every Keeper go. */
const SHELF_SPACE = 3

/** The Pale Auctioneer sells on a schedule, unless the Keepers were warned. */
function saleDue({ flags, year, deeds }: GameState['world']): boolean {
  return !!flags.auctioneer_known && !flags.auctioneer_done && !flags.tomorrow_came && year % SALE_EVERY === 0 &&
    Object.keys(flags).filter((id) => /^keeper_.*_sold$/.test(id) && flags[id]).length < SHELF_SPACE &&
    !deeds.some((deed) => deed.id === 'auctioneer_warned' && year - deed.year <= WARNED_FOR)
}

/** Advance world history for each resolved year in a tap. */
export function advanceWorld(state: GameState, content: Content, rng: Rng, years: number, maxNews = 2): GameState {
  let world = state.world
  let news = state.news
  let emitted = 0
  for (let offset = 0; offset < years; offset++) {
    const year = world.year + 1
    const events = world.events.filter((event) => {
      if (event.end > year) return true
      const definition = content.worldEvents.find((item) => item.id === event.id)
      if (definition && emitted < maxNews) {
        news = appendNews(news, year, definition.endNews)
        emitted++
      }
      return false
    })
    world = historyStep({ ...world, year, events },state,content)
    if (saleDue(world)) ({ world, news } = sellHour({ ...state, world, news }, rng))
    if (events.length >= 2) continue
    for (const definition of content.worldEvents) {
      if (world.events.length >= 2) break
      if (world.events.some((event) => event.id === definition.id) || !rng.chance(definition.chance)) continue
      const kingdoms = definition.kingdoms === 'all'
        ? undefined
        : definition.kingdoms === 'two'
          ? [...new Set([content.kingdoms[rng.int(0, content.kingdoms.length - 1)]?.id, content.kingdoms[rng.int(0, content.kingdoms.length - 1)]?.id].filter((id): id is string => Boolean(id)))]
          : undefined
      const kingdom = definition.kingdoms === 'one'
        ? content.kingdoms[rng.int(0, content.kingdoms.length - 1)]?.id
        : undefined
      const span = rng.int(definition.duration[0], definition.duration[1])
      world = {
        ...world,
        events: [...world.events, { id: definition.id, ...(kingdom ? { kingdom } : {}), ...(kingdoms ? { kingdoms } : {}), start: year, end: year + span - 1 }],
      }
      const names=content.kingdoms.filter(k=>kingdom===k.id||kingdoms?.includes(k.id)).map(k=>k.name).join(' and ')
      world=record(world,definition.name,(names?names+' · ':'')+definition.startNews,'travel')
      if (emitted < maxNews) {
        news = appendNews(news, year, definition.startNews)
        emitted++
      }
    }
  }
  const region=content.regions.findIndex(a=>world.flags['migration_'+a.kingdom])
  const prev=region>=0?content.regions[(region+content.regions.length-1)%content.regions.length]?.kingdom:undefined
  if(prev || state.life.flags.migration){
    return {...state,world,news,life:{...state.life,flags:{...state.life.flags,migration:prev??false,migration_to:content.regions[region]?.kingdom??false}}}
  }
  return { ...state, world, news }
}

export function tierCode(life: Life): -2 | 0 | 1 {
  const tier = standingTier(standingOf(life))
  return tier === 'feared' ? -2 : tier === 'accepted' ? 1 : 0
}
