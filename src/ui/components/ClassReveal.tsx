import { useEffect, useRef, useState } from 'react'
import { ascensionOf, describeTrait, tree } from '../../content/vocations'
import type { Action } from '../../engine/actions'
import type { Content, Life } from '../../engine/types'
import { classId } from '../../engine/vocation'
import type { SkillTier } from '../../schemas/content'
import Pull from './Pull'

const TIER: Record<1 | 2 | 3, SkillTier> = { 1: 'legendary', 2: 'unique', 3: 'divine' }
const CLASSES = Object.values(tree).map(n => ({ name: n.name, tier: TIER[n.stage] }))
const shown = (id: string) => ({ id, name: tree[id].name, text: tree[id].text, tier: TIER[tree[id].stage] })

/** The age-12 ceremony, and a reveal each time the class evolves on screen. */
export default function ClassReveal({ life, content, busy, onAct, onOpen }: { life: Life, content: Content, busy: boolean, onAct: (action: Action) => void, onOpen?: (open: boolean) => void }) {
  const id = classId(life)
  const seen = useRef({ life: life.id, forms: life.vocation?.line.length ?? 0 })
  const [evolved, setEvolved] = useState<string>()
  const forms = life.vocation?.line.length ?? 0
  useEffect(() => {
    const old = seen.current
    seen.current = { life: life.id, forms }
    if (old.life !== life.id) setEvolved(undefined)
    // An ascension already plays its own pull.
    else if (forms > 1 && forms > old.forms && id && !ascensionOf(id)) setEvolved(id)
  }, [life.id, forms, id])
  const open = !!evolved || !!(id && tree[id] && life.vocation!.ceremony)
  useEffect(() => onOpen?.(open), [open, onOpen])

  if (!id || !tree[id]) return null
  const trait = (key: string) => <p className="pull-trait">{tree[key].peaceful ? 'Peaceful class. ' : 'Battle class. '}{describeTrait(tree[key].trait)}</p>
  if (life.vocation!.ceremony) return <Pull key={id} label="Your class" ability={shown(id)} content={content} reel={CLASSES} detail={trait(id)}
    actions={first => <div className="pull-actions">
      <button ref={first} className="plate" disabled={busy} onClick={() => onAct({ type: 'keep_class' })}>Accept for life</button>
      {!life.vocation!.rerolled && <button className="plate" disabled={busy} onClick={() => onAct({ type: 'reroll_class' })}>Ask again · once</button>}
    </div>}/>
  return evolved ? <Pull key={evolved} label="Your class" ability={shown(evolved)} content={content} reel={CLASSES} detail={trait(evolved)} close={() => setEvolved(undefined)}/> : null
}
