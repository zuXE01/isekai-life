import {rich} from './Rich'
import { useState } from 'react'
import type { Item } from '../../engine/types'

const directories: Partial<Record<Item['slot'], string>> = {
  weapon: 'weapons', armor: 'equipment', accessory: 'equipment', consumable: 'potions', vial: 'potions',
}

export function SupplyLabel({item, label}: {item?: Item, label: string}) {
  if (item?.slot !== 'consumable' && item?.slot !== 'vial') return rich(label)
  return <span className="supply-label"><ItemIcon id={item.id} slot={item.slot}/>{rich(label)}</span>
}

export default function ItemIcon({id,slot}:{id:string,slot?:Item['slot']}) {
  const [failed,setFailed]=useState('')
  const directory = slot && directories[slot]
  if(directory && failed!==id && /^[a-z0-9_]+$/.test(id)){
    return <img src={import.meta.env.BASE_URL+'art/icons/'+directory+'/'+id+'.png'} alt="" width={32} height={32} onError={()=>setFailed(id)}/>
  }
  return <span role="img" aria-label={id+' icon placeholder'} className="portrait">?</span>
}
