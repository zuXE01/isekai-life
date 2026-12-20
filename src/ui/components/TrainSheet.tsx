import type { Action, ActionOption } from '../../engine/actions'
import ActionSheet, { type ActionGroup } from './ActionSheet'

const GROUPS: ActionGroup[] = [
  { title: 'Mana', types: ['train_mana'] },
  { title: 'Stats', types: ['train_stat'] },
  { title: 'Schools', types: ['study'], icon: 'magicStudy' },
  { title: 'Trials', types: ['trial'] },
  { title: 'Job', types: ['level_job'] },
  { title: 'Rest', types: ['rest'] },
]

interface Props {
  options: ActionOption[]
  onAct: (action: Action) => void
  onClose: () => void
  busy?: boolean
}

export default function TrainSheet({ options, onAct, onClose, busy }: Props) {
  return <ActionSheet id="train-title" title="Train" icon="train" groups={GROUPS} options={options} onAct={onAct} onClose={onClose} busy={busy} />
}
