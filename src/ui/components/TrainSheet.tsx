import type { Action, ActionOption } from '../../engine/actions'
import ActionSheet, { type ActionGroup } from './ActionSheet'
import SchoolLandscape from './SchoolLandscape'

const GROUPS: ActionGroup[] = [
  { title: 'Magic', types: ['train_mana'] },
  { title: 'Stats', types: ['train_stat'] },
  { title: 'Schools', types: ['study'], icon: 'magicStudy' },
  { title: 'Trials', types: ['trial'] },
  { title: 'Field practice', types: ['drill'] },
  { title: 'Jobs', types: ['learn_job', 'focus_job', 'level_job'] },
  { title: 'Path', types: ['brew', 'embody'] },
  { title: 'Rest', types: ['rest'] },
  { title: 'Faith', types: ['pray', 'defy', 'bargain'] },
]

interface Props {
  options: ActionOption[]
  onAct: (action: Action) => void
  onClose: () => void
  busy?: boolean
}

export default function TrainSheet({ options, onAct, onClose, busy }: Props) {
  return <ActionSheet id="train-title" title="Train" icon="train" groups={GROUPS} options={options}
    onAct={onAct} onClose={onClose} busy={busy}
    renderLabel={({ action, label }) => 'school' in action
      ? <><SchoolLandscape school={action.school} />{label}</>
      : label}
  />
}
