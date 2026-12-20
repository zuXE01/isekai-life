import { useStore } from 'zustand'
import type { Content } from '../engine/types'
import type { GameStore } from '../store/game'
import './base.css'
import DeathScreen from './screens/DeathScreen'
import LifeScreen from './screens/LifeScreen'

export default function App({ store, content }: { store: GameStore; content: Content }) {
  const status = useStore(store, (s) => s.status)
  const game = useStore(store, (s) => s.game)
  const ageUp = useStore(store, (s) => s.ageUp)
  const choose = useStore(store, (s) => s.choose)
  const newLife = useStore(store, (s) => s.newLife)
  const continueAs = useStore(store, (s) => s.continueAs)
  const act = useStore(store, (s) => s.act)

  if (status === 'loading' || !game) return <main className="loading">Loading…</main>
  if (status === 'dead') return <DeathScreen game={game} content={content} onNewLife={() => void newLife()} onContinueAs={(id) => void continueAs(id)} />
  return <LifeScreen game={game} content={content} onAgeUp={() => void ageUp()} onChoose={(i) => void choose(i)} onAct={(a) => void act(a)} />
}
