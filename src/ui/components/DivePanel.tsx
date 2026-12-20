import type { Action, ActionOption } from '../../engine/actions'
import type { Dungeon, Life } from '../../engine/types'

interface Props {
  life: Life
  dungeon: Dungeon | undefined
  options: ActionOption[]
  power: number
  /** Power the party adds on top (0 when alone). */
  party: number
  results: string[]
  onAct: (action: Action) => void
}

/** Shown over the life screen for the whole dive; it cannot be closed, only left by retreating. */
export default function DivePanel({ life, dungeon, options, power, party, results, onAct }: Props) {
  const dive = life.dive!
  return (
    <div className="overlay">
      <div className="card" role="dialog" aria-modal="true" aria-labelledby="dive-title">
        <h2 id="dive-title">{dungeon?.name ?? dive.dungeonId}</h2>
        <p className="dive-floor">Floor {dive.floor}</p>
        <p>
          Loot {dive.loot} gold · Health {life.health} · Power {power}
          {party > 0 && ` (+${party} party)`}
        </p>
        <p className="result" role="status" aria-live="polite">
          {results.join(' ')}
        </p>
        {options.map((o) => (
          <button key={o.action.type} className="choice" disabled={!o.enabled} onClick={() => onAct(o.action)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
