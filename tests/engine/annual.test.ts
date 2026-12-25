import {it,expect} from 'vitest'
import {loadContent} from '../../src/content'
import {newGame} from '../../src/engine/life'
import {annual} from '../../src/engine/annual'
import {budget,baseAP} from '../../src/engine/ap'
import {advanceYear} from '../../src/engine/year'
import {performAction,availableActions} from '../../src/engine/actions'
import {serialize,deserialize} from '../../src/platform/save'

const c=loadContent()
function adult(){
  const g=newGame(42,c)
  g.pending=[]
  Object.assign(g.life,{age:20,raceId:'human',actionPoints:0,health:80,skills:[],cheatSkill:'appraisal_eye'})
  return g
}
it('scales by age, carries at most three and caps combined boosts at fifteen',()=>{
  expect([0,4,5,12,13,17,18,59,60].map(baseAP)).toEqual([3,3,5,5,7,7,10,10,8])
  const l=adult().life
  l.actionPoints=9
  expect(budget(l)).toMatchObject({carry:3,total:13})
  l.health=95
  l.stats.str=60
  l.goddess.favour=20
  l.flags.saint=true
  l.cheatSkill='second_wind'
  expect(budget(l)).toMatchObject({bonus:5,carry:0,total:15})
})
it('saves at zero AP, skips dormant magic and charges only successful work',()=>{
  const g=adult()
  g.life.magic.awakened=false
  g.life.stats.str=12
  const saved=performAction(g,c,{type:'routine',entries:['mag','str','str']}).state
  const next=advanceYear(deserialize(serialize(saved))!,c)
  expect(next.life.actionPoints).toBe(8)
  expect(next.life.stats.str).toBeGreaterThan(12)
  expect(next.life.stats.mag).toBe(g.life.stats.mag)
  expect(next.life.routine).toEqual(['mag','str','str'])
  expect(g.life.routine).toBeUndefined()
})
it('runs once per elapsed year with fresh AP and automatic pay',()=>{
  const g=adult()
  g.life.raceId='elf'
  g.life.focusJob='smith'
  g.life.jobs=[{jobId:'smith',level:2}]
  g.life.routine=['str']
  g.life.stats.str=1
  const {current}=annual(g,c,10)
  expect(current.life.gold).toBe(g.life.gold+100)
  expect(current.life.log.filter(e=>e.age>20 && e.text.includes('Strength'))).toHaveLength(10)
  expect(current.life.actionPoints).toBe(12)
})
it('skips intensive training when only one point remains and never overspends',()=>{
  const g=adult()
  Object.assign(g.life,{focusJob:'mage',jobs:[{jobId:'mage',level:1}],health:10,happiness:0})
  g.life.routine=[...Array(9).fill('rest'),'train_class','rest']
  const next=annual(g,c,1).current
  expect(next.life.actionPoints).toBe(0)
  expect(next.life.xp).toBe(g.life.xp)
  g.life.actionPoints=1
  expect(availableActions(g,c).find(o=>o.action.type==='train_class')?.reason).toBe('Needs 2 AP')
  expect(()=>performAction(g,c,{type:'train_class'})).toThrow('Needs 2 AP')
})

it('spends a full 15 AP through the same rules as manual practice',()=>{
  const g=adult()
  g.life.stats.str=60
  g.life.health=100
  g.life.cheatSkill='iron_body'
  g.life.magic.awakened=true
  const plan=Array(15).fill('train_mana')
  g.life.actionPoints=3
  const saved=performAction(g,c,{type:'routine',entries:plan}).state
  const {current}=annual(deserialize(serialize(saved))!,c,1)
  expect(current.life.annualAP).toBe(15)
  expect(current.life.actionPoints).toBe(0)
  expect(current.life.manaMax).toBeGreaterThan(g.life.manaMax)
  expect(()=>performAction(g,c,{type:'routine',entries:[...plan,'rest']})).toThrow()
})
