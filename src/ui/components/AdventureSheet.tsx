import type { Action, ActionOption } from '../../engine/actions'
import ActionSheet, { type ActionGroup } from './ActionSheet'

const GROUPS: ActionGroup[] = [
  { title: 'Guild', types: ['join_guild', 'rank_trial'] },
  { title: 'Quest board', types: ['quest'] },
  { title: 'Duels', types: ['duel'] },
  { title: 'Dungeons', types: ['dive'] },
]

interface Props {
  options: ActionOption[]
  power: number
  results: string[]
  onAct: (action: Action) => void
  onClose: () => void
}

export default function AdventureSheet({ options, power, results, onAct, onClose }: Props) {
  return (
    <ActionSheet
      id="adventure-title"
      title="Adventure"
      groups={GROUPS}
      options={options}
      onAct={onAct}
      onClose={onClose}
      header={
        <>
          <p className="sheet-note">Power {power}</p>
          {results.length > 0 && (
            <p className="result" role="status" aria-live="polite">
              {results.join(' ')}
            </p>
          )}
        </>
      }
    />
  )
}
