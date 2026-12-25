import {useState} from 'react'
import { roles } from '../../engine/career'
import {rich} from './Rich'
import { AP_COST } from '../../engine/actions'
import { adjustManaCost } from '../../engine/skills'
import { ANNUAL_MASTERY, studyGain } from '../../engine/training'
import { describeGrowth } from '../../engine/adaptation'
import type { Action, ActionOption } from '../../engine/actions'
import ActionSheet, { type ActionGroup } from './ActionSheet'
import { describeTrait, tree } from '../../content/vocations'
import { levelCap, xpNeed } from '../../engine/vocation'
import SchoolLandscape from './SchoolLandscape'
import type { Content, Life } from '../../engine/types'

const GROUPS: ActionGroup[] = [
  { title: 'Magic', types: ['train_mana','theory','awaken'] },
  { title: 'Weapons', types:['weapon_drill'] },
  { title: 'Ascension', types:['ascend','transcend'] },
  { title: 'Stats', types: ['train_stat'] },
  { title: 'Trials', types: ['trial'] },
  { title: 'Field practice', types: ['drill'] },
  { title: 'Classes', types: ['choose_class','train_class'] },
  { title: 'Evolution', types: ['evolve_class'] },
  { title: 'Jobs', types: ['level_job'] },
  { title: 'Learn or switch', types: ['learn_job','focus_job'] },
  { title: 'Path', types: ['research','source_material','brew', 'embody'] },
  { title: 'Rest', types: ['rest'] },
  { title: 'Faith', types: ['pray', 'defy', 'bargain'] },
  { title: 'Leaving', types: ['depart'] },
]

interface Props {
  content: Content
  life: Life
  options: ActionOption[]
  onAct: (action: Action) => void
  onClose: () => void
  retrySave?: () => Promise<void>
  showTrials?: boolean
  results?: string[]
  busy?: boolean
}

export default function TrainSheet({ content, life, options, onAct, onClose, retrySave, showTrials, results = [], busy }: Props) {
  const [search,setSearch]=useState('')
  const [ready,setReady]=useState(false)
  const active = roles(life,content)
  const progress = (id?:string) => {
    const role = life.jobs.find(j=>j.jobId===id)
    if (!id || !role) return null
    if (role.level >= levelCap(life,id,content)) return <span className="reason"> · Lv {role.level}</span>
    const xp = life.focusJob===id ? life.xp : life.career?.bank[id] ?? 0
    return <span className="reason"> · Lv {role.level} · {xp}/{xpNeed(life,id,role.level)} XP</span>
  }
  const locked = content.schools.filter(s => !life.magic.awakened || !life.magic.knownSchools.includes(s.id))
  const schools: ActionGroup = {
    title: 'Schools', types: ['enroll','study'], icon: 'magicStudy',
    footer: locked.length > 0 && <>
      <p className="sheet-note">{!life.magic.awakened
        ? 'Awaken your magic to start learning schools.'
        : life.age > 500 ? 'School encounters have ended. Keep studying the schools you know.' : 'Learn new schools through teachers and discoveries from age 8. Academy events begin at 12.'}</p>
      <details className="school-catalog">
        <summary>Browse locked schools ({locked.length})</summary>
        {locked.map(s => <button type="button" disabled className="choice" key={s.id}>
          <SchoolLandscape school={s.id}/>{s.name}
          <span className="reason">{s.kind === 'magic' ? 'Magic' : 'Martial arts'} · Locked</span>
        </button>)}
      </details>
    </>,
  }
  const lesson = (action: Action) => {
    if (!('school' in action)) return null
    const school = content.schools.find(s => s.id === action.school)!
    const m = life.mastery[school.id] ?? {rank:0,progress:0}
    const track = life.growth?.[school.kind]
    if(action.type==='enroll')return <span className="reason">Free · One school until rank {school.maxRank} · {ANNUAL_MASTERY} XP/year</span>
    const info = describeGrowth(life,content,school.kind)
    return <span className="reason">
      {action.type === 'study' && <>{m.progress}/100 · {m.rank >= school.maxRank ? 'Maximum rank' :
        m.progress === 100 ? 'Trial ready' : '+' + ANNUAL_MASTERY + '/year · Study +' + Math.min(100-m.progress,studyGain(life,school)) + ' for 1 AP'}</>}
      {action.type === 'trial' && '1 AP · Attempt promotion'}
      {action.type === 'drill' && 'Field practice · no mastery XP'}
      {action.type !== 'trial' && m.rank > 0 && !track && <strong> · Binds {school.name} for life</strong>}
      {track?.source === school.id && info && <> · {info.progress} · {info.evidence}</>}
      {track && track.source !== school.id && action.type === 'study' && ' · Mastery only'}
    </span>
  }
  const previews = content.techniques.filter(t=>life.techniques.includes(t.id))
  const classOffer = options.some(o=>o.action.type==='choose_class')
  const sections = showTrials
    ? [...GROUPS.filter(g=>g.title==='Trials'),schools,...GROUPS.filter(g=>g.title!=='Trials')]
    : [schools,...GROUPS]
  const groups = sections.map(g=>g.title !== 'Field practice' || !previews.length ? g : {
    ...g, footer:<details className="practice-preview"><summary>Review techniques · free</summary>
      {previews.map(t=><p key={t.id}><strong>{t.name}</strong> · {adjustManaCost(life,t.manaCost)} mana<br/>{t.text}</p>)}
      <p>Practice uses the first learned technique in each school's catalog. Only your specialty earns field experience.</p>
    </details>
  })
  const query=search.trim().toLowerCase()
  const visible=options.filter(o=>(!ready||o.enabled) && (!query || (o.label+' '+(o.reason??'')).toLowerCase().includes(query)))
  return <ActionSheet header={<div className="train-status">
    {life.actionPoints} AP · {life.mana}/{life.manaMax} mana · {rich(life.gold+' gold')}
    <div className="train-filter"><input type="search" placeholder="Find a class, path or activity" aria-label="Filter training" value={search} onChange={e=>setSearch(e.target.value)}/>
      <label><input type="checkbox" checked={ready} onChange={e=>setReady(e.target.checked)}/> Available</label></div>
    {!visible.some(o=>groups.some(g=>g.types.includes(o.action.type)))&&<p>No matching activities. Clear the filter to see all options.</p>}
    {life.enrollment && <p>Enrolled · {content.schools.find(s=>s.id===life.enrollment)?.name} · {life.age-(life.enrolledAt??life.age)} years · {ANNUAL_MASTERY} XP/year</p>}
    {life.age>=16 && life.path && <p>Step {life.path.step} · Digestion {life.path.digestion}% · Sanity {life.sanity??100}</p>}
    {options.some(o=>o.enabled&&o.action.type==='evolve_class') && <p>Your class can evolve. The choice is permanent.</p>}
    {classOffer && <p>Choose a class for free under Classes, or decide later. Your paid job stays yours.</p>}
    {life.actionPoints === 0 && <p>Close Train and advance time to refill AP.</p>}
    {retrySave && <div role="alert">Progress is only in memory. <button onClick={() => void retrySave()}>Retry save</button></div>}
    <div role="status" aria-live="polite">{results.length > 0 && <p>{rich(results.join(' '))}</p>}</div>
  </div>} id="train-title" title="Train" icon="train" groups={groups} options={visible}
    onAct={onAct} onClose={onClose} busy={busy}
    renderLabel={({ action, label }) => 'school' in action
      ? <><SchoolLandscape school={action.school} />{label}{lesson(action)}</>
      : <>{rich(label)}
        {action.type === 'train_class' && progress(active.combat)}
        {action.type === 'level_job' && progress(active.profession ?? active.combat)}
        {action.type === 'evolve_class' && <span className="reason"> · {describeTrait(tree[action.job].trait) || content.skills.find(s=>s.id===action.job)?.text}</span>}
        {'job' in action && action.type !== 'evolve_class' && <span className="reason"> · {content.jobs.find(j => j.id === action.job)?.kind === 'combat' ? 'Class' : 'Job'}</span>}
        {action.type !== 'train_class' && action.type !== 'choose_class' && <small aria-hidden="true"> · {(AP_COST[action.type] ?? 1) === 0 ? 'Free' : (AP_COST[action.type] ?? 1)+' AP'}</small>}
      </>}
  />
}
