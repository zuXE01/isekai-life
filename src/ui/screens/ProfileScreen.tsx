import { CallingName } from '../components/Calling'
import { roleNames } from '../../engine/career'
import { face } from '../../engine/appearance'
import { characterLevel } from '../../engine/effects'
import { masteryTitle } from '../../engine/training'
import { ABILITY_TIERS } from '../../schemas/content'
import { describeTrait } from '../../content/vocations'
import { levelCap, traitsOf } from '../../engine/vocation'
import type { Content, GameState, Life } from '../../engine/types'
import Portrait from '../components/Portrait'
import { rich } from '../components/Rich'
import StatLedger from '../components/StatLedger'
import { armsFor } from '../heraldry/arms'
import ShieldView from '../heraldry/ShieldView'
import { Sheet, Ledger } from '../kit'

/** Every skill and technique, strongest first. Colour shows the rarity, so no rarity words. */
function knownAbilities(life: Life, content: Content) {
  const skills = life.skills.flatMap(({ skillId, tier }) => {
    const skill = content.skills.find(s => s.id === skillId)
    return skill ? [{ id: skill.id, name: skill.name, text: skill.text, tier }] : []
  })
  const techniques = content.techniques.filter(t => life.techniques.includes(t.id))
    .map(({ id, name, text, tier }) => ({ id, name, text, tier }))
  return [...skills, ...techniques].sort((a, b) => ABILITY_TIERS.indexOf(b.tier) - ABILITY_TIERS.indexOf(a.tier))
}

export default function ProfileScreen({ game, content, close }: { game: GameState; content: Content; close: () => void }) {
  const { life, bloodline } = game
  const active = roleNames(life, content)
  const path = content.paths.find(p => p.id === life.path?.pathId)
  const schools = content.schools.filter(s => life.magic.knownSchools.includes(s.id))
  const ascension = [
    life.flags.saint && 'Saint',
    life.flags.ascended_hero && 'Hero',
    life.flags.demon_sovereign && 'Demon Sovereign',
  ].filter(Boolean).join(', ')
  const calling = life.flags.higher_calling ? String(life.flags.higher_calling) : undefined
  const abilities = knownAbilities(life, content)
  return <Sheet title={life.name} close={close}>
    <p className="profile-age">Age {life.age} · Level {characterLevel(life)} / 100</p>
    <div className="profile-heads">
      <Portrait race={life.raceId} sex={life.sex} size={96} look={life.appearance ?? face(life.id)} age={life.age}/>
      <ShieldView arms={armsFor(life, bloodline, content)} scale={4}/>
    </div>
    <dl className="profile-facts">
      <dt>Class</dt><dd>{active.combat}</dd>
      <dt>Job</dt><dd>{active.profession}</dd>
      <dt>Mastery</dt><dd>{schools.length ? schools.map(s =>
        <span key={s.id}>{s.name} · {masteryTitle(s, life.mastery[s.id]?.rank ?? 0) ?? 'Novice'}</span>) : 'None'}</dd>
      <dt>Arcane path</dt><dd>{path ? `${path.name} · Step ${life.path?.step}` : 'None'}</dd>
      <dt>Ascension</dt><dd>{ascension}{ascension && calling && ', '}{calling && <CallingName name={calling} content={content}/>}{!ascension && !calling && 'None'}</dd>
    </dl>
    <StatLedger life={life}/>
    <section className="profile-abilities">
      <h3>Abilities</h3>
      {!abilities.length && <p>None yet</p>}
      {abilities.map(a => <details key={a.id} data-ability-tier={a.tier}>
        <summary><b className="tier-name">{a.name}</b></summary>
        <p>{rich(a.text)}</p>
        {life.acquiredAt?.[a.id] !== undefined && <p>Learned at age {life.acquiredAt[a.id]}</p>}
      </details>)}
    </section>
    <details className="profile-more">
      <summary>More</summary>
      {life.class && <p>Social status · {life.class}</p>}
      {life.vocation && <p>Class trait · {describeTrait(traitsOf(life))}</p>}
      <Ledger caption="Classes and jobs" rows={life.jobs.map(j => {
        const job = content.jobs.find(def => def.id === j.jobId)
        const xp = life.focusJob === j.jobId ? life.xp : life.career?.bank[j.jobId] ?? 0
        return [job?.name ?? j.jobId, `${j.level} / ${levelCap(life, j.jobId, content) || 15} · ${xp} XP`]
      })}/>
      <h3>{bloodline.name} · Generation {bloodline.generation}</h3>
      {bloodline.ancestors.map((a, i) => <p key={i}>{a.name} · {a.epitaph ?? 'Age ' + a.age}{a.lastBreakthrough && <><br/>{a.lastBreakthrough}</>}</p>)}
    </details>
  </Sheet>
}
