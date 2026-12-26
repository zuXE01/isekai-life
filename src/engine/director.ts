import {finalForms,masters,routes} from '../content/destiny'
import {focusRole,roles} from './career'
import {pathStep} from './paths'
import {characterLevel,gainXp} from './effects'
import {levelCap,traitsOf} from './vocation'
import {adjustGold} from './skills'
import type {Life,Content,GameEvent,GameState} from './types'

// Martial schools teach a way of fighting, so any master of a fitting weapon may come.
const schoolWeapons:Record<string,string[]>={
  tempest_school:['greatsword','axe','gauntlets'],
  still_water_school:['sword','spear','hammer'],
  serpent_school:['dagger','whip','scythe'],
}

/** Two school ranks are worth about ten weapon practices. */
function schoolScore(l:Life,id:string){
  const m=l.mastery[id]
  return m?m.rank*5+Math.floor(m.progress/20):0
}

export function director(l:Life,c:Content){
  if(l.age<10 || l.flags.apprentice || l.age-Number(l.flags.last_teacher??-10)<4)return
  if(!l.weaponPractice&&!Object.keys(l.mastery).length)return
  const candidates=masters.flatMap(m=>{
    if(l.flags['met_'+m.id] || l.skills.some(s=>s.skillId===m.id))return []
    const w=l.weaponPractice?.[m.discipline]
    const martial=Object.keys(schoolWeapons).filter(id=>schoolWeapons[id].includes(m.discipline)).map(id=>schoolScore(l,id))
    const score=(w?w.drills+w.fights:0)+(l.magic.awakened?schoolScore(l,m.discipline):0)+Math.max(0,...martial)
    if(!score)return []
    const setback=Number(l.flags.lost_duels??0)
    const need=score+Math.min(6,setback*2)
    return need>=10 && c.eventsById.has('visit_'+m.id)?[{id:'visit_'+m.id,need}]:[]
  })
  return candidates.sort((a,b)=>b.need-a.need)[0]?.id
}

export function lessonYear(life:Life,c:Content,years:number){
  const logs:string[]=[]
  let l=life
  const active=roles(l,c).combat
  const route=routes.find(r=>r.id===l.path?.pathId)
  const mentor=l.flags.apprentice&&masters.find(m=>l.flags['study_'+m.id])
  const flags={...l.flags}
  let bonus=0
  if(mentor){
    const elapsed=Number(flags.apprentice_years??0)
    const count=Math.min(years,mentor.years-elapsed)
    bonus=count*35
    flags.apprentice_years=elapsed+count
    logs.push(mentor.name+' taught you for '+count+' year'+(count===1?'':'s')+'.')
    if(elapsed+count>=mentor.years){
      flags['study_'+mentor.id]=false
      flags.apprentice=false
      flags.apprentice_years=0
      const skill=c.skills.find(s=>s.id===mentor.id)!
      if(!l.skills.some(s=>s.skillId===skill.id)){
        l={...l,skills:[...l.skills,{skillId:skill.id,tier:skill.tier}]}
        logs.push('“Now teach me something,” '+mentor.name+' says. You learned '+mentor.art+'.')
      }
    }
  }
  const gift=finalForms.find(f=>f.id===l.path?.pathId&&l.skills.some(s=>s.skillId===f.skill))?.gift
  if(l.skills.some(s=>s.skillId==='lesson_nerissa'))l={...l,health:Math.min(100,l.health+4*years)}
  if(gift==='trade'){const pay=adjustGold(l,40*years);l={...l,gold:l.gold+pay};logs.push((l.path?.pathId==='gambler'?'The dice owed you ':'Your trade network paid ')+pay+' gold.')}
  if(gift==='health')l={...l,health:Math.min(100,l.health+8*years)}
  const own=traitsOf(l)
  const span=c.races.find(r=>r.id===l.raceId)?.lifespan||250
  if(own.heal && l.age<span*0.75)l={...l,health:Math.min(100,l.health+own.heal*years)}
  if(own.joy)l={...l,happiness:Math.min(100,l.happiness+own.joy*years)}
  if(own.gold){const pay=adjustGold(l,own.gold*years);l={...l,gold:l.gold+pay};logs.push('Your class earned '+pay+' gold.')}
  const id=active??(bonus?l.focusJob:undefined)
  const job=c.jobs.find(j=>j.id===id)
  const level=l.jobs.find(j=>j.jobId===id)?.level
  if(id && job && level!==undefined && level<levelCap(l,id,c) && characterLevel(l)<100){
    const rate=(l.raceId==='human'?24:20)+(route&&(active===route.job||l.vocation?.line.includes(route.job))?10:0)
    const old=l.focusJob
    const result=gainXp(focusRole(l,c,id),rate*years+bonus,c)
    l=old && old!==id?focusRole(result.life,c,old):result.life
    logs.push(job.name+' · +'+result.earned+' XP from yearly practice.',...result.logs)
  }
  return {life:{...l,flags},logs}
}

export function teacherChoice(l:Life,event:string){
  const m=masters.find(m=>'visit_'+m.id===event)
  if(!m)return l
  return {...l,flags:{...l.flags,last_teacher:l.age,['met_'+m.id]:true,['met_age_'+m.id]:l.age,lost_duels:0}}
}

/** How strongly a random card suits this life. The strongest single reason counts. */
export function storyWeight(state:GameState,c:Content,event:Pick<GameEvent,'tags'|'requires'>){
  const l=state.life
  const has=(tags:string[])=>event.tags?.some(t=>tags.includes(t))
  if(Number(l.flags.lost_duels??0)>=2 && has(['training']))return 3
  // The same tags digest the step, so a favoured card is one that moves the pathway forward.
  if(l.path && l.path.digestion<100 && has(pathStep(l,c)?.roleTags??[]))return 2
  if(l.people.some(p=>p.alive&&p.affinity<25&&event.requires?.hasRole?.includes(p.role)))return 2
  if(l.businesses.length && has(['merchant','craft']))return 2
  return 1
}
