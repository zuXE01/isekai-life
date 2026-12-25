import { useStore } from 'zustand'
import type { Content } from '../engine/types'
import type { GameStore } from '../store/game'
import './base.css'
import './destiny.css'
import DeathScreen from './screens/DeathScreen'
import LifeScreen from './screens/LifeScreen'

export default function App({ store, content, restart }: { restart?: () => void; store: GameStore; content: Content }) {
  const status = useStore(store, (s) => s.status)
  const game = useStore(store, (s) => s.game)
  const ageUp = useStore(store, (s) => s.ageUp)
  const choose = useStore(store, (s) => s.choose)
  const newLife = useStore(store, (s) => s.newLife)
  const continueAs = useStore(store, (s) => s.continueAs)
  const act = useStore(store, (s) => s.act)
  const actionInProgress = useStore(store, (s) => s.actionInProgress)
  const pendingRevive = useStore(store,s=>s.revivalPending)
  const reviveFailed = useStore(store,s=>s.reviveFailed)
  const saveError = useStore(store, (s) => s.saveError)
  const retrySave = useStore(store, (s) => s.retrySave)

  if (status === 'loading' || !game) return <main className="loading">Loading…</main>
  return (
    <>
      {saveError && (
        <div className="save-error" role="alert">
          Save failed. Your progress is still available in memory.
          <button onClick={() => void retrySave()}>Retry save</button>
        </div>
      )}
      {status === 'dead'
        ? <DeathScreen busy={actionInProgress||saveError} revive={pendingRevive?()=>store.getState().revive():undefined} reviveFailed={reviveFailed} game={game} content={content} onNewLife={restart ?? (() => void newLife())} onContinueAs={(id) => void continueAs(id)} />
        : <LifeScreen retrySave={saveError ? retrySave : undefined} game={game} content={content} onAgeUp={() => void ageUp()} onChoose={(eventId, choiceId) => void choose(eventId, choiceId)} onAct={(a) => void act(a)} busy={actionInProgress} />}
    </>
  )
}

