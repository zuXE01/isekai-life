// @vitest-environment jsdom
import { fireEvent,render,cleanup } from '@testing-library/react'
import { it,expect,afterEach } from 'vitest'
import { loadContent } from '../../src/content'
import { createSlots } from '../../src/platform/slots'
import { newGame } from '../../src/engine/life'
import Library from '../../src/ui/Library'
import { entitlementKey,owned } from '../../src/platform/entitlements'
import { webPurchases } from '../../src/platform/purchases'
const content=loadContent()
afterEach(()=>{cleanup();localStorage.clear()})
it('does not present working purchase buttons while the store is empty',()=>{
  const view=render(<Library slots={createSlots(localStorage)} content={content} purchases={{...webPurchases}}/>)
  fireEvent.click(view.getByText('Shop'))
  expect(view.getByText('Not available on this device')).toBeTruthy()
  expect(view.getByText('Restore purchases').hasAttribute('disabled')).toBe(true)
})
it('keeps the last played life usable and the other extra slot readable after a refund',async()=>{
  const slots=createSlots(localStorage)
  slots.write(4,newGame(4,content))
  slots.write(6,newGame(6,content))
  localStorage.setItem(entitlementKey,JSON.stringify(owned(['bloodline_slots'])))
  const view=render(<Library slots={slots} content={content} purchases={{...webPurchases,restore:async()=>[]}}/>)
  await view.findByText(/Slot 4.*Locked/)
  expect(slots.read(4)).toBeTruthy()
  fireEvent.click(view.getByRole('button',{name:/Slot 6/}))
  await view.findByTestId('age')
})
it('has no Shop until something can be bought',()=>{
  const view=render(<Library slots={createSlots(localStorage)} content={content}/>)
  expect(view.queryByText('Shop')).toBeNull()
  fireEvent.click(view.getByText('Settings'))
  expect(view.queryByText('Shop')).toBeNull()
})
