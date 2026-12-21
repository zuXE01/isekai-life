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
slots.write(1,adult)
const dead=newGame(42,content)
Object.assign(dead.life,{alive:false,age:69,deathCause:'illness'})
slots.write(2,dead)
if(location.search.includes('large')) slots.setMeta({...slots.meta(),settings:{largeText:true,reducedMotion:true}})
createRoot(document.getElementById('root')!).render(<Library slots={slots} content={content}/>)
