import { expect, it } from 'vitest'
import { checkTargets } from '../tools/balance'
it('accepts both edges and reports failures on either side', () => {
  expect(checkTargets({taps:[40,40,90],age:[60,35,60]})).toEqual([])
  expect(checkTargets({taps:[39,40,90],age:[61,35,60]})).toEqual(['taps','age'])
})
