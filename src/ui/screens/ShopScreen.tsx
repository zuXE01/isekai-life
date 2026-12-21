import { useEffect, useState } from 'react'
import type { PurchaseService } from '../../platform/purchases'
import { owned, type Entitlements } from '../../platform/entitlements'

const products=[
  ['remove_ads','Remove ads','Skip ads and claim optional rewards directly.'],
  ['frames_gilded','Shield frames','Gilded, thorned and starlit borders. Cosmetic only.'],
  ['bloodline_slots','Bloodline slots','Three extra save slots for independent lives.'],
]
export default function ShopScreen({service,update}:{service:PurchaseService,update:(rights:Entitlements)=>void}){
  const [available,setAvailable]=useState<string[]>([])
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  useEffect(()=>{void service.products().then(setAvailable).catch(()=>setAvailable([]))},[service])
  async function request(id?:string){
    setBusy(true)
    try{
      if(id && await service.buy(id)!=='bought'){setMessage('No purchase made.');return}
      update(owned(await service.restore()))
      setMessage('Purchases restored.')
    }catch{setMessage('Not available right now')}
    finally{setBusy(false)}
  }
  return <><h1>Shop</h1>
    {!available.length && <p>Not available on this device</p>}
    {products.map(([id,name,description])=><section key={id}><h2>{name}</h2><p>{description}</p>
      <button disabled={busy||!available.includes(id)} onClick={()=>void request(id)}>Buy {name}</button>
    </section>)}
    <button disabled={busy||!available.length} onClick={()=>void request()}>Restore purchases</button>
    <p role="status">{message}</p>
  </>
}
