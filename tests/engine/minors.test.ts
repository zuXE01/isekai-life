import { expect, it } from 'vitest'
import { applyEffects } from '../../src/engine/effects'
import { makeContent, makeLife, makePerson } from '../helpers/fixtures'
import { createRng } from '../../src/engine/rng'
import { agePeople } from '../../src/engine/people'

const content = makeContent()
it('targets the closest living friend unless all were requested', () => {
  const life = makeLife({people:[20,60].map((affinity,i)=>makePerson({id:String(i),role:'friend',affinity}))})
  expect(applyEffects(life,{affinity:{role:'friend',delta:5}},content).life.people.map(p=>p.affinity)).toEqual([20,65])
  expect(applyEffects(life,{affinity:{role:'friend',delta:5,who:'all'}},content).life.people.map(p=>p.affinity)).toEqual([25,65])
})
it('keeps event acquaintances within the same limit as meeting people', () => {
  const life = makeLife({people:Array.from({length:12},(_,i)=>makePerson({role:'friend',id:String(i)}))})
  expect(applyEffects(life,{addPerson:{role:'friend'}},content,createRng(1)).life.people).toHaveLength(12)
})
it('records widowhood on spouse death', () => {
  const life = makeLife({age:120,flags:{married:true},people:[makePerson({role:'spouse',bornAt:0})]})
  expect(agePeople(life,content,createRng(1)).life.flags).toMatchObject({widowed:true,married:false})
})

it('ends a marriage and adopts a young child', () => {
  const life = makeLife({age:32,flags:{married:true},people:[makePerson({role:'spouse'})]})
  const single = applyEffects(life,{divorce:true},content).life
  expect(single.flags.married).toBe(false)
  expect(single.people[0]).toMatchObject({role:'friend',affinity:-20})
  const family = applyEffects(single,{adopt:true},content,createRng(7)).life
  expect(family.people[1]).toMatchObject({role:'child',bornAt:29})
})
