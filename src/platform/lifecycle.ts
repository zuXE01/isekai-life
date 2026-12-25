import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { nativeStorage } from './preferencesStore'

export async function platformStorage(){
  if(!Capacitor.isNativePlatform()) return localStorage
  const warning=document.createElement('div')
  warning.className='native-warning'
  warning.setAttribute('role','alert')
  warning.hidden=true
  warning.textContent="Couldn't save. Your progress is kept in memory. Free some space and try again."
  const retry=document.createElement('button')
  retry.textContent='Retry'
  warning.append(retry)
  document.body.append(warning)
  const db=await nativeStorage(Preferences,localStorage,failed=>{warning.hidden=!failed})
  retry.onclick=()=>void db.retry().catch(()=>{})
  await App.addListener('pause',async()=>{
    await Promise.resolve()
    await db.flush().catch(()=>{})
  })
  await App.addListener('backButton',()=>{
    const dialog=Array.from(document.querySelectorAll('[role="dialog"],dialog[open]')).at(-1)
    if(dialog){
      dialog.querySelector<HTMLButtonElement>('.sheet-close')?.click()
      return
    }
    const back=document.querySelector<HTMLButtonElement>('.return-title,[data-back]')
    if(back) back.click()
    else if(document.querySelector('[data-title]')) void App.exitApp()
  })
  return db
}
