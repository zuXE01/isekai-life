import { expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { advanceYear } from '../../src/engine/year'
import { schoolYears } from '../../src/engine/training'
import { availableActions, performAction } from '../../src/engine/actions'
import { resolveChoice } from '../../src/engine/resolve'
import { storyStep } from '../../src/engine/story'
import { createRng } from '../../src/engine/rng'
import { fillNames } from '../../src/engine/people'
import { combatPower } from '../../src/engine/combat'
import { roles } from '../../src/engine/career'
import { deserialize, serialize } from '../../src/platform/save'

const c = loadContent()
function student() {
  const g = newGame(42,c)
  g.pending = []
  const l = g.life
  l.enrollment='flame'
  l.age = 26
  l.actionPoints = 3
  l.mana = l.manaMax = 30
  l.magic = {awakened:true, knownSchools:['flame','tide'], awakenRolls:0}
  l.mastery = {flame:{rank:1,progress:85},tide:{rank:1,progress:0}}
  l.standing[l.kingdom] = 39
  l.techniques = ['flame_ember_spark','tide_water_bead']
  return g
}

it.each([['human',1],['dwarf',10]] as const)('awards elapsed years once for a %s and preserves pending stories', (race,step) => {
  const g = student()
  g.life.raceId = race
  g.life.class = 'commoner'
  const a = advanceYear(g,c)
  expect(a.life.age).toBe(26+step)
  expect(a.life.mastery.tide?.progress).toBe(0)
  expect(a.life.mastery.flame?.progress).toBe(Math.min(100,85+step*10))
  expect(g.life.mastery.tide?.progress).toBe(0)
  expect(a.life.growth?.magic).toBeUndefined()
  expect(a.life.actionPoints).toBe(13)
  expect(a.life.flags.bench_school).toBe('flame')
  expect(a.life.arcs.some(arc=>arc.id==='river_lesson')).toBe(true)
  expect(a.life.flags.bench_trial).toBe(step===10 ? true : undefined)
  const copy = deserialize(serialize(a))!
  expect(copy.life.mastery).toEqual(a.life.mastery)
  expect(copy.pending).toEqual(a.pending)
  expect(() => advanceYear({...a,pending:['bench_notes']},c)).toThrow()
})

it('guards missing records, eligibility, caps and waiting trials',()=>{
  const {life} = student()
  life.enrollment='tide'
  life.mastery = {flame:{rank:7,progress:0}}
  const r = schoolYears(life,c,10)
  expect(r.life.mastery).toEqual({flame:{rank:7,progress:0},tide:{rank:0,progress:100}})
  expect(schoolYears(r.life,c,10).logs).toEqual([])
  expect(schoolYears({...life,magic:{...life.magic,awakened:false}},c,10).life.mastery).toEqual(life.mastery)
  expect(schoolYears(life,c,0).logs).toEqual([])
  expect(availableActions({...student(),life:r.life},c).some(o=>o.action.type==='trial' && o.enabled)).toBe(true)
})

it('keeps profession, combat focus, XP and social status independent across reloads',()=>{
  const g = student()
  g.life.jobs = [{jobId:'mage',level:3},{jobId:'smith',level:2}]
  g.life.focusJob='mage'
  g.life.actionPoints=10
  g.life.xp=71
  const power = combatPower(g.life,c)
  const switched = performAction(g,c,{type:'focus_job',job:'smith'}).state
  expect(switched.life.xp).toBe(0)
  expect(roles(switched.life,c)).toMatchObject({combat:'mage',profession:'smith'})
  expect(combatPower(switched.life,c)).toBe(power)
  const paid = performAction(switched,c,{type:'level_job'}).state
  expect(paid.life.gold).toBeGreaterThan(g.life.gold)
  const restored = deserialize(serialize(deserialize(serialize(paid))!))!
  const trained = performAction(restored,c,{type:'train_class'}).state
  expect(trained.life.gold).toBe(paid.life.gold)
  expect(trained.life.xp).toBeGreaterThan(71)
  expect(trained.life.career?.bank.smith).toBe(paid.life.xp)
  expect(trained.life.class).toBe(g.life.class)
  expect(trained.life.growth).toEqual(paid.life.growth)
  expect(performAction(trained,c,{type:'level_job'}).state.life.focusJob).toBe('smith')
})

it('offers one free declaration and no duplicate levels',()=>{
  const g=student()
  g.life.jobs=[{jobId:'smith',level:2}]
  g.life.focusJob='smith'
  g.life.flags.class_offer=true
  g.life.stats.mag=60
  const after=performAction(g,c,{type:'choose_class',job:'mage'}).state
  expect(after.life.gold).toBe(g.life.gold)
  expect(after.life.actionPoints).toBe(3)
  expect(after.life.career).toMatchObject({combat:'mage',profession:'smith'})
  expect(availableActions(after,c).some(o=>o.action.type==='choose_class')).toBe(false)
})

it.each(['river_lesson','empty_bench'])('remembers notebook choices on %s and schedules one scene per advance',arc=>{
  for (const choice of [0,1,2,3]) {
  const prefix = arc === 'river_lesson' ? 'river_' : 'bench_'
  const g=student()
  const rng=createRng(42)
  g.life.standing[g.life.kingdom]=arc === 'river_lesson' ? 39 : 40
  const isolated={...c,arcs:c.arcs.filter(a=>a.id===arc)}
  g.life=schoolYears(g.life,c,10).life
  const first=storyStep(g,isolated,rng)
  expect(first.cards).toContain(prefix+'notes')
  expect(first.cards).not.toContain(prefix+'trial')
  const saved=deserialize(serialize({...first.state,pending:[prefix+'notes']}))!
  const next=resolveChoice(saved,c,choice).state
  if(choice===3){
    expect(next.seeds.some(s=>s.event===arc+'_fade')).toBe(true)
    continue
  }
  next.life.age++
  const trial=storyStep(next,isolated,rng)
  expect(trial.cards).toContain(prefix+'trial')
  expect(fillNames('{benchEvidence}',trial.state.life,c)).toContain(['bird','turn','Iri'][choice])
  for(const answer of [0,1]){
    const result=resolveChoice({...trial.state,pending:[prefix+'trial']},c,answer).state
    result.life.age+=10
    result.life.people=result.life.people.map(p=>({...p,alive:false}))
    const book=storyStep(result,isolated,rng)
    expect(book.cards).toContain(prefix+'dedication')
    expect(fillNames('{benchDelivery}',book.state.life,c)).toContain('relative')
    for(const last of [0,1]) {
      const end=resolveChoice({...book.state,pending:[prefix+'dedication']},c,last).state
      expect(end.life.arcs.find(a=>a.id===arc)?.ended).toBe(true)
    }
  }
  }
})

it.each(['tide','gale','stone'])('uses a %s technique once or takes an ordinary route',school=>{
  const g=student()
  g.life.magic.knownSchools=[school]
  g.life.mastery={[school]:{rank:1,progress:0}}
  g.life.techniques=[c.techniques.find(t=>t.school===school && t.circle===1)!.id]
  g.pending=['field_'+school]
  for(const choice of [0,1]){
    const result=resolveChoice(g,c,choice).state
    expect(result.life.growth?.magic?.field??0).toBe(choice?0:1)
    expect(result.life.mana).toBe(choice?30:27)
    expect(result.seeds.filter(s=>s.event==='after_'+school)).toHaveLength(1)
    result.life.age+=2
    const follow=storyStep(result,c,createRng(2))
    expect(follow.cards).toContain('after_'+school)
    expect(follow.state.seeds.some(s=>s.event==='after_'+school)).toBe(false)
  }
})
