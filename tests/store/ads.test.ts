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
