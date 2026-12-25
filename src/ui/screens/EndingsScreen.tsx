import type { Content } from '../../engine/types'
import type { Crest } from '../../schemas/heraldry'
import ShieldView from '../heraldry/ShieldView'

export default function EndingsScreen({content,unlocked,crests={}}:{
  content:Content,unlocked:string[],crests?:Record<string,Crest>
}){
  return <><h1>Endings</h1>
    <p>{content.endings.filter(e=>unlocked.includes(e.id)).length} of {content.endings.length} endings</p>
    {content.endings.map(e=>unlocked.includes(e.id)?
      <article key={e.id} className="arm-row">
        <ShieldView scale={2} arms={crests[e.id]??{division:'plain',field:'azure',charges:[{id:'star',tincture:'or',place:0}]}}/>
        <div><h2>{e.title}</h2><p>{e.text.replaceAll('{spouse}','your spouse')}</p></div>
      </article>:
      <p key={e.id} className="arm-row"><ShieldView scale={2} arms={{field:'sable',division:'plain',charges:[]}}/>Locked</p>
    )}
  </>
}
