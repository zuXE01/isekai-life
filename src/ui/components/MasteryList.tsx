import { masteryTitle } from '../../engine/training'
import SchoolLandscape from './SchoolLandscape'
import type { Content, Life } from '../../engine/types'

export default function MasteryList({ life, content, onTrial }: { life: Life; content: Content; onTrial?: () => void }) {
  if (!life.magic.awakened) return null
  const rows = content.schools
    .map((s) => ({ s, m: life.mastery[s.id] ?? {rank:0,progress:0} }))
    .filter((x) => life.magic.knownSchools.includes(x.s.id) && (!onTrial || life.enrollment===x.s.id))
  if (!rows.length) return onTrial && life.magic.knownSchools.some(id=>(life.mastery[id]?.rank??0)<(content.schools.find(s=>s.id===id)?.maxRank??0))?<div className="schools-summary"><button className="big-button" onClick={onTrial}>Choose a school</button></div>:null
  const ready = rows.filter(({s,m}) => m.rank < s.maxRank && m.progress === 100)
  const list = (
    <ul className="mastery">
      {rows.map(({ s, m }) => (
        <li key={s.id}><SchoolLandscape school={s.id} />{`${s.name} — ${masteryTitle(s, m.rank) ?? 'Novice'} (${m.progress}/100)`}{m.rank===s.maxRank?' · Graduate':life.enrollment===s.id?' · Enrolled':' · Discovered'}{m.rank < s.maxRank && m.progress === 100 && ' · Trial ready'}</li>
      ))}
      {life.techniques.length > 0 && <li className="mastery-techniques">Techniques known: {life.techniques.length}</li>}
    </ul>
  )
  if (!onTrial) return list
  return <div className="schools-summary">
    {ready.length > 0 && <button onClick={onTrial}>Review trials ({ready.length})</button>}
    {rows.length > 1 ? <details><summary>{rows.length} schools · Self-study</summary>{list}</details> : list}
  </div>
}
