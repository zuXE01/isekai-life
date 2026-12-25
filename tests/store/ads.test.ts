import { expect,it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { rerollOffers, rollOrigin } from '../../src/engine/origin'
import { memorySaveStore, serialize, deserialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import { webAds, mayInterrupt } from '../../src/platform/ads'
import { canRevive } from '../../src/engine/revive'
const content=loadContent()
it('does not persist a provisional ending or revive a skipped reward',async()=>{
  const game=newGame(9,content)
  Object.assign(game.life,{alive:false,deathCause:'quest',age:24})
  const save=memorySaveStore()
  await save.save(serialize(game))
  let paid=false
  const store=createGameStore(save,content,{ads:{...webAds,ready:()=>true,showRewarded:async()=>paid?'rewarded':'skipped'}})
  await store.getState().init()
  expect(store.getState().status).toBe('dead')
  expect(deserialize(await save.load())?.meta.totalLives).toBe(0)
  await store.getState().revive()
  expect(store.getState().status).toBe('dead')
  paid=true
  await store.getState().revive()
  const revived=deserialize(await save.load())!
  expect(revived.life).toMatchObject({alive:true,health:30,flags:{revived:true}})
  expect(revived.meta).toEqual(game.meta)
  expect(revived.bloodline.ancestors).toHaveLength(0)
  expect(canRevive({...revived,life:{...revived.life,alive:false}})).toBe(false)
})
it('limits rerolls and interruptions',()=>{
  const first=rerollOffers(rollOrigin(2,content),content)
  const last=rerollOffers(first,content,{extra:true})
  expect(last.rerolls).toBe(2)
  expect(()=>rerollOffers(last,content,{extra:true})).toThrow()
  expect(mayInterrupt(3,0,300000,false)).toBe(true)
  expect(mayInterrupt(3,0,299999,false)).toBe(false)
  expect(mayInterrupt(3,0,300000,true)).toBe(false)
  expect(mayInterrupt(1,0,300000,false)).toBe(false)
})
it('records the finished life when an heir takes over while a revival is on offer',async()=>{
  const game=newGame(9,content)
  Object.assign(game.life,{alive:false,deathCause:'quest',age:44})
  game.life.people=[{...game.life.people[0]!,id:'p90',role:'child',bornAt:20,alive:true}]
  const saves:string[]=[]
  const save=memorySaveStore()
  await save.save(serialize(game))
  const spy={...save,save:async(raw:string)=>{saves.push(raw);await save.save(raw)}}
  const store=createGameStore(spy,content,{ads:{...webAds,ready:()=>true,showRewarded:async()=>'failed'}})
  await store.getState().init()
  await store.getState().revive()
  expect(store.getState().reviveFailed).toBe(true)
  await store.getState().continueAs('p90')
  const [ended,heir]=saves.slice(-2).map(raw=>deserialize(raw)!)
  expect(ended!.endingId).toBeTruthy()
  expect(heir!.bloodline.generation).toBe(2)
})
