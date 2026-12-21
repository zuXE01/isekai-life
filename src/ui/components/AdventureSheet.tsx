import type { Content, Life } from '../../engine/types'
import type { Action, ActionOption } from '../../engine/actions'
import ActionSheet, { type ActionGroup } from './ActionSheet'

const GROUPS: ActionGroup[] = [
  { title: 'Guild', types: ['join_guild', 'rank_trial'], icon: 'guild' },
  { title: 'Quest board', types: ['quest'], icon: 'guild' },
  { title: 'Duels', types: ['duel'] },
  { title: 'World bosses', types: ['hunt'] },
  { title: 'Dungeons', types: ['dive'], icon: 'dungeon' },
]

interface Props {
  content: Content
  life: Life
  options: ActionOption[]
  power: number
  results: string[]
  onAct: (action: Action) => void
  onClose: () => void
  busy?: boolean
}

export default function AdventureSheet({ content, life, options, power, results, onAct, onClose, busy }: Props) {
  return (
    <ActionSheet
      id="adventure-title"
      title="Adventure"
      icon="dungeon"
      groups={GROUPS}
      options={options}
      onAct={onAct}
      onClose={onClose}
      busy={busy}
      header={
        <>
          <p className="sheet-note">Power {power}</p>
          <details className="sheet-group">
            <summary>Bestiary</summary>
            <p>Dungeon creatures change each year. Mythical encounters are tougher and pay extra gold. Hunt world bosses in their home kingdom once per life. A failed hunt can be fatal.</p>
            {content.regions.map(area => (
              <details key={area.kingdom} className="sheet-group">
                <summary>{content.kingdoms.find(k => k.id === area.kingdom)?.name}
                  {area.kingdom === life.kingdom && ' · Here'}</summary>
                <h3>Regular</h3>
                <p>{area.common.map(c => c.name).join(' · ')}</p>
                <h3>Mythical</h3>
                <p>{area.mythical.map(c => c.name).join(' · ')}</p>
                <h3>World bosses</h3>
                {area.giants.map(b => <p key={b.id}>{b.name} · Power {b.power}{life.flags['slain_' + b.id] && ' · Slain'}</p>)}
                {content.dungeons.filter(d => d.kingdom === area.kingdom).map(d => (
                  <details key={d.id}>
                    <summary>{d.name} · Rank {d.minRank}</summary>
                    <p>{d.text}</p>
                    {Object.entries(d.bosses).map(([floor, name]) => <p key={floor}>Floor {floor} · {name}</p>)}
                  </details>
                ))}
              </details>
            ))}
          </details>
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
