import {loadContent} from '../src/content'
import {simulateLives} from '../tools/sim'
import {targets,checkTargets} from '../tools/balance'
import {serialize,deserialize} from '../src/platform/save'
import {routes,masters} from '../src/content/destiny'
const c=loadContent()
const stats={lives:0,invalidSaves:0,teacherVisits:0,graduates:0,distinctTeachers:new Set<string>(),worldHistories:0,newPaths:0}
const sample=Number(process.argv[2]??500)
const seed=2026
const sim=simulateLives(sample,seed,c,{onFinish(game){
  const saved=serialize(game),restored=deserialize(saved)
  stats.lives++
  if(!restored || restored.life.id!==game.life.id || restored.endingId!==game.endingId ||
    restored.world.history?.length!==game.world.history?.length)stats.invalidSaves++
  if(game.world.history?.length)stats.worldHistories++
  const teachers=masters.filter(m=>game.life.flags['met_'+m.id])
  if(teachers.length)stats.teacherVisits++
  for(const m of teachers)stats.distinctTeachers.add(m.name)
  if(game.life.skills.some(s=>s.skillId.startsWith('lesson_')))stats.graduates++
  if(routes.some(r=>game.life.path?.pathId===r.id))stats.newPaths++
}})
const measured=targets(sim)
console.log(JSON.stringify({seed,...stats,distinctTeachers:[...stats.distinctTeachers],deathCauses:sim.deathCauses,common:Object.entries(sim.eventLives).sort((a,b)=>b[1]-a[1]).slice(0,14),targets:measured,misses:checkTargets(measured),unseen:sim.neverSeen},null,2))
