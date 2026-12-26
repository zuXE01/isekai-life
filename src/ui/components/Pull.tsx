import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import type { Content, Life } from '../../engine/types'
import { CALLING_IDS } from '../../engine/ascension'
import { tierNumber } from '../../engine/tiers'
import type { SkillTier } from '../../schemas/content'
import { hasPull, inkOf, playPull } from '../pull'

export interface Pulled { id: string, name: string, text: string, tier: SkillTier }

interface Props {
  ability: Pulled
  content: Content
  /** Leave out when the reveal needs an answer from `actions`. */
  close?: () => void
  label?: string
  /** Names that flicker past before the reveal. Defaults to every ability. */
  reel?: { name: string, tier: SkillTier }[]
  detail?: ReactNode
  actions?: (first: RefObject<HTMLButtonElement | null>) => ReactNode
}

/** The full-screen reveal for one Legendary or better ability. Tap to skip the build-up. */
export default function Pull({ ability, content, close, label = 'New ability', reel: others, detail, actions }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const reel = useRef<HTMLParagraphElement>(null)
  const skip = useRef<() => void>(undefined)
  const done = useRef<HTMLButtonElement>(null)
  const [shown, setShown] = useState(false)
  const [still, setStill] = useState(false)

  useEffect(() => {
    const box = dialog.current!
    if (!box.open) { if (box.showModal) box.showModal(); else box.setAttribute('open', '') }
    const calm = !!box.closest('.still') || !globalThis.matchMedia?.('(prefers-reduced-motion:no-preference)').matches
    if (calm || !globalThis.ResizeObserver || !hasPull(ability.tier)) { setStill(true); setShown(true); return }
    const names = others ?? [...content.skills, ...content.techniques]
    const run = playPull(canvas.current!, ability.tier, {
      spin() {
        const next = names[Math.random() * names.length | 0]
        reel.current!.textContent = next.name
        reel.current!.style.color = inkOf(next.tier)
      },
      charge() { reel.current!.textContent = '' },
      reveal() { setShown(true) },
    })
    if (!run) { setStill(true); setShown(true); return }
    skip.current = run.skip
    return run.stop
    // One reveal per mount. A new parent object must not restart it.
  }, [ability.id, content, others])
  useEffect(() => { if (shown) done.current?.focus() }, [shown])

  return <dialog ref={dialog} className="game-modal pull" aria-label={label + ' · ' + ability.name} data-ability-tier={ability.tier}
    onCancel={event => { event.preventDefault(); close?.() }} onClick={() => skip.current?.()}>
    {still ? <span className="pull-star" aria-hidden="true"/> : <canvas ref={canvas} aria-hidden="true"/>}
    {shown
      ? <div className="pull-words"><h2><b className="tier-name">{ability.name}</b></h2><p>{ability.text}</p>{detail}
        {actions ? actions(done) : <button ref={done} className="plate" onClick={close}>Continue</button>}</div>
      : <><p ref={reel} className="pull-reel" aria-hidden="true"/><p className="pull-hint">Tap to skip</p></>}
  </dialog>
}

/** Queues a pull for each Legendary or better ability learned while this life is on screen. Callings play their own cinematic. */
export function NewAbilityPulls({ life, content, onOpen }: { life: Life, content: Content, onOpen?: (open: boolean) => void }) {
  const known = useRef({ life: life.id, ids: new Set(Object.keys(life.acquiredAt ?? {})) })
  const [queue, setQueue] = useState<Pulled[]>([])
  useEffect(() => {
    const ids = Object.keys(life.acquiredAt ?? {})
    const old = known.current
    known.current = { life: life.id, ids: new Set(ids) }
    if (old.life !== life.id) { setQueue([]); return }
    const fresh = [...content.skills, ...content.techniques]
      .filter(a => ids.includes(a.id) && !old.ids.has(a.id) && hasPull(a.tier) && !CALLING_IDS.includes(a.id))
      .sort((a, b) => tierNumber(a.tier) - tierNumber(b.tier))
    if (fresh.length) setQueue(q => [...q, ...fresh])
  }, [life.id, life.acquiredAt, content])
  const open = queue.length > 0
  useEffect(() => onOpen?.(open), [open, onOpen])
  return queue[0] ? <Pull key={queue[0].id} ability={queue[0]} content={content} close={() => setQueue(q => q.slice(1))}/> : null
}
