import type { Content, GameState } from '../../engine/types'
import {rich} from './Rich'
import Threads from './Threads'
import NewsStrip from './NewsStrip'

export default function Chronicle({game,content}:{game:GameState,content:Content}) {
  const {life}=game
  return <section className="chronicle" aria-label="Chronicle">
    <h2>Chronicle</h2>
    <div className="log" tabIndex={0} key={life.age}>
      <Threads life={life} content={content}/>
      <NewsStrip news={game.news}/>
      <ol>{life.log.slice().sort((a,b)=>b.age-a.age).map((entry,index)=>
        <li key={index}><span className="log-age">{entry.age}</span><span>{rich(entry.text)}</span></li>
      )}</ol>
    </div>
  </section>
}
