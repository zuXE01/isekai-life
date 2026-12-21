import { it,expect } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { finishLife } from '../../src/engine/death'
import { continueAsHeir } from '../../src/engine/heir'
import { serialize,deserialize } from '../../src/platform/save'
import { makePerson } from '../helpers/fixtures'
it('keeps ten successive handoffs readable and under 200 KB',()=>{
  const content=loadContent()
  let state=newGame(7,content)
  state.bloodline.mystery={chapter:3}
  for(let i=1;i<=10;i++){
    state.life.people=[makePerson({id:'kid',name:'Nia',raceId:'human',role:'child',bornAt:33})]
    Object.assign(state.life,{age:52,alive:false,deathCause:'illness'})
    state=continueAsHeir(finishLife(state,content),'kid',content)
    const raw=serialize(state)
    expect(Buffer.byteLength(raw)).toBeLessThan(200000)
    const loaded=deserialize(raw)
    expect(loaded?.bloodline.ancestors.length).toBe(i)
    expect(loaded?.bloodline.mystery?.chapter).toBe(3)
    expect(loaded?.life.earth.strength).toBe(i>=3?0:i===2?0.25:0.5)
    state=loaded!
  }
})
