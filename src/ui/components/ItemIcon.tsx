import { useState } from 'react'
import type { Item } from '../../engine/types'

export default function ItemIcon({id,slot}:{id:string,slot?:Item['slot']}) {
  const [failed,setFailed]=useState('')
  if(slot==='weapon' && failed!==id && /^[a-z0-9_]+$/.test(id)){
    return <img src={import.meta.env.BASE_URL+'art/icons/weapons/'+id+'.png'} alt="" width={32} height={32} onError={()=>setFailed(id)}/>
  }
  return <span role="img" aria-label={id+' icon placeholder'} className="portrait">?</span>
}
