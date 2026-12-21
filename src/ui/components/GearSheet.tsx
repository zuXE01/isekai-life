import ItemIcon from './ItemIcon'
import { Ledger } from '../kit'
import { useState } from 'react'
import type { Item } from '../../schemas/content'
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

function weaponLabel(item: Item, label: string) {
  return <span className="weapon-label">
    <ItemIcon id={item.id} slot={item.slot}/>
    <span>{label}<small>{item.weaponRank ?? item.minRank} · {item.weaponType} · {item.power} power + {item.scaling ?? 10}% {item.stat?.toUpperCase()}</small></span>
  </span>
}

export default function GearSheet({ life, content, options, results, onAct, onClose, busy }: Props) {
  const [filter, setFilter] = useState('')
  const items = new Map(content.items.map(item => [item.id, item]))
  const stock = options.flatMap(({action}) => action.type === 'buy' ? [items.get(action.item)] : [])
  const ranks = new Set(stock.filter(item => item?.slot === 'weapon').map(item => item?.weaponRank ?? item?.minRank))
  const visible = options.filter(({action}) => {
    if (!filter || action.type !== 'buy') return true
    const item = items.get(action.item)
    return item?.slot === 'weapon' && (item.weaponRank ?? item.minRank) === filter
  })
  const weapon = equippedItem(life, 'weapon', content)
  const armor = equippedItem(life, 'armor', content)
  const accessory = equippedItem(life, 'accessory', content)
  const weaponOwned = life.inventory.find((item) => item.uid === life.equipped.weapon)
  const weaponName = weaponOwned?.soulName ? `${weaponOwned.soulName} (${weapon?.name})` : weapon?.name ?? 'none'
  return (
    <ActionSheet
      id="gear-title"
      title="Gear"
      groups={GROUPS}
      options={visible}
      renderLabel={({action, label}) => {
        const item = action.type === 'buy' ? items.get(action.item) : undefined
        return item?.slot === 'weapon' ? weaponLabel(item, label) : label
      }}
      onAct={onAct}
      onClose={onClose}
      busy={busy}
      header={
        <>
          <p className="sheet-note">{life.gold} gold · Power {weaponPower(life, content)}</p>
          <div className="equipment" aria-label="Equipped items" role="group">
            {[weapon,armor,accessory].map((item,i)=><div key={i}>
              {['Weapon','Armour','Accessory'][i]}
              {item && <ItemIcon id={item.id} slot={item.slot}/>}
              <span className={i===0 && weaponOwned?.soulName?'soul-name':''}>{i===0?weaponName:item?.name ?? 'none'}</span>
            </div>)}
          </div>
          <details><summary>Prices</summary><Ledger caption="Shop prices" rows={stock.flatMap(item=>item?[[item.name,item.price+' gold'] as [string,string]]:[])}/></details>
          {results.length > 0 && <p className="result" role="status" aria-live="polite">{results.join(' ')}</p>}
          <ul className="roster" aria-label="Inventory">
            {life.inventory.map((owned) => {
              const item = itemOf(owned, content)
              return item ? <li key={owned.uid}>{item.slot === 'weapon' ? weaponLabel(item, item.name) : item.name}{owned.soulName ? ` · ${owned.soulName}` : ''}</li> : null
            })}
          </ul>
          {ranks.size > 0 && <label>Shop rank <select value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All stock</option>
            {[...ranks].map(rank => <option key={rank} value={rank}>{rank}</option>)}
          </select></label>}
        </>
      }
    />
  )
}
