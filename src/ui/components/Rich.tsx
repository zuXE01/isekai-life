import {useState} from 'react'
import {castUrl} from '../castArt'
import {regions} from '../../content/bestiary'
export function rich(text:string){
  const parts=text.split(/([+-]?[\d,]+ gold|threat (?:Cataclysm|Calamity|[A-FS])\b)/gi)
  return parts.length===1?text:parts.map((s,i)=>i%2===0?s:s.endsWith('gold')?<b className="money" key={i}>{s}</b>:
    <b key={i} data-weapon-rank={s.slice(7).replace('Cataclysm','World').replace('Calamity','SSS')}>{s}</b>)
}
/** A small picture for lists: the creature's own art, or a shared face for its kind without it. */
export function Monster({name,kingdom,art}:{name:string,kingdom:string,art?:string}){
  const [failed,setFailed]=useState<string>()
  if(art&&failed!==art)return <img className="kin-portrait cast-thumb" width={60} height={80} alt="" title={name} src={castUrl(art)} loading="lazy" onError={()=>setFailed(art)}/>
  const group=/bat|moth|wing|harpy/i.test(name)?'wing':/serpent|viper|dragon|asp|drake|cobra|wyrm|hydra|worm|wyvern|basilisk|naga/i.test(name)?'wyrm':
    /beetle|crab|mantis|spider|scarab|scorpion|mite|flea|widow/i.test(name)?'bug':
    /jelly|slime|slug|toad|leech/i.test(name)?'slime':/phoenix|hawk|bird|vulture|crow|finch|roc|griffin|simurgh/i.test(name)?'bird':
    /wisp|wraith|ghost|spirit|shade|devil|wight|dryad/i.test(name)?'spirit':
    /imp|giant|golem|ogre|troll|guardian|gremlin|knight|hag|yeti|king|lord/i.test(name)?'giant':'beast'
  return <img className="kin-portrait" width={48} height={48} alt="" title={name} src={import.meta.env.BASE_URL+'art/destiny/'+group+Math.max(0,regions.findIndex(r=>r.kingdom===kingdom))+'.png'}/>
}
