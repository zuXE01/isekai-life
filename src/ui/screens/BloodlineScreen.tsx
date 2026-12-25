import type { Content, GameState } from '../../engine/types'
import type { Crest } from '../../schemas/heraldry'
import ShieldView from '../heraldry/ShieldView'
import { armsFor, raceField } from '../heraldry/arms'

export default function BloodlineScreen({game,content}:{game:GameState,content:Content}){
  const race=(id:string)=>content.races.find(r=>r.id===id)?.name??id
  return <details>
    <summary>Family history · Generation {game.bloodline.generation}</summary>
    {game.bloodline.ancestors.map((a,i)=>{
      const ending=content.endings.find(e=>e.id===a.endingId)
      const fallback:Crest={field:raceField(a.raceId,content),division:'plain',charges:[]}
      return <div key={i} className="arm-row"><ShieldView scale={2} arms={a.crest??fallback}/>
        <p>{a.name}, {race(a.raceId)}, died at {a.age} · {ending?.title??'Unrecorded ending'}<br/>{a.epitaph}{a.lastBreakthrough && <><br/>{a.lastBreakthrough}</>}</p>
      </div>
    })}
    <div className="arm-row"><ShieldView scale={2} arms={armsFor(game.life,game.bloodline,content)}/>
      <p>{game.life.name}, {race(game.life.raceId)}, age {game.life.age} · {game.life.alive?'Current life':'Ended'}</p>
    </div>
  </details>
}
