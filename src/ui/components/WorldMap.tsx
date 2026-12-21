import type { Kingdom } from '../../engine/types'
import type { Action, ActionOption } from '../../engine/actions'

// Tile centres on the approved 160 by 100 map.
const castles:Record<string,[number,number]>={
  verdane:[72,49], ashmoor:[32,31], highvale:[91,22],
  sunreach:[82,77], thornwick:[119,46], mistral_coast:[137,75],
}

export default function WorldMap({kingdoms,current,options,onAct,busy}:{
  kingdoms:Kingdom[], current:string, options:ActionOption[], onAct:(a:Action)=>void, busy?:boolean
}) {
  return <nav className="kingdom-map" aria-label="Kingdom travel">
    <img src={import.meta.env.BASE_URL+'art/world/map.png'} alt="" width="160" height="100"/>
    {kingdoms.map(k=>{
      const location=castles[k.id]
      if(!location) return null
      const [x,y]=location
      const trip=options.find(o=>o.action.type==='travel' && o.action.kingdom===k.id)
      const here=k.id===current
      return <button key={k.id} aria-label={k.name} style={{left:x/1.6+'%',top:y+'%'}} aria-current={here?'location':undefined} disabled={busy||here||!trip?.enabled}
        title={here?'You are here':trip?.reason} onClick={()=>trip && onAct(trip.action)}>
        <span>{k.name.replace(/^the /,'').replace('Mistral Coast','Mistral')}</span>
      </button>
    })}
  </nav>
}
