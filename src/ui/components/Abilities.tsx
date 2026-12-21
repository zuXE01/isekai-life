import { ABILITY_TIERS } from '../../schemas/content'
import { tierLabel } from '../../engine/tiers'
import type { Content, Life } from '../../engine/types'

export default function Abilities({ life, content }: { life: Life; content: Content }) {
  const skills = life.skills.flatMap(({ skillId, tier }) => {
    const skill = content.skills.find(s => s.id === skillId)
    return skill ? [{ ...skill, tier, kind: 'Skill' }] : []
  })
  const techniques = content.techniques.filter(t => life.techniques.includes(t.id)).map(t => {
    const school = content.schools.find(s => s.id === t.school)
    return { ...t, kind: `${school?.name ?? t.school} · ${school?.kind === 'martial' ? 'Rank' : 'Circle'} ${t.circle}` }
  })
  const known = [...skills, ...techniques]
  return <details className="abilities">
    <summary>Abilities · {known.length} known</summary>
    <div className="ability-list">
      <p>Rarity runs from Common to Transcendent. Training raises mastery separately.</p>
      {ABILITY_TIERS.map(tier => {
        const entries = known.filter(a => a.tier === tier)
        return <section key={tier}>
          <h3>{tierLabel(tier)} <span>{entries.length || '—'}</span></h3>
          {entries.map(a => <details key={a.id}>
            <summary>{a.name} <span>{a.kind}</span></summary>
            <p>{a.text}</p>
          </details>)}
        </section>
      })}
    </div>
  </details>
}
