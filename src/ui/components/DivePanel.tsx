import {rich} from './Rich'
import CastArt from './CastArt'
import {bossArt} from '../castArt'
import {encounter} from '../../content/bestiary'
import Modal from './Modal'
import DungeonLandscape from './DungeonLandscape'
import type { Action, ActionOption } from '../../engine/actions'
import { bossAhead } from '../../engine/boss'
import { SupplyLabel } from './ItemIcon'
import type { Content, Dungeon, Life } from '../../engine/types'

interface Props {
  life: Life
  dungeon: Dungeon | undefined
  options: ActionOption[]
  power: number
  /** Power the party adds on top (0 when alone). */
  party: number
  results: string[]
  onAct: (action: Action) => void
  busy?: boolean
  content: Content
}

/** Shown over the life screen for the whole dive; it cannot be closed, only left by retreating. */
export default function DivePanel({ life, dungeon, options, power, party, results, onAct, busy = false, content }: Props) {
  const dive = life.dive!
  const foe=dungeon&&encounter(content.regions,dungeon,dive.floor+1,life.age,life)
  const boss = bossAhead(life, content)
  return (
    <Modal label="dive-title">
      <div className="card dive-card" data-field="purpure">
        <h2 id="dive-title">{dungeon?.name ?? dive.dungeonId}</h2>
        <DungeonLandscape id={dive.dungeonId} />
        <p className="dive-floor">Floor {dive.floor}</p>
        {boss ? <CastArt id={bossArt(boss)}/> : foe && <CastArt id={foe.id}/>}
        {boss && <><h3 className="boss-crest">{boss.name}</h3><p>{boss.text}</p></>}
        <p>
          Loot {rich(dive.loot+' gold')} · Health {life.health} · Power {power}
          {party > 0 && ` (+${party} party)`}
        </p>
        <p className="result" role="status" aria-live="polite">
          {rich(results.join(' '))}
        </p>
        {dive.items.length > 0 && <p>Found: {dive.items.map((id) => content.items.find((item) => item.id === id)?.name ?? id).join(', ')}</p>}
        {options.map(({action, enabled, label}) => {
          const owned = action.type === 'use_item' ? life.inventory.find(i => i.uid === action.uid) : undefined
          return <button key={JSON.stringify(action)} className="choice" disabled={busy || !enabled} onClick={() => onAct(action)}>
            {owned ? <SupplyLabel item={content.items.find(i => i.id === owned.itemId)} label={label}/> : rich(label)}
          </button>
        })}
      </div>
    </Modal>
  )
}
