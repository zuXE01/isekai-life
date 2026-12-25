import type { GameState, Life } from './types'

type World = GameState['world']
export type FinaleState = 'held' | 'held_by_you' | 'loose' | 'free'

/** Where the story stands. Shared by every life in the save. */
export function finaleState({ flags }: World): FinaleState {
  return flags.tomorrow_came ? 'free' : flags.tenant_loose ? 'loose' : flags.door_held ? 'held_by_you' : 'held'
}

const FIRST_WORDS = { mystery_chapter_5_first: 'names', mystery_chapter_5_second: 'blank', mystery_chapter_5_record: 'record' } as const

function firstMeeting({ flags, deeds }: World): string {
  const known = (Object.keys(FIRST_WORDS) as (keyof typeof FIRST_WORDS)[]).filter((id) => flags[id])
  // Different lives can end the mystery differently, so the latest one counts.
  const when = (id: string) => deeds.findLastIndex((deed) => deed.id === id)
  const latest = known.sort((a, b) => when(b) - when(a))[0]
  return `hero_first_${latest ? FIRST_WORDS[latest] : 'none'}`
}

/** What waits at the end of the road while the story is still open. */
export function finaleCard({ life, world }: GameState): string {
  const stands = finaleState(world)
  if (stands === 'loose' || stands === 'held_by_you') return `finale_${stands}`
  if (!world.flags.hero_met) return firstMeeting(world)
  return life.seenEvents.includes('hero_talk') ? 'finale_held' : 'hero_talk'
}

/** Whoever took over at the door last. */
export function doorHolder({ deeds }: World): string {
  return deeds.findLast((deed) => deed.id === 'door_held')?.by ?? 'someone you used to be'
}

/** What the cards at the bottom need to know about the world, kept on the life that is reading them. */
export function doorFlags(world: World): Life['flags'] {
  return { door_holder: doorHolder(world), tenant_key: !!world.flags.tenant_bargained, sat_with_mayor: !!world.flags.ashen_king_mercy }
}

/** While the Tenant is out, every fifth year is short of a day. */
export function missingDay(state: GameState, step: number): GameState {
  const { life, world } = state
  if (finaleState(world) !== 'loose' || Math.floor(world.year / 5) === Math.floor((world.year - step) / 5)) return state
  const text = 'Thursday did not happen. Nobody could say where it went.'
  return { ...state, life: { ...life, actionPoints: Math.max(Math.min(1, life.actionPoints), life.actionPoints - 2), log: [...life.log, { age: life.age, text }] } }
}
