export interface AdService {
  ready(kind:'revive'|'reroll'|'interstitial'):boolean
  showRewarded():Promise<'rewarded'|'skipped'|'failed'>
  showInterstitial():Promise<void>
}
export const webAds:AdService={
  ready:()=>false, showRewarded:async()=>'failed', showInterstitial:async()=>{},
}
export async function reward(service:AdService,kind:'revive'|'reroll',free:boolean){
  if(free) return true
  try { return service.ready(kind) && await service.showRewarded()==='rewarded' }
  catch { return false }
}
export function mayInterrupt(completed:number,last:number,now:number,free:boolean){
  return !free && completed>=3 && completed%3===0 && now-last>=300000
}
