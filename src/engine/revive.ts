import { STEADY_SANITY } from './paths'
import type { GameState } from './types'

const permanent=new Set(['the_hero_who_answered','the_demon_sovereign','the_saint_of_small_mercies'])
export function canRevive({life,endingId}:GameState){
  return !life.alive && !life.flags.revived && life.deathCause!=='old_age' &&
    life.deathCause!=='ascension' && life.deathCause!=='the_door' && life.deathCause!=='departed' && !permanent.has(endingId??'') && !(life.flags.heir && life.age===0)
}

// Called with the pre-settlement state so no holdings or prior endings are lost.
export function reviveLife(state:GameState):GameState {
  if(!canRevive(state) || state.endingId) throw Error('Life cannot be revived')
  const {life}=state
  return {...state,endingId:undefined,pending:[],chains:[],life:{
    ...life,alive:true,finalMoment:undefined,health:30,deathCause:undefined,epitaph:undefined,dive:undefined,
    ...(life.deathCause==='lost_control'?{sanity:STEADY_SANITY}:{}),
    flags:{...life.flags,revived:true},
    log:[...life.log,{age:life.age,text:'You woke, gasping. The goddess looked away, just this once.'}],
  }}
}
