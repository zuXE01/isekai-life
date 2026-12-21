import { it, expect } from 'vitest'
import { motion } from '../../src/ui/motion'
it('reduces all movement and preserves only a brief fade',()=>{
  expect(motion(true)).toEqual({card:0,charge:0,press:0,fade:120})
  expect(motion(false)).toMatchObject({card:180,charge:400,press:80})
})
