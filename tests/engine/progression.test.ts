import {describe,expect,it} from 'vitest'
import {loadContent} from '../../src/content'
import {newGame} from '../../src/engine/life'
import {availableActions,performAction,type Action} from '../../src/engine/actions'
import {schoolYears} from '../../src/engine/training'
import {hasSkill} from '../../src/engine/skills'
import {resolveChoice} from '../../src/engine/resolve'
import {serialize,deserialize} from '../../src/platform/save'
import {weaponStyle,practiceWeapon,arts} from '../../src/engine/weapons'
import {createRng} from '../../src/engine/rng'
import {combatPower} from '../../src/engine/combat'
import {higherCallings} from '../../src/engine/ascension'

import {face,inheritedFace,counts} from '../../src/engine/appearance'
const c=loadContent()
function student(){
  const g=newGame(42,c)
  g.pending=[]
  Object.assign(g.life,{age:25,actionPoints:3,gold:100000,magic:{awakened:true,knownSchools:['flame','tide'],awakenRolls:1}})
  g.life.stats.mag=100
  return g
}
describe('Powers and progression',()=>{
  it('keeps appearance through saving, supports inheritance and rejects invalid presets',()=>{
    const g=student()
    g.life.actionPoints=0
    const look=face('parent')
    const child=inheritedFace('child',look)
    expect(look).toEqual(face('parent'))
    for(const i of [0,2,5]) expect(child[i]).toBe(look[i])
    const edited=performAction(g,c,{type:'customize',look}).state
    expect(deserialize(serialize(edited))!.life.appearance).toEqual(look)
    expect(()=>performAction(g,c,{type:'customize',look:counts})).toThrow('Unavailable appearance')
  })
  it('requires a choice, locks the other school and releases it on graduation',()=>{
    let g=student()
    expect(schoolYears(g.life,c,10).life.mastery).toEqual(g.life.mastery)
    g=performAction(g,c,{type:'enroll',school:'flame'}).state
    expect(g.life.actionPoints).toBe(3)
    g.life=schoolYears(g.life,c,1).life
    expect(g.life.mastery.flame.progress).toBe(10)
    expect(g.life.mastery.tide).toBeUndefined()
    g=deserialize(serialize(g))!
    expect(()=>performAction(g,c,{type:'enroll',school:'tide'})).toThrow(/Graduate/)
    expect(()=>performAction(g,c,{type:'study',school:'tide'})).toThrow()
    g.life.mastery.flame={rank:6,progress:100}
    let seed=1
    while(createRng(seed).d100()<96)seed++
    g.rngState=createRng(seed).state()
    g=performAction(g,c,{type:'trial',school:'flame'}).state
    expect(g.life.mastery.flame.rank).toBe(7)
    expect(performAction(g,c,{type:'enroll',school:'tide'}).state.life.enrollment).toBe('tide')
  })
  it('prevents dormant magic training and separates theory from Magic',()=>{
    const g=student()
    g.life.magic.awakened=false
    expect(()=>performAction(g,c,{type:'train_stat',stat:'mag'})).toThrow(/Awaken/)
    expect(()=>performAction(g,c,{type:'train_mana'})).toThrow()
    const t=performAction(g,c,{type:'theory'}).state.life
    expect(t.theory).toBe(1)
    expect(t.stats.mag).toBe(g.life.stats.mag)
  })
  it('blocks buying the inn with 99 gold and accepts exact payment',()=>{
    const g=student()
    g.pending=['adult_inn_for_sale']
    g.life.gold=99
    expect(()=>resolveChoice(g,c,0)).toThrow()
    g.life.gold=100
    expect(resolveChoice(g,c,0).state.life.gold).toBe(0)
  })
  it('keeps wages at the job cap without extra levels',()=>{
    const g=student()
    g.life.jobs=[{jobId:'bard',level:15}]
    g.life.focusJob='bard'
    const l=performAction(g,c,{type:'level_job'}).state.life
    expect(l.gold).toBeGreaterThan(g.life.gold)
    expect(l.xp).toBe(g.life.xp)
  })
  it('preserves Second Wind after evolution',()=>{
    const {life}=student()
    life.cheatSkill='second_wind'
    life.skills=[{skillId:'unending_breath',tier:'sovereign'}]
    expect(hasSkill(life,'second_wind')).toBe(true)
  })
  it.each(Object.keys(arts))('tracks %s practice independently of the item',type=>{
    const g=student()
    const gear=c.items.find(i=>i.weaponType===type)!
    g.life.inventory=[{itemId:gear.id,uid:'i1',years:0}]
    g.life.equipped.weapon='i1'
    const base=combatPower(g.life,c)
    g.life=performAction(g,c,{type:'weapon_drill'}).state.life
    for(let n=1;n<12;n++)g.life=practiceWeapon(g.life,c,false)
    expect(weaponStyle(g.life,c)?.grade).toBe('C')
    expect(combatPower(g.life,c,'expedition')).toBe(base+4)
    expect(deserialize(serialize(g))?.life.weaponPractice?.[type].fights).toBe(11)
  })
  it.each(c.paths.map(p=>p.id))('takes %s from research through step zero',id=>{
    let g=student()
    function act(a:Action){
      g.life.actionPoints=3
      g=performAction(g,c,a).state
    }
    for(let step=9;step>=0;step--){
      act({type:'research',pathId:id})
      for(const item of c.paths.find(p=>p.id===id)!.steps.find(s=>s.step===step)!.ingredients)act({type:'source_material',item})
      act({type:'brew',pathId:id})
      const uid=g.life.inventory.find(i=>i.arcane?.step===step)!.uid
      act({type:'drink',uid})
      expect(g.life.path?.step).toBe(step)
      if(step<5){
        expect(g.pending).toEqual(['climb_'+id+'_'+step])
        g=resolveChoice(g,c,1).state
      }
      for(let i=0;i<10;i++)act({type:'embody'})
      g=deserialize(serialize(g))!
    }
    expect(higherCallings(g.life,c).find(r=>r.id==='true_immortal')?.ready).toBe(true)
    act({type:'transcend',id:'true_immortal'})
    expect(availableActions(g,c).some(o=>o.action.type==='transcend')).toBe(false)
  })
})
