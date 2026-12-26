import {rich} from './Rich'
import { Fragment, useState } from 'react'
import type { Item } from '../../engine/types'

const directories: Partial<Record<Item['slot'], string>> = {
  weapon: 'weapons', armor: 'equipment', accessory: 'equipment', consumable: 'potions', vial: 'potions', material: 'materials',
}

export function SupplyLabel({item, label}: {item?: Item, label: string}) {
  if (item?.slot !== 'consumable' && item?.slot !== 'vial' && item?.slot !== 'material') return rich(label)
  return <span className="supply-label"><ItemIcon id={item.id} slot={item.slot}/>{rich(label)}</span>
}

/** What a recipe needs, each with its icon. */
export function Ingredients({ids, items}: {ids: string[], items: Item[]}) {
  return <span className="ingredients">{ids.map((id, i) => {
    const item = items.find(entry => entry.id === id)
    return <Fragment key={id}>{i > 0 && ', '}<span className="ingredient"><ItemIcon id={id} slot={item?.slot}/>{item?.name ?? id}</span></Fragment>
  })}</span>
}

export default function ItemIcon({id,slot}:{id:string,slot?:Item['slot']}) {
  const [failed,setFailed]=useState('')
  const directory = slot && directories[slot]
  if(directory && failed!==id && /^[a-z0-9_]+$/.test(id)){
    return <img src={import.meta.env.BASE_URL+'art/icons/'+directory+'/'+id+'.png'} alt="" width={32} height={32} onError={()=>setFailed(id)}/>
  }
  return <span role="img" aria-label={id+' icon placeholder'} className="portrait">?</span>
}
