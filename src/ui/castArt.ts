/** Splash pictures live in public/art/cast/<id>.webp. Creatures and duelists use their own id. */
export const castUrl = (id: string) => `${import.meta.env.BASE_URL}art/cast/${id}.webp`

export const bossArt = (boss: { dungeon: string; floor: number }) => `${boss.dungeon}_${boss.floor}`

const beats = (arc: string, ...which: number[]) => which.map((n) => `arc_${arc}_beat_${n}`)

/** Story characters, and the cards where they are in the room with you. */
export const STORY_CAST: Record<string, string[]> = {
  the_goddess: ['elder_goddess_dream', 'goddess_story_6', 'goddess_bargain', ...beats('mystery_chapter_3', 2), ...beats('mystery_chapter_4', 2), ...beats('mystery_chapter_5', 2, 3)],
  nera: beats('the_night_wash', 1, 2, 4),
  linn: beats('the_night_wash', 3),
  master_iri: ['bench_notes', 'bench_trial', 'river_notes', 'river_trial'],
  blind_copyist: beats('mystery_chapter_2', 2, 3),
  ashen_king: ['adult_demon_expedition', 'ashen_king_1', 'ashen_king_2', 'ashen_king_3'],
  the_unsigner: ['unsigner_2', 'unsigner_3'],
  the_pale_auctioneer: ['auctioneer_1', 'auctioneer_3'],
  the_tenant: ['tenant_1', 'tenant_2', 'tenant_3'],
  wendell_oake: ['hero_first_names', 'hero_first_blank', 'hero_first_record', 'hero_first_none', 'hero_talk', 'finale_held', 'wendell_fishing', 'wendell_door', 'wendell_sandwich'],
  the_ferryman: ['school_tide_teacher', ...beats('bell_ferry', 1, 3, 4)],
  palace_seamstress: beats('secret_royal_blood', 2),
  retired_printer: beats('secret_borrowed_name', 2),
  hidden_musician: beats('secret_quiet_heir', 2, 3),
  craftswoman: beats('secret_sealed_gift', 2, 3),
  midwife_by_the_weir: beats('secret_old_debt', 2, 3),
  the_bellmaker: beats('the_cursed_heirloom', 3, 4),
  the_hungry_ledger: beats('the_growing_debt', 3, 4),
  brass_apprentice: beats('race_dwarf', 2, 3),
  the_glassblower: beats('glass_rain', 3, 4),
  pudding: ['child_slime_pet'],
}
const inStory = new Map(Object.entries(STORY_CAST).flatMap(([id, events]) => events.map((event) => [event, id])))

/** Who a story card is about, if they have a picture. */
export function castForEvent(eventId: string): string | undefined {
  if (eventId.startsWith('visit_lesson_')) return eventId.slice('visit_'.length)
  if (eventId.startsWith('keeper_')) return eventId.replace(/_again$/, '')
  return inStory.get(eventId)
}
