import { ascensionOf, describeNeeds, describeTrait, EVOLVE_AT, FINAL_AT, tree } from '../../content/vocations'
import type { Content, Life } from '../../engine/types'
import { classId, jobLevelOf, nextClasses } from '../../engine/vocation'

const grown = (id: string) => Object.keys(tree).filter(k => tree[k].from.includes(id))

/** Every class line. The one you hold opens first and shows what each next form still needs. */
export default function ClassTree({ life, content }: { life: Life, content: Content }) {
  const line = life.vocation?.line ?? []
  const next = nextClasses(life, content)
  const row = (id: string) => {
    const held = line.includes(id), option = next.find(n => n.job.id === id)
    const gift = ascensionOf(id)
    const effect = gift ? content.skills.find(s => s.id === gift.skill)?.text : describeTrait(tree[id].trait)
    return <><strong>{held ? '✓ ' : '◇ '}{tree[id].name}</strong>
      <br/>{tree[id].text} {effect}
      {!held && tree[id].stage > 1 && <><br/><span className="reason">{option && !option.reason ? 'Ready · evolve in Train' : describeNeeds(id)}</span></>}</>
  }
  const kinds = [false, true]
  const starts = Object.keys(tree).filter(k => tree[k].stage === 1).sort((a, b) => Number(line.includes(b)) - Number(line.includes(a)))
  // Your own kind comes first.
  if (line[0] && tree[line[0]].peaceful) kinds.reverse()
  return <>
    <p>One class for life, revealed at 12. It evolves at class level {EVOLVE_AT} and again at {FINAL_AT}. Jobs earn gold and never evolve.</p>
    {kinds.map(quiet => <section key={String(quiet)}><h4>{quiet ? 'Peaceful classes' : 'Battle classes'}</h4>
    <p>{quiet ? 'Weaker in a fight, better at everything else. Working a job trains them too.' : 'Made for duels, dungeons and hunts.'}</p>
    {starts.filter(start => !!tree[start].peaceful === quiet).map(start => <details key={start} className="power-node" open={line.includes(start)}>
      <summary>{tree[start].name}{line.includes(start) ? ` · Level ${jobLevelOf(life, classId(life)!)}` : ''}</summary>
      <div className="tree class-tree">
        <p>{row(start)}</p>
        {grown(start).map(form => <div key={form}><p>{row(form)}</p>
          <ul>{grown(form).map(end => <li key={end}>{row(end)}</li>)}</ul></div>)}
      </div>
    </details>)}</section>)}
  </>
}
