import { useEffect, useRef, useState } from 'react'
import { pathKnown } from '../../engine/paths'
import type { Content, Life, Path } from '../../engine/types'
import { playTarot } from '../tarot/player'
import Tarot, { tarotUrl } from './Tarot'

/** The full-screen reveal of a pathway's tarot card. Tap to skip to the finished card. */
function TarotPull({ path, close }: { path: Path, close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const skip = useRef<() => void>(undefined)
  const done = useRef<HTMLButtonElement>(null)
  const [shown, setShown] = useState(false)
  const [still, setStill] = useState(false)

  useEffect(() => {
    const box = dialog.current!
    if (!box.open) { if (box.showModal) box.showModal(); else box.setAttribute('open', '') }
    const rest = () => { setStill(true); setShown(true) }
    const calm = !!box.closest('.still') || !globalThis.matchMedia?.('(prefers-reduced-motion:no-preference)').matches
    const run = calm ? null : playTarot(canvas.current!, path.id, tarotUrl(path.id), { reveal: () => setShown(true), fail: rest })
    if (!run) { rest(); return }
    skip.current = run.skip
    return run.stop
  }, [path.id])
  useEffect(() => { if (shown) done.current?.focus() }, [shown])

  return <dialog ref={dialog} className="game-modal pull tarot-pull" aria-label={'New pathway · ' + path.name}
    onCancel={event => { event.preventDefault(); close() }} onClick={() => skip.current?.()}>
    {still ? <Tarot path={path}/> : <canvas ref={canvas} aria-hidden="true"/>}
    {shown ? <button ref={done} className="plate" onClick={close}>Continue</button> : <p className="pull-hint">Tap to skip</p>}
  </dialog>
}

/** Plays the pull when this life finds its pathway while it is on screen. */
export function NewPathPull({ life, content, onOpen }: { life: Life, content: Content, onOpen?: (open: boolean) => void }) {
  const path = content.paths.find(p => pathKnown(life, p.id))
  const known = useRef({ life: life.id, path: path?.id })
  const [found, setFound] = useState<Path>()
  useEffect(() => {
    const old = known.current
    known.current = { life: life.id, path: path?.id }
    if (old.life !== life.id) setFound(undefined)
    else if (path && old.path !== path.id) setFound(path)
  }, [life.id, path])
  const open = !!found
  useEffect(() => onOpen?.(open), [open, onOpen])
  return found ? <TarotPull key={found.id} path={found} close={() => setFound(undefined)}/> : null
}
