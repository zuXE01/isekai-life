import { expect,it } from 'vitest'
import { owned,restore } from '../../src/platform/entitlements'
import { webPurchases } from '../../src/platform/purchases'
it('rebuilds ownership after refunds and preserves it on network failure',async()=>{
  const active=owned(['bloodline_slots','remove_ads','frames_gilded'])
  expect(active.extraSlots).toBe(3)
  expect(active.frames).toHaveLength(3)
  expect(await restore(webPurchases,active)).toEqual(active)
  expect(await restore({...webPurchases,restore:async()=>[]},active)).toEqual(owned([]))
})
