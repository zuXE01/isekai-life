import type { Path } from '../../engine/types'

export const tarotUrl = (pathId: string) => `${import.meta.env.BASE_URL}art/tarot/${pathId}.webp`

/** A pathway's tarot card. Its art lives at public/art/tarot/<path id>.webp. */
export default function Tarot({ path }: { path: Path }) {
  return <img className="tarot" src={tarotUrl(path.id)} width={580} height={1000} alt={`${path.name} tarot card`} />
}
