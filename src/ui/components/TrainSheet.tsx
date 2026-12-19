import type { Action, ActionOption } from '../../engine/actions'

const GROUPS: { title: string; types: Action['type'][] }[] = [
  { title: 'Mana', types: ['train_mana'] },
  { title: 'Stats', types: ['train_stat'] },
  { title: 'Schools', types: ['study'] },
  { title: 'Trials', types: ['trial'] },
  { title: 'Job', types: ['level_job'] },
  { title: 'Rest', types: ['rest'] },
]

interface Props {
  options: ActionOption[]
  onAct: (action: Action) => void
  onClose: () => void
}

export default function TrainSheet({ options, onAct, onClose }: Props) {
  return (
    <div className="overlay sheet-overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="train-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2 id="train-title">Train</h2>
          <button className="sheet-close" onClick={onClose}>Close</button>
        </div>
        {GROUPS.map((g) => {
          const items = options.filter((o) => g.types.includes(o.action.type))
          if (items.length === 0) return null
          return (
            <section key={g.title} className="sheet-group">
              <h3>{g.title}</h3>
              {items.map((o) => (
                <button
                  key={JSON.stringify(o.action)}
                  className="choice"
                  disabled={!o.enabled}
                  onClick={() => onAct(o.action)}
                >
                  {o.label}
                  {o.reason && <span className="reason"> — {o.reason}</span>}
                </button>
              ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}
