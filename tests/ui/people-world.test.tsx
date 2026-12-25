// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import WorldMap from '../../src/ui/components/WorldMap'
import FamilyTree from '../../src/ui/components/FamilyTree'
import { loadContent } from '../../src/content'

it('marks home and sends the selected travel action',()=>{
  const onAct=vi.fn(), kingdoms=loadContent().kingdoms
  const action={type:'travel' as const,kingdom:kingdoms[1].id}
  const view=render(<WorldMap kingdoms={kingdoms} current={kingdoms[0].id} options={[{action,enabled:true,label:'Travel'}]} onAct={onAct}/>)
  expect(view.getAllByRole('button')).toHaveLength(kingdoms.length)
  fireEvent.click(view.getByRole('button',{name:kingdoms[1].name}))
  expect(onAct).toHaveBeenCalledWith(action)
})
it('includes kin and omits unrelated friends',()=>{
  const view=render(<FamilyTree people={[{name:'Ina',role:'parent'},{name:'Ren',role:'friend'}]}/>)
  expect(view.container.textContent).toContain('Ina')
  expect(view.container.textContent).not.toContain('Ren')
})
