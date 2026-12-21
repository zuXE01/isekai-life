import { createRoot } from 'react-dom/client'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import LifeScreen from '../../src/ui/screens/LifeScreen'
import '../../src/ui/base.css'
import './dashboard.css'

const content = loadContent()
const game = newGame(1,content)
game.pending = []
game.bloodline.name = 'Vale'
Object.assign(game.life,{
  name:'Mira', age:30, raceId:'human', class:'commoner',
  jobs:[{jobId:'swordsman',level:7}],
  guild:{guildId:content.guilds[0].id,rank:'C',reputation:820},
  actionPoints:2, mana:24, manaMax:45,
  log:[
    'My sister sent a bag of apple seeds and no letter.',
    'The bailiff gave me until the first frost.',
    'I paid off the last of the orchard debt.',
    'I made rank C. Mother wore my badge all the way home.',
    'At dawn my rival left a whetstone on the step. My initials were still on it.',
  ].map((text,i)=>({age:26+i,text}))
})
game.life.magic.awakened = true
function Sample({width,height}:{width:number,height:number}) {
  return <section style={{width,height}}>
    <div className="sample-label">{width} × {height} · Layout preview</div>
    <LifeScreen game={game} content={content} onAct={()=>{}} onChoose={()=>{}} onAgeUp={()=>{}}/>
  </section>
}
createRoot(document.getElementById('root')!).render(<><Sample width={375} height={812}/><Sample width={430} height={932}/></>)
