import {chooseAvailable, type Action} from './actions'
import {budget, routineLabels, type Routine} from './ap'
import {roles} from './career'
import {withWage} from './vocation'
import {adjustGold,hasSkill} from './skills'
import {schoolYears} from './training'
import type {Content,GameState,Life} from './types'

function matches(key:Routine,a:Action,l:Life){
  if(a.type==='train_stat') return a.stat===key && l.stats[a.stat]<100
  if(a.type!==key)return false
  if(a.type==='train_mana')return l.manaMax<999
  if(a.type==='study')return a.school===l.enrollment
  if(a.type==='rest')return l.health<100 || l.happiness<100
  if(a.type==='talk')return l.people.some(p=>p.id===a.person && p.affinity<100)
  return true
}
export function annual(state:GameState,c:Content,years:number){
  let current=state
  const logs:string[]=[]
  const job=roles(state.life,c).profession
  const employment=state.life.jobs.find(j=>j.jobId===job)
  const pay=employment?adjustGold(state.life,withWage(state.life,6+2*employment.level+(hasSkill(state.life,'divine_merchant')?25:0)))*years:0
  const routine=state.life.routine??[]
  let spent=0
  const skipped=new Set<string>()
  for(let i=1;i<=years;i++){
    const age=state.life.age+i
    const before=current.life
    const {total}=budget(before,age)
    const study=schoolYears(before,c,routine.length ? 1 : i===1 ? years : 0)
    logs.push(...study.logs)
    current={...current,life:{...study.life,age,annualAP:total,actionPoints:total,mana:before.manaMax}}
    if(!routine.length)continue
    for(const key of routine){
      if(current.pending.length || !current.life.alive)break
      const result=chooseAvailable(current,c,list=>list.find(o=>matches(key,o.action,current.life)))
      if(!result){skipped.add(routineLabels[key]);continue}
      current=result.state
    }
    spent+=total-current.life.actionPoints
  }
  if(pay) logs.push('Salary · +'+pay+' gold for '+years+' year'+(years===1?'':'s')+'.')
  if(routine.length)logs.push('Routine · '+spent+' AP over '+years+' year'+(years===1?'':'s')+
    (skipped.size?' · Skipped when unavailable: '+[...skipped].join(', '):''))
  return {current:{...current,life:{...current.life,gold:current.life.gold+pay}},logs}
}
