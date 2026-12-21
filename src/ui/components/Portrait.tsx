import { useState } from 'react'

const races=['human','elf','dwarf','wolfkin','catkin','slime','goblin']
export default function Portrait({race,sex,size=48}:{race:string,sex:'m'|'f',size?:48|96}) {
  const [missing,setMissing]=useState('')
  const id=race+'_'+sex
  if(races.includes(race) && missing!==id) return <img className="kin-portrait" alt={race+' portrait'}
    src={import.meta.env.BASE_URL+'art/portraits/'+id+'.png'} width={size} height={size} onError={()=>setMissing(id)}/>
  return <span role="img" className="portrait" aria-label={race+' '+sex+' portrait placeholder'}>?</span>
}
