import { masteryTitle } from '../../engine/training'
import SchoolLandscape from './SchoolLandscape'
import type { Content, Life } from '../../engine/types'

export default function MasteryList({ life, content }: { life: Life; content: Content }) {
  if (!life.magic.awakened) return null
  const rows = content.schools
    .map((s) => ({ s, m: life.mastery[s.id] }))
    .filter((x) => life.magic.knownSchools.includes(x.s.id) && x.m && x.m.rank >= 1)
  if (rows.length === 0 && life.techniques.length === 0) return null
  return (
    <ul className="mastery">
      {rows.map(({ s, m }) => (
        <li key={s.id}><SchoolLandscape school={s.id} />{`${s.name} — ${masteryTitle(s, m!.rank)} (${m!.progress}/100)`}</li>
      ))}
      {life.techniques.length > 0 && <li className="mastery-techniques">Techniques known: {life.techniques.length}</li>}
    </ul>
  )
}
