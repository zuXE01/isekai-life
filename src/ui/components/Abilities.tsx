import {rich} from './Rich'
import { cooldown, describeGrowth, disciplines, guidance } from '../../engine/adaptation'
import { ABILITY_TIERS } from '../../schemas/content'
import { tierLabel } from '../../engine/tiers'
import type { Content, Life } from '../../engine/types'

export default function Abilities({ life, content, expanded=false }: { life: Life; content: Content; expanded?:boolean }) {
  const skills = life.skills.flatMap(({ skillId, tier }) => {
    const skill = content.skills.find(s => s.id === skillId)
    return skill ? [{ ...skill, tier, kind: 'Skill' }] : []
  })
  const techniques = content.techniques.filter(t => life.techniques.includes(t.id)).map(t => {
    const school = content.schools.find(s => s.id === t.school)
    return { ...t, kind: `${school?.name ?? t.school} · ${school?.kind === 'martial' ? 'Rank' : 'Circle'} ${t.circle}` }
  })
  const known = [...skills, ...techniques]
  return <details className="abilities" open={expanded}>
    <summary>Abilities · {known.length} known</summary>
    <div className="ability-list">
      <details>
        <summary>Automatic evolution</summary>
        <p>Breakthroughs happen when you age up, at 4 and 10 practices. Your most frequent activity determines the effect. The second stage replaces the first.</p>
        <p>After rank 1, the first school you study or practice becomes your specialty for life in each discipline. Using a technique in a story also counts as field practice.</p>
        <p>One breakthrough every {cooldown} years. Bonuses stop at +4 per fight and +2 per stat check.</p>
        {life.growth?.lastAge !== undefined && life.age < life.growth.lastAge + cooldown &&
          <p>Next breakthrough possible at age {life.growth.lastAge + cooldown}.</p>}
        {life.breakthroughs?.map((entry,i) => <p key={i}>Age {entry.age} · {entry.text}</p>)}
        {disciplines.map(kind => {
          const info = describeGrowth(life, content, kind)
          return <div key={kind}>
            <h3>{{ skill: 'Signature skill', magic: 'Magic', martial: 'Martial arts', sword: 'Sword style' }[kind]}
              <span>{info?.progress ?? '0/4'}</span></h3>
            {info && <><p>{info.title} · {info.effect}</p><p>{info.evidence}</p></>}
            <p>{guidance[kind]}</p>
          </div>
        })}
      </details>
      <p>Rarity runs from Common to Transcendent. Training raises mastery separately.</p>
      {(expanded?[...ABILITY_TIERS].reverse():ABILITY_TIERS).map(tier => {
        const entries = known.filter(a => a.tier === tier)
        if(expanded && !entries.length)return null
        return <section key={tier} data-ability-tier={tier}>
          <h3>{tierLabel(tier)} <span>{entries.length || '—'}</span></h3>
          {entries.map(a => <details key={a.id}>
            <summary><b className="tier-name">{a.name}</b> <span>{a.kind}</span></summary>
            <p>{rich(a.text)}</p>
            {life.acquiredAt?.[a.id]!==undefined && <p>Learned at age {life.acquiredAt[a.id]}</p>}
            {a.id===life.cheatSkill && <p>Chosen at rebirth</p>}
            {'evolvesTo' in a && a.evolvesTo && <p>Can evolve into {content.skills.find(s=>s.id===a.evolvesTo)?.name} · See Powers → Secrets</p>}
          </details>)}
        </section>
      })}
    </div>
  </details>
}
