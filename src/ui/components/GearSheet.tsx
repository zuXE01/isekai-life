import type { Action, ActionOption } from '../../engine/actions'
import { equippedItem, itemOf, weaponPower } from '../../engine/gear'
import type { Content, Life } from '../../engine/types'
import ActionSheet, { type ActionGroup } from './ActionSheet'

const GROUPS: ActionGroup[] = [
  { title: 'Shop', types: ['buy'] },
  { title: 'Equipment', types: ['equip', 'unequip'] },
  { title: 'Potions', types: ['use_item'] },
  { title: 'Vials', types: ['drink'] },
  { title: 'Sell', types: ['sell'] },
]

interface Props {
  life: Life
  content: Content
  options: ActionOption[]
  results: string[]
  onAct: (action: Action) => void
  onClose: () => void
  busy?: boolean
}

export default function GearSheet({ life, content, options, results, onAct, onClose, busy }: Props) {
  const weapon = equippedItem(life, 'weapon', content)
  const armor = equippedItem(life, 'armor', content)
  const accessory = equippedItem(life, 'accessory', content)
  const weaponOwned = life.inventory.find((item) => item.uid === life.equipped.weapon)
  const weaponName = weaponOwned?.soulName ? `${weaponOwned.soulName} (${weapon?.name})` : weapon?.name ?? 'none'
  const equipped = `Weapon: ${weaponName} · Armour: ${armor?.name ?? 'none'} · Accessory: ${accessory?.name ?? 'none'}`
  return (
    <ActionSheet
      id="gear-title"
      title="Gear"
      groups={GROUPS}
      options={options}
      onAct={onAct}
      onClose={onClose}
      busy={busy}
      header={
        <>
          <p className="sheet-note">{life.gold} gold · Power {weaponPower(life, content)}</p>
          <p className="sheet-note">{equipped}</p>
          {results.length > 0 && <p className="result" role="status" aria-live="polite">{results.join(' ')}</p>}
          <ul className="roster" aria-label="Inventory">
            {life.inventory.map((owned) => {
              const item = itemOf(owned, content)
              return item ? <li key={owned.uid}>{item.name}{owned.soulName ? ` · ${owned.soulName}` : ''}</li> : null
            })}
          </ul>
        </>
      }
    />
  )
}
