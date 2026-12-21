// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { it, expect } from 'vitest'
import { ShieldView } from '../../src/ui/heraldry/ShieldView'
import type { Arms } from '../../src/ui/heraldry/arms'

it('blazons the shield, keeps integer scales and marks missing symbols',()=>{
  const arms:Arms={field:'azure',division:'plain',bordure:'or',charges:[{id:'sword',tincture:'or',place:0}]}
  const view=render(<ShieldView arms={arms} scale={2}/>)
  const svg=view.getByRole('img',{name:'Azure, a sword or, a bordure or'})
  expect(svg.getAttribute('width')).toBe('64')
  expect(svg.querySelectorAll('rect').length).toBe(145)
  view.rerender(<ShieldView arms={{...arms,charges:[{id:'unknown',tincture:'argent',place:0}]}}/>)
  expect(view.getByRole('img').getAttribute('height')).toBe('216')
  expect(view.container.querySelector('[data-missing="unknown"]')).toBeTruthy()
})
