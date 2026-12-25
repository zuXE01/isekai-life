import {eligibleEvents} from '../src/engine/events'
import {loadContent} from '../src/content/index'
import {newGame} from '../src/engine/life'
import {resolveChoice} from '../src/engine/resolve'
import {pickEnding} from '../src/engine/death'
import {choiceBlockReason} from '../src/engine/conditions'
import {availableActions} from '../src/engine/actions'
import {serialize,deserialize} from '../src/platform/save'
const c=loadContent()
const g=newGame(42,c)
g.life.age=30
g.pending=[]
g.life.gold=0
console.log('Eligible at 0 gold',eligibleEvents(g,c).some(e=>e.id==='adult_inn_for_sale'))
g.pending=['adult_inn_for_sale']
for(const gold of [0,1,99,100,120]){
 g.life.gold=gold
 const reason=choiceBlockReason(g.life,c.eventsById.get('adult_inn_for_sale')!.choices[0],c)
 if(reason){console.log(gold,reason);continue}
 const result=resolveChoice(g,c,0).state
 const saved=deserialize(serialize(result))!
 console.log(gold,saved.life.gold,saved.life.flags.owns_inn,pickEnding({...saved.life,alive:false,deathCause:'dungeon'},c).id)
}
g.life.gold=0
for(const e of c.events)for(const ch of e.choices){
 const cost=ch.outcomes?.[0]?.effects.gold
 if(cost && cost<0 && /buy|pay|hire|purchase|rent/i.test(ch.label)&&!choiceBlockReason(g.life,ch,c))console.log(e.id,ch.label,cost,e.requires?.minGold)
}
g.pending=[]
g.life.jobs=[{jobId:'bard',level:15},{jobId:'swordsman',level:3}]
g.life.focusJob='bard'
g.life.career={version:1,profession:'bard',combat:'swordsman',bank:{}}
console.log(availableActions(g,c).filter(o=>['level_job','train_class'].includes(o.action.type)))

const youth=c.events.filter(e=>e.ageRange[1]<=15 && e.requires?.race?.length)
for(const pool of [c.events,youth])console.log('total, single option, single option without once',pool.length,pool.filter(e=>e.choices.length===1).length,pool.filter(e=>e.choices.length===1&&!e.once).length)

import {performAction} from '../src/engine/actions'
for(let seed=1;seed<=100;seed++){
 const state=newGame(seed,c)
 state.pending=[]
 Object.assign(state.life,{age:30,kingdom:'verdane',guild:{guildId:'adventurers',rank:'F',reputation:0},health:1,actionPoints:3})
 const dive=availableActions(state,c).find(o=>o.enabled&&o.action.type==='dive'&&o.action.dungeon==='mossgrave_hollow')
 if(!dive)continue
 const result=performAction(state,c,dive.action)
 if(result.state.life.alive)continue
 console.log('First dive',seed,result.logs,result.state.life.deathCause,pickEnding(result.state.life,c,result.state).text)
 break
}
