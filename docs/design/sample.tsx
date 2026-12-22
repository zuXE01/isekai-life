import { createRoot } from 'react-dom/client'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { createSlots } from '../../src/platform/slots'
import Library from '../../src/ui/Library'

const content=loadContent()
const data=new Map<string,string>()
const slots=createSlots({
  getItem:k=>data.get(k)??null,
  setItem:(k,v)=>{data.set(k,v)},
  removeItem:k=>{data.delete(k)},
})
const adult=newGame(17,content)
adult.life.age=26
adult.life.gold=550
adult.life.jobs=[{jobId:'mage',level:4}]
adult.life.focusJob='mage'
adult.pending=[]
if (location.search.includes('school')) {
  const l=adult.life
  l.magic={awakened:true,knownSchools:['flame','tide'],awakenRolls:0}
  l.mastery={flame:{rank:1,progress:90},tide:{rank:1,progress:0}}
  l.mana=l.manaMax=30
  l.techniques=['flame_ember_spark','tide_water_bead']
  l.jobs.push({jobId:'smith',level:1})
  l.career={version:1,combat:'mage',profession:'smith',bank:{}}
  l.standing[l.kingdom]=location.search.includes('large')?20:40
  l.growth={magic:{source:'flame',branch:'field',stage:0,field:3,study:0}}
}
slots.write(1,adult)
const dead=newGame(42,content)
Object.assign(dead.life,{alive:false,age:69,deathCause:'illness'})
slots.write(2,dead)
if(location.search.includes('large')) slots.setMeta({...slots.meta(),settings:{largeText:true,reducedMotion:true}})
createRoot(document.getElementById('root')!).render(<Library slots={slots} content={content}/>)
