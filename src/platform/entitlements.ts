import type { PurchaseService } from './purchases'

export const entitlementKey='isekai-life/entitlements'
export function owned(ids:string[]){
  return {
    removeAds:ids.includes('remove_ads'),
    frames:ids.includes('frames_gilded')?['gilded','thorned','starlit']:[],
    extraSlots:ids.includes('bloodline_slots')?3 as const:0 as const,
  }
}
export type Entitlements=ReturnType<typeof owned>
export async function restore(service:PurchaseService,previous:Entitlements){
  try {return owned(await service.restore())}
  catch {return previous}
}
export function cached(db:Pick<Storage,'getItem'>){
  try{
    const data=JSON.parse(db.getItem(entitlementKey)??'{}')
    return owned([data.removeAds===true?'remove_ads':'',data.extraSlots===3?'bloodline_slots':'',
      data.frames?.includes('gilded')?'frames_gilded':''])
  }catch{return owned([])}
}
