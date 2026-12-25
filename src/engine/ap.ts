import type {Life} from './types'
import {hasSkill} from './skills'

export const routineLabels = {
  str:'Strength', mag:'Magic', cha:'Charm', luk:'Luck', train_mana:'Mana',
  theory:'Magic theory', study:'Enrolled school', weapon_drill:'Equipped weapon',
  train_class:'Current class', talk:'Socialize', rest:'Rest'
}
export type Routine = keyof typeof routineLabels
export function baseAP(age:number){
  return age<5 ? 3 : age<13 ? 5 : age<18 ? 7 : age<60 ? 10 : 8
}
/** The budget waiting after a tap of this many years, if every year spends what was planned. */
export function forecast(life:Life,years:number,planned:number){
  let next=budget(life)
  for(let i=2;i<=years;i++) next=budget({...life,actionPoints:Math.max(0,next.total-planned)},life.age+i)
  return next
}
export function budget(life:Life,age=life.age+1){
  const base=baseAP(age)
  const stamina=Number(life.health>=90 && life.stats.str>=60)
  const skill=Number(hasSkill(life,'iron_body') || hasSkill(life,'second_wind'))
  const blessing=Number(life.goddess.favour>=20)
  const ascension=life.flags.higher_calling || life.flags.ascended_hero || life.flags.demon_sovereign || life.flags.saint ? 2 : 0
  const bonus=Math.min(15-base,stamina+skill+blessing+ascension+Number(hasSkill(life,'lesson_chrona')))
  const carry=Math.min(3,life.actionPoints,15-base-bonus)
  return {base,bonus,carry,total:base+bonus+carry}
}
