import { useLayoutEffect, useRef, useState } from 'react'
import { bossAhead } from '../../engine/boss'
import type { Content, Life } from '../../engine/types'

interface Scene { id: string, name: string, text: string }

/** The picture this moment calls for: a dungeon's last boss, or the way in where there is no boss. */
function sceneFor(life: Life, content: Content): Scene | undefined {
  const dungeon = life.dive && content.dungeons.find(d => d.id === life.dive!.dungeonId)
  if (!dungeon) return undefined
  if (!content.bosses.some(b => b.dungeon === dungeon.id)) return dungeon
  const boss = bossAhead(life, content)
  return boss?.floor === dungeon.floors
    ? { id: dungeon.id, name: boss.name[0].toUpperCase() + boss.name.slice(1), text: boss.text } : undefined
}

function Splash({ scene, close }: { scene: Scene, close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const done = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const box = dialog.current!
    if (box.showModal) box.showModal()
    else box.setAttribute('open', '')
    done.current?.focus()
    return () => box.close?.()
  }, [])
  return <dialog ref={dialog} className="game-modal pull dungeon-splash" aria-labelledby="splash-title"
    onCancel={event => { event.preventDefault(); close() }}>
    <img src={`${import.meta.env.BASE_URL}art/splash/${scene.id}.png`} alt="" width={180} height={240} />
    <div className="splash-words">
      <h2 id="splash-title">{scene.name}</h2>
      <p>{scene.text}</p>
      <button ref={done} className="plate" onClick={close}>Continue</button>
    </div>
  </dialog>
}

/** Stays mounted so it can tell arriving from reopening a saved dive, which does not play it again. */
export default function DungeonSplash({ life, content }: { life: Life, content: Content }) {
  const scene = sceneFor(life, content)
  const seen = useRef({ life: life.id, scene: scene?.id })
  const [shown, setShown] = useState<Scene>()
  useLayoutEffect(() => {
    const old = seen.current
    seen.current = { life: life.id, scene: scene?.id }
    if (old.life !== life.id) setShown(undefined)
    else if (scene && old.scene !== scene.id) setShown(scene)
  }, [life.id, scene])
  return shown ? <Splash scene={shown} close={() => setShown(undefined)} /> : null
}
