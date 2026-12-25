import {rich} from './Rich'
import Portrait from './Portrait'
import FamilyTree from './FamilyTree'
import type { Action, ActionOption } from '../../engine/actions'
import { face } from '../../engine/appearance'
import { personAge } from '../../engine/people'
import type { Life } from '../../engine/types'
import ActionSheet, { type ActionGroup } from './ActionSheet'

const GROUPS: ActionGroup[] = [
  { title: 'Meet', types: ['meet'] },
  { title: 'Talk', types: ['talk'] },
  { title: 'Gifts', types: ['gift'] },
  { title: 'Romance and family', types: ['confess', 'marry', 'family', 'bud'], icon: 'relationships' },
  { title: 'Bonds', types: ['soul_bond'], icon: 'relationships' },
  { title: 'Party', types: ['invite', 'dismiss'] },
]

interface Props {
  life: Life
  options: ActionOption[]
  results: string[]
  onAct: (action: Action) => void
  onClose: () => void
  busy?: boolean
}

/** Everyone in the player's life, and what they can do with them. */
export default function PeopleSheet({ life, options, results, onAct, onClose, busy }: Props) {
  const living = life.people.filter((p) => p.alive)
  return (
    <ActionSheet
      id="people-title"
      title="People"
      icon="relationships"
      groups={GROUPS}
      options={options}
      onAct={onAct}
      onClose={onClose}
      busy={busy}
      header={
        <>
          <FamilyTree people={life.people}/>
          {living.length > 0 && (
            <ul className="roster" role="list">
              {living.map((p) => (
                <li key={p.id} className="person-row">
                  <Portrait race={p.raceId} sex={p.sex} look={p.appearance??face(life.id+p.id)} age={personAge(life,p)}/>
                  {p.inParty && <span aria-label="Party member">⚑</span>}
                  <meter min={-100} max={100} value={p.affinity} aria-label={p.name+' affinity'}/>
                  {`${p.name} · ${p.bud ? 'Bud' : p.tribeMember ? 'Tribe' : p.role} · age ${personAge(life, p)} · affinity ${p.affinity}${p.inParty ? ' · in party' : ''}`}
                </li>
              ))}
            </ul>
          )}
          {results.length > 0 && (
            <p className="result" role="status" aria-live="polite">
              {rich(results.join(' '))}
            </p>
          )}
        </>
      }
    />
  )
}
