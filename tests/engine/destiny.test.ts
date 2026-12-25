import {it,expect} from 'vitest'
import {loadContent} from '../../src/content'
import {classes,routes,masters} from '../../src/content/destiny'
import {newGame} from '../../src/engine/life'
import {availableActions,performAction} from '../../src/engine/actions'
import {lessonYear,director} from '../../src/engine/director'
import {advanceWorld} from '../../src/engine/world'
import {createRng} from '../../src/engine/rng'
import {resolveChoice} from '../../src/engine/resolve'
import {serialize,deserialize} from '../../src/platform/save'
import {advanceYear} from '../../src/engine/year'
import {higherCallings} from '../../src/engine/ascension'
import {combatPower} from '../../src/engine/combat'
const c=loadContent()
function player(){
 const g=newGame(83,c,undefined,'human')
 Object.assign(g.life,{age:25,gold:30000,actionPoints:10,focusJob:'swordsman',jobs:[{jobId:'swordsman',level:1}]})
 return g
}
it('offers a sword teacher for practice, earlier after setbacks and never twice',()=>{
 const g=player()
 g.life.weaponPractice={sword:{drills:6,fights:0}}
 expect(director(g.life,c)).toBeUndefined()
 g.life.flags.lost_duels=2
 expect(advanceYear(g,c).pending).toContain('visit_lesson_kael')
 g.pending=['visit_lesson_kael']
 const declined=resolveChoice(g,c,3).state
 expect(director(declined.life,c)).toBeUndefined()
})
it.each(masters)('teaches $art only after three years and survives reload',m=>{
 const g=player()
 g.pending=['visit_'+m.id]
 const accepted=resolveChoice(g,c,0).state
 const two=lessonYear(accepted.life,c,2).life
 expect(two.skills.some(s=>s.skillId===m.id)).toBe(false)
 const saved=deserialize(serialize({...accepted,life:two}))!
 const done=lessonYear(saved.life,c,1).life
 expect(done.skills.filter(s=>s.skillId===m.id)).toHaveLength(1)
 expect(done.flags.apprentice).toBe(false)
 expect(done.jobs[0].level).toBeGreaterThan(1)
})
it.each(routes)('connects $name to $apex',r=>{
 const g=player()
 g.life.jobs=[{jobId:r.job,level:8}]
 g.life.focusJob=r.job
 g.life.path={pathId:r.id,step:0,digestion:99}
 expect(higherCallings(g.life,c).find(x=>x.id===r.skill)?.ready).toBe(false)
 g.life.path.digestion=100
 const ascended=performAction(g,c,{type:'transcend',id:r.skill}).state
 expect(ascended.life.skills.some(s=>s.skillId===r.skill)).toBe(true)
 expect(availableActions(ascended,c).some(o=>o.action.type==='transcend')).toBe(false)
})
it('banks class XP while working and preserves the profession',()=>{
 const g=player()
 Object.assign(g.life,{focusJob:'smith',xp:77,career:{version:1,combat:'swordmaster',profession:'smith',bank:{}},jobs:[{jobId:'smith',level:2},{jobId:'swordmaster',level:1}]})
 const plain=combatPower(g.life,c)
 g.life.path={pathId:'blade_sovereign',step:9,digestion:0}
 const trained=lessonYear(g.life,c,1).life
 expect(trained.xp).toBe(77)
 expect(trained.career?.bank.swordmaster).toBe(34)
 expect(combatPower(trained,c)).toBe(plain+7)
})
it('opens and closes the temporary dungeon and records history',()=>{
 const g=player(),rng=createRng(912)
 const five=advanceWorld(g,c,rng,5)
 const open=availableActions(five,c).filter(o=>o.action.type==='dive'&&o.action.dungeon.startsWith('rift_'))
 expect(open).toHaveLength(1)
 const ten=advanceWorld(five,c,rng,5)
 expect(availableActions(ten,c).some(o=>o.action.type==='dive'&&o.action.dungeon.startsWith('rift_'))).toBe(false)
 expect(deserialize(serialize(ten))?.world.history).toEqual(ten.world.history)
})
it('preserves AP for purchases and rejects wasted practice',()=>{
 const g=player()
 g.life.actionPoints=0
 g.life.stats.str=100
 g.life.standing[g.life.kingdom]=100
 const property=c.properties.find(p=>p.kingdom===g.life.kingdom&&!p.minClass)!
 const owner=performAction(g,c,{type:'buy_property',property:property.id}).state
 const merchant=performAction(owner,c,{type:'start_business',business:'tavern'}).state
 expect(merchant.life.actionPoints).toBe(0)
 expect(merchant.life.gold).toBeLessThan(owner.life.gold)
 g.life.actionPoints=2
 expect(()=>performAction(g,c,{type:'train_stat',stat:'str'})).toThrow(/Maximum/)
})
it('creates innate casters and validates the new classes',()=>{
 expect(classes).toHaveLength(17)
 for(const race of ['slime','elf'])expect(newGame(1,c,undefined,race).life.magic.awakened).toBe(true)
})
