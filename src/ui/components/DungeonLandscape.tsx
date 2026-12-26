import { PAINTED_DUNGEONS } from '../dungeonArt'

/** A dungeon's own painting, or nothing while it has none. */
export default function DungeonLandscape({ id }: { id: string }) {
  if (!PAINTED_DUNGEONS.has(id)) return null
  return <img className="section-landscape dungeon-landscape" src={`${import.meta.env.BASE_URL}art/world/dungeons/${id}.webp`}
    alt="" width={1080} height={360} loading="lazy" />
}
