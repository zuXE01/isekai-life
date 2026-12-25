import type { SaveStore } from './save'
import { z } from 'zod'

type Prefs = {
  get(args:{key:string}):Promise<{value:string|null}>
  set(args:{key:string,value:string}):Promise<void>
}
const snapshot='isekai-life/native-slots'
const marker='isekai-life/migrated-native'
const values=z.record(z.string(),z.string())

// A single Preferences value keeps the account and slot changes in one update.
export async function nativeStorage(prefs:Prefs,local:Pick<Storage,'key'|'length'|'getItem'>,report=(failed:boolean)=>{void failed}) {
  const raw=(await prefs.get({key:snapshot})).value
  const migrated=(await prefs.get({key:marker})).value
  if(raw===null && migrated) throw Error('Missing native save collection')
  const cache=new Map<string,string>(raw===null?[]:Object.entries(values.parse(JSON.parse(raw))))
  const encode=()=>JSON.stringify(Object.fromEntries(cache))
  if(!migrated){
    if(raw===null){
      for(let i=0;i<local.length;i++){
        const key=local.key(i)
        if(!key?.startsWith('isekai-life/')) continue
        const value=local.getItem(key)
        if(value!==null) cache.set(key,value)
      }
      await prefs.set({key:snapshot,value:encode()})
    }
    await prefs.set({key:marker,value:'1'})
  }
  let latest=0
  let tail=Promise.resolve()
  function schedule(){
    const seq=++latest
    tail=tail.catch(()=>{}).then(async()=>{
      if(seq!==latest) return
      await prefs.set({key:snapshot,value:encode()})
      if(seq===latest) report(false)
    })
    void tail.catch(()=>{ if(seq===latest) report(true) })
  }
  async function flush(){
    let pending
    do { pending=tail; await pending } while(pending!==tail)
  }
  return {
    getItem:(key:string)=>cache.get(key)??null,
    setItem(key:string,value:string){cache.set(key,value);schedule()},
    removeItem(key:string){cache.delete(key);schedule()},
    flush, retry(){schedule();return flush()},
  }
}

export function preferencesStore(db:Awaited<ReturnType<typeof nativeStorage>>):SaveStore {
  const key='isekai-life/save'
  return {
    async load(){return db.getItem(key)},
    async save(raw){db.setItem(key,raw);await db.flush()},
    async clear(){db.removeItem(key);await db.flush()},
    async backup(raw){db.setItem(key+'-backup',raw);await db.flush()},
  }
}
