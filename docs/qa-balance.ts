import {loadContent} from '../src/content/index'
import {simulateLives} from '../tools/sim'
import {targets,checkTargets} from '../tools/balance'
import {serialize,deserialize} from '../src/platform/save'
const c=loadContent()
let invalid=0, checked=0,inn=0
const r=simulateLives(10000,2026,c,{onFinish(g){
  checked++
  if(g.endingId==='tavern_keeper')inn++
  const restored=deserialize(serialize(g))
  if(!restored || restored.endingId!==g.endingId || restored.life.id!==g.life.id) invalid++
}})
const t=targets(r)
console.log(JSON.stringify({seed:2026,checked,invalid,inn,targets:t,failures:checkTargets(t),unseen:r.neverSeen,evolution:r.evolution},null,2))
