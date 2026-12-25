import { equippedItem } from './gear'
import type { Content, Life } from './types'

export const arts: Record<string,string[]> = {
  sword:['Basic Slash','Flash Cut','Cleave','Sword Aura'],
  greatsword:['High Guard','Riposte','Mountain Breaker','Titan Fall'],
  dagger:['Quick Draw','Feint','Shadow Fang','Vanishing Edge'],
  spear:['Long Thrust','Sweep','Sky Pierce','Dragon Descent'],
  axe:['Hook','Split Guard','Rend','War Cry'],
  hammer:['Brace','Stagger','Crush','Earthshaker'],
  bow:['Draw','Pinning Shot','Volley','Horizon Shot'],
  crossbow:['Windlass','Quick Load','Piercing Bolt','Siegebreaker'],
  staff:['Ward','Deflection','Starfall','Astral Crown'],
  wand:['Focus','Twin Cast','Arc Bolt','Prism Lance'],
  grimoire:['Open Seal','Silent Rune','Hex','Final Verse'],
  gauntlets:['Jab','Parry','Iron Fist','Heavenly Palm'],
  scythe:['Harvest','Reversal','Reap','Moon Arc'],
  whip:['Crack','Bind','Lash','Thunder Coil'],
}
export const grades=['F','E','D','C','B','A','S','SS','SSS']
export const milestones=[0,3,7,12,18,26,36,50,70]
export function weaponStyle(life:Life,content:Content,type=equippedItem(life,'weapon',content)?.weaponType as string|undefined){
  if(!type || !arts[type]) return
  const {drills,fights}=life.weaponPractice?.[type]??{drills:0,fights:0}
  const points=drills+fights
  const level=milestones.filter(m=>m<=points).length-1
  const branch=drills>=fights?1:2
  const name=arts[type][level>=6?3:level>=3?branch:0]
  return {type,drills,fights,points,level,branch,name,grade:grades[level],next:milestones[level+1]}
}
export function practiceWeapon(life:Life,content:Content,drill:boolean){
  const w=weaponStyle(life,content)
  if(!w || !life.alive || w.level===8)return life
  const {type,drills,fights}=w
  return {...life,weaponPractice:{...life.weaponPractice,[type]:{drills:drills+Number(drill),fights:fights+Number(!drill)}}}
}
export function weaponBonus(life:Life,content:Content,context?:string){
  const w=weaponStyle(life,content)
  if(!w)return 0
  return w.level+Number(w.level>=3 && (w.level>=6 ? !!context : context===(w.branch===1?'duel':'expedition')))
}
