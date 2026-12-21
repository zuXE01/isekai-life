import { expect, it } from 'vitest'
import { makeContent, makeLife, makeState } from '../helpers/fixtures'
import { advanceYear } from '../../src/engine/year'
import { studyGain } from '../../src/engine/training'
import { makePerson } from '../../src/engine/people'
import { createRng } from '../../src/engine/rng'
import { illnessChance } from '../../src/engine/death'

const content = makeContent()
it('Ledger Mind increases study progress', () => {
  const life = makeLife()
  const school = content.schools[0]
  expect(studyGain({...life,cheatSkill:'ledger_mind'},school)).toBe(Math.floor(studyGain(life,school)*1.5))
})
it('Kindred Heart improves first impressions', () => {
  expect(makePerson(makeLife({cheatSkill:'kindred_heart'}),content,createRng(2),'friend').affinity).toBe(50)
})
it('Second Dawn saves a bloodline just once', () => {
  const state = makeState({life:makeLife({cheatSkill:'second_dawn',health:0})})
  const saved = advanceYear(state,content)
  expect(saved.life).toMatchObject({health:30,alive:true})
  expect(advanceYear({...saved,pending:[],life:{...saved.life,health:0}},content).life.alive).toBe(false)
})
it('illness scales by time and health flags', () => {
  const life = makeLife({age:50,flags:{frail:true}})
  expect(illnessChance(life,75,'kin',1)).toBeCloseTo(.004)
  expect(illnessChance(life,0,'monstrous',10)).toBe(0)
})
