import { useState } from 'react'
import type { Life } from '../../engine/types'
import {counts,face,features} from '../../engine/appearance'
import Portrait from './Portrait'

export default function AppearanceEditor({life,save,busy}:{life:Life,save:(a:number[])=>void,busy:boolean}){
  const original=life.appearance??face(life.id)
  const [draft,set]=useState(original)
  function move(i:number,n:number){
    const next=draft.slice()
    next[i]=(next[i]+n+counts[i])%counts[i]
    set(next)
  }
  return <details className="look-editor"><summary>Customize portrait</summary>
    <Portrait race={life.raceId} sex={life.sex} size={96} look={draft} age={life.age}/>
    {features.map((name,i)=>life.raceId==='slime' && (i===5||i===6)?null:<div key={name} className="look-row">
      <button aria-label={'Previous '+name} onClick={()=>move(i,-1)}>‹</button>
      <span>{name} · {draft[i]+1}/{counts[i]}</span>
      <button aria-label={'Next '+name} onClick={()=>move(i,1)}>›</button>
    </div>)}
    <div className="look-row"><button onClick={()=>set(face(String(Math.random())))}>Randomize</button>
      <button onClick={()=>set(original)}>Reset</button>
      <button disabled={busy||draft.every((n,i)=>n===original[i])} onClick={()=>save(draft)}>Apply</button></div>
    <p>Free · No action points</p>
  </details>
}
