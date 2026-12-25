export interface PurchaseService {
  products():Promise<string[]>
  buy(id:string):Promise<'bought'|'cancelled'|'failed'>
  restore():Promise<string[]>
}
export const webPurchases:PurchaseService={
  products:async()=>[], buy:async()=>'failed',
  async restore(){throw Error('Not available on this device')},
}
