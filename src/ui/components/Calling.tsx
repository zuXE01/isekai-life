import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Action } from '../../engine/actions'
import { CALLING_IDS, callingCloses, callingOffer } from '../../engine/ascension'
import type { Content, Life, Skill } from '../../engine/types'
import { accents } from '../calling/effects'
import { playCalling } from '../calling/player'
import Modal from './Modal'

const ink = (id: string) => ({ '--calling-ink': accents[id] }) as CSSProperties
const skillOf = (id: string, content: Content) => content.skills.find(s => s.id === id)
const takenBy = (life: Life, content: Content) =>
  life.flags.higher_calling ? content.skills.find(s => s.name === life.flags.higher_calling && CALLING_IDS.includes(s.id)) : undefined

/** A calling's name in its own light, wherever the game mentions it. */
export function CallingName({ name, content }: { name: string, content: Content }) {
  const skill = content.skills.find(s => s.name === name && CALLING_IDS.includes(s.id))
  return skill ? <b className="calling-name" style={ink(skill.id)}>{name}</b> : <>{name}</>
}

/** The full-screen cinematic for a calling the player accepted. Tap to skip to the name. */
function CallingReveal({ skill, close }: { skill: Skill, close: () => void }) {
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
    const run = calm ? null : playCalling(canvas.current!, skill.id, skill.name, { reveal: () => setShown(true), fail: rest })
    if (!run) { rest(); return }
    skip.current = run.skip
    return run.stop
  }, [skill.id, skill.name])
  useEffect(() => { if (shown) done.current?.focus() }, [shown])

  return <dialog ref={dialog} className="game-modal pull calling-reveal" style={ink(skill.id)} aria-label={'Higher calling · ' + skill.name}
    onCancel={event => { event.preventDefault(); close() }} onClick={() => skip.current?.()}>
    {still ? <h2 className="calling-still"><b className="calling-name">{skill.name}</b></h2> : <canvas ref={canvas} aria-hidden="true"/>}
    {shown
      ? <div className="pull-words"><p className="calling-kicker">Your higher calling, for life</p><p>{skill.text}</p>
        <button ref={done} className="plate" onClick={close}>Continue</button></div>
      : <p className="pull-hint">Tap to skip</p>}
  </dialog>
}

/** Brings an earned calling to the player, asks, and plays its cinematic on a yes. */
export default function Calling({ life, content, busy, occupied, onAct }: {
  life: Life, content: Content, busy: boolean, occupied: boolean, onAct: (action: Action) => void
}) {
  const taken = takenBy(life, content)
  const seen = useRef({ life: life.id, calling: taken?.id })
  const [reveal, setReveal] = useState<Skill>()
  useEffect(() => {
    const old = seen.current
    seen.current = { life: life.id, calling: taken?.id }
    if (old.life !== life.id) setReveal(undefined)
    else if (taken && old.calling !== taken.id) setReveal(taken)
  }, [life.id, taken])

  if (reveal) return <CallingReveal key={reveal.id} skill={reveal} close={() => setReveal(undefined)}/>
  const offers = occupied ? [] : callingOffer(life, content)
  if (!offers.length) return null
  return <Modal label="calling-title">
    <div className="card story-card calling-card" data-field="purpure">
      <h2 id="calling-title">The world calls you</h2>
      <p className="card-prose">{offers.length > 1 ? 'More than one name fits you now.' : 'A greater name fits you now.'} You may answer to one in this life, and it cannot be undone.</p>
      {offers.map(({ id, name }) => {
        const closes = callingCloses(life, id)
        return <section key={id} className="calling-choice" style={ink(id)}>
          <h3><b className="calling-name">{name}</b></h3>
          <p>{skillOf(id, content)?.text}</p>
          {closes && <p className="calling-warning">This closes {closes}, the last form of your pathway.</p>}
          <button className="choice" disabled={busy} onClick={() => onAct({ type: 'transcend', id })}>Accept · {name} · permanent</button>
        </section>
      })}
      <button className="choice" disabled={busy} onClick={() => onAct({ type: 'defer_calling' })}>Not yet</button>
      <small>It will stay open in Train while you still qualify.</small>
    </div>
  </Modal>
}
