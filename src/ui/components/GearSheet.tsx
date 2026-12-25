import {rich} from './Rich'
import ItemIcon, { SupplyLabel } from './ItemIcon'
import { Ledger, TabRow } from '../kit'
import { price } from '../../engine/world'
import { adjustGold } from '../../engine/skills'
import { shopStock } from '../../engine/shop'
import { useState } from 'react'
import { WeaponRankSchema, type Item } from '../../schemas/content'
import type { Action, ActionOption } from '../../engine/actions'
import { equippedItem, itemName, itemOf, weaponPower } from '../../engine/gear'
import type { Content, GameState, Life } from '../../engine/types'
import ActionSheet, { type ActionGroup } from './ActionSheet'

const GROUPS: ActionGroup[] = [
  { title: 'Supplies', types: ['buy'] },


  { title: 'Vials', types: ['drink'] },

]

interface Props {
  life: Life
  world: GameState['world']
  content: Content
  options: ActionOption[]
  results: string[]
  onAct: (action: Action) => void
  onClose: () => void
  busy?: boolean
}

function gearRank(item?: Item) {
  return item?.slot === 'weapon' ? item.weaponRank ?? item.minRank : item?.gearRank ?? item?.minRank
}

function weaponLabel(item: Item, label: string) {
  return <span className="weapon-label" data-weapon-rank={gearRank(item)}>
    <ItemIcon id={item.id} slot={item.slot}/>
    <span>{rich(label)}<small><b className="rank-chip">{gearRank(item)}</b> · {item.weaponType} · {item.power} power + {item.scaling ?? 10}% {item.stat?.toUpperCase()}</small></span>
  </span>
}

const shops = [
  { slot: 'weapon', label: 'Weapons', title: 'Weapon shop' },
  { slot: 'armor', label: 'Armor', title: 'Armor shop' },
  { slot: 'accessory', label: 'Accessories', title: 'Accessory shop' },
] as const

function gearLabel(item: Item, label: string) {
  if (item.slot === 'weapon') return weaponLabel(item, label)
  if (item.slot !== 'armor' && item.slot !== 'accessory') return label
  return <span className="weapon-label" data-weapon-rank={gearRank(item)}>
    <ItemIcon id={item.id} slot={item.slot}/>
    <span>{rich(label)}<small>
      <b className="rank-chip">{gearRank(item)}</b>
      {item.guard && ' · ' + item.guard + ' guard'}
      {[item.bonus, item.secondary].map(b => b && ' · +' + b.amount + ' ' + b.stat.toUpperCase())}
      {!item.gearRank && ' · ' + item.text}
    </small></span>
  </span>
}

export default function GearSheet({ life, world, content, options, results, onAct, onClose, busy }: Props) {
  const [slot, setSlot] = useState<keyof Life['equipped'] | null>(null)
  const [filter, setFilter] = useState('')
  const [tab, setTab] = useState(0)
  const shop = shops[tab]
  const items = new Map(content.items.map(item => [item.id, item]))
  const offers = new Map(options.flatMap(o => o.action.type === 'buy' ? [[o.action.item, o] as const] : []))
  const stock = shopStock(life, content, true).filter(item => item.slot === shop.slot)
  const availableRanks = new Set(stock.map(gearRank))
  const ranks = WeaponRankSchema.options.filter(rank => availableRanks.has(rank))
  const display = stock.filter(item => !filter || gearRank(item) === filter)
  const visible = options.filter(({action}) => {
    if (action.type !== 'buy') return true
    const item = items.get(action.item)
    return !shops.some(s => s.slot === item?.slot)
  })
  const inventory = life.inventory.flatMap(owned => {
    const item = itemOf(owned, content)
    if (!item || (slot && item.slot !== slot)) return []
    const name = owned.soulName ? `${owned.soulName} (${item.name})` : itemName(owned, content)
    const equipped = Object.values(life.equipped).includes(owned.uid)
    const change = options.find(({action}) => equipped
      ? action.type === 'unequip' && action.slot === item.slot
      : action.type === 'equip' && action.uid === owned.uid)
    const use=options.find(({action})=>action.type==='use_item'&&action.uid===owned.uid)
    const sale = options.find(({action}) => action.type === 'sell' && action.uid === owned.uid)
    const gold = adjustGold(life, Math.floor(item.price / 2))
    return [<li key={owned.uid}>
      {use ? <button className="inventory-item" disabled={busy||!use.enabled} onClick={()=>onAct(use.action)}>
        <SupplyLabel item={item} label={use.label}/>{use.reason}
      </button> : change ? <button type="button" className="inventory-item" disabled={busy || !change.enabled}
        aria-label={equipped ? `Put away ${name}` : `Equip ${name}`}
        onClick={() => { onAct(change.action); setSlot(null) }}>
        {gearLabel(item, name)}
        {equipped && <small>Equipped · Put away</small>}
        {change.reason && <small>{change.reason}</small>}
      </button> : <span><SupplyLabel item={item} label={name}/></span>}
      {sale && <button type="button" className="inventory-sell" disabled={busy || !sale.enabled}
        aria-label={`Sell ${name} (${gold} gold)`} onClick={() => {
          if (gearRank(item) === 'World' && !confirm(`There is only one ${item.name}. Sell it for ${gold} gold? You can never buy it back.`)) return
          onAct(sale.action)
        }}>
        Sell<small>{rich(gold+' gold')}</small>
      </button>}
      {sale?.reason && <small className="sell-reason">{sale.reason}</small>}
    </li>]
  })
  const rows = <ul className="roster gear-inventory" aria-label="Inventory">{inventory}</ul>
  return (
    <ActionSheet
      id="gear-title"
      title="Gear"
      groups={GROUPS}
      options={visible}
      renderLabel={({action, label}) => {
        const id = action.type === 'buy' ? action.item
          : action.type === 'use_item' || action.type === 'drink'
            ? life.inventory.find(owned => owned.uid === action.uid)?.itemId : undefined
        return <SupplyLabel item={id ? items.get(id) : undefined} label={label}/>
      }}
      onAct={onAct}
      onClose={onClose}
      busy={busy}
      header={
        <>
          <p className="sheet-note">{rich(life.gold+' gold')} · Power {weaponPower(life, content)}</p>
          <div className="equipment" aria-label="Equipped items" role="group">
            {shops.map(({slot: key}) => {
              const item = equippedItem(life, key, content)
              const soul = life.inventory.find(entry => entry.uid === life.equipped[key])?.soulName
              return <button type="button" key={key} data-weapon-rank={gearRank(item)}
                aria-expanded={slot === key} disabled={busy}
                onClick={() => setSlot(slot === key ? null : key)}>
                <strong>{{weapon:'Weapon', armor:'Armor', accessory:'Accessory'}[key]}</strong>
                {item ? <ItemIcon id={item.id} slot={item.slot}/> : <span className="slot-plus" aria-hidden="true">+</span>}
                {gearRank(item) && <b className="rank-chip">{gearRank(item)}</b>}
                <span>{soul ?? item?.name ?? 'Empty'}</span>
              </button>
            })}
          </div>
          {slot && <section className="gear-picker" aria-label={`Choose ${slot}`}>
            <div><strong>Choose {slot}</strong>
              <button type="button" onClick={() => setSlot(null)}>Cancel</button>
            </div>
            {inventory.length ? rows : <p className="sheet-note">No {slot} in your inventory.</p>}
          </section>}
          <TabRow labels={shops.map(s => s.label)} active={tab}
            pick={i => { setTab(i); setFilter('') }} />
          {results.length > 0 && <p className="result" role="status" aria-live="polite">{rich(results.join(' '))}</p>}
          <section className="sheet-group gear-shop" aria-label={shop.title}>
            <h3>{shop.title} · {stock.length} items</h3>
            <p className="sheet-note">Stock changes each year.</p>
            <>
              <details><summary>{shop.title.split(' ')[0]} ranks</summary>
                <div className="weapon-ranks">{WeaponRankSchema.options.map(rank =>
                  <b key={rank} data-weapon-rank={rank} className="rank-chip">{rank}</b>)}</div>
              </details>
              {ranks.length > 1 && <label>Shop rank <select data-weapon-rank={filter || undefined} value={filter}
                onChange={e => setFilter(e.target.value)}>
                <option value="">All stock</option>
                {ranks.map(rank => <option key={rank} data-weapon-rank={rank} value={rank}>{rank}</option>)}
              </select></label>}
            </>
            {!life.guild && <p className="sheet-note">Join a guild to buy rank F equipment.</p>}
            {display.map(item => {
              const offer = offers.get(item.id)
              const label = offer?.label ?? `${item.name} (${price(life,item,content,world)} gold)`
              return <button key={item.id} className="choice" disabled={busy || !offer?.enabled}
                onClick={() => offer && onAct(offer.action)}>
                {gearLabel(item, label)}
                {offer?.reason && <span className="reason">{offer.reason}</span>}
              </button>
            })}
            <details><summary>Prices</summary><Ledger caption="Shop prices" rows={stock.map(item =>
              [item.name, <span data-weapon-rank={gearRank(item)}>{rich(price(life,item,content,world)+' gold')}</span>])}/></details>
          </section>
          {!slot && inventory.length > 0 && <><h3>Inventory</h3>{rows}</>}

        </>
      }
    />
  )
}
