// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { Plate, TabRow, Ledger, Sheet, Pips, FieldFill, Card, Seal } from '../../src/ui/kit'
import { TEXT_PAIRS, contrast, ruleOfTincture } from '../../src/ui/kit/tincture'

it('uses readable pairs of unlike tinctures', () => {
  expect(ruleOfTincture('azure','gules')).toBe(false)
  expect(ruleOfTincture('argent','or')).toBe(false)
  for (const [a,b] of TEXT_PAIRS) {
    expect(ruleOfTincture(a,b)).toBe(true)
    expect(contrast(a,b)).toBeGreaterThanOrEqual(4.5)
  }
})
it('offers named controls, keyboard navigation and numeric alternatives', () => {
  const pick=vi.fn()
  render(<Sheet title="Equipment" close={()=>{}}>
    <Card><Seal>F</Seal><Pips value={2}/><FieldFill value={70} label="Health"/></Card>
    <TabRow labels={['Gear','Shop']} active={0} pick={pick}/>
    <Ledger caption="Stats" rows={[['Strength',20]]}/><Plate>Equip</Plate>
  </Sheet>)
  expect(screen.getByRole('dialog',{name:'Equipment'})).toBeTruthy()
  expect(screen.getByRole('table',{name:'Stats'})).toBeTruthy()
  expect(screen.getByRole('button',{name:'Equip'})).toBeTruthy()
  expect(screen.getByRole('meter',{name:'Health'})).toBeTruthy()
  expect(screen.getByLabelText('Action points: 2 of 3')).toBeTruthy()
  fireEvent.keyDown(screen.getByRole('tab',{name:'Gear'}),{key:'ArrowRight'})
  expect(pick).toHaveBeenCalledWith(1)
})
