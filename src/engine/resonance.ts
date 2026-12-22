import type { Life,Content } from './types'

export function combinations(l:Life){
  const rank=(id:string)=>l.mastery[id]?.rank??0
  const sword=l.weaponPractice?.sword
  const field=l.growth?.magic?.field??0
  const routes:[string,string,boolean][]=[
    ['firestorm','Flame and Gale at rank 2 · four field spells',rank('flame')>=2 && rank('gale')>=2 && field>=4],
    ['lightning_blade','Sword rank C · two field spells · Gale rank 2',!!sword && sword.fights+sword.drills>=12 && rank('gale')>=2 && field>=2],
    ['iron_tide','Tide and Stone at rank 2 · four study sessions',rank('tide')>=2 && rank('stone')>=2 && (l.growth?.magic?.study??0)>=4]
  ]
  return routes.map(([id,hint,ready])=>({id,hint,ready,learned:l.skills.some(s=>s.skillId===id)}))
}
export function learnCombination(life:Life,c:Content){
  const route=combinations(life).find(r=>r.ready&&!r.learned)
  const skill=route&&c.skills.find(s=>s.id===route.id)
  if(!skill || !life.magic.awakened || !life.alive)return life
  const text='Combined technique · '+skill.name+'. '+skill.text
  return {...life,skills:[...life.skills,{skillId:skill.id,tier:skill.tier}],
    log:[...life.log,{age:life.age,text}],breakthroughs:[...(life.breakthroughs??[]),{age:life.age,text}].slice(-8)}
}
