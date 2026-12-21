import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import config from '../../capacitor.config'
import { nativeStorage, preferencesStore } from '../../src/platform/preferencesStore'

it('configures the mobile wrapper and safe area',()=>{
  expect(config).toMatchObject({appId:'com.isekailife.game',webDir:'dist',plugins:{SplashScreen:{backgroundColor:'#15121c'}}})
  expect(readFileSync('index.html','utf8')).toContain('viewport-fit=cover')
})
it('imports once, orders writes and flushes a paused life across restart',async()=>{
  const db=new Map<string,string>()
  const prefs={
    get:async({key}:{key:string})=>({value:db.get(key)??null}),
    set:async({key,value}:{key:string,value:string})=>{await Promise.resolve();db.set(key,value)},
    remove:async({key}:{key:string})=>{db.delete(key)},
  }
  const local={length:1,key:()=> 'isekai-life/save',getItem:()=> 'legacy'}
  const first=await nativeStorage(prefs,local)
  const store=preferencesStore(first)
  expect(await store.load()).toBe('legacy')
  await Promise.all([store.save('one'),store.save('two')])
  first.setItem('isekai-life/slot/2','paused')
  await first.flush()
  const again=await nativeStorage(prefs,local)
  expect(await preferencesStore(again).load()).toBe('two')
  expect(again.getItem('isekai-life/slot/2')).toBe('paused')
  await preferencesStore(again).clear()
  expect((await nativeStorage(prefs,local)).getItem('isekai-life/save')).toBeNull()
})
