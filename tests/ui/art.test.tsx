// @vitest-environment jsdom
import { readFileSync, readdirSync } from 'node:fs'
import { render,fireEvent } from '@testing-library/react'
import { it, expect } from 'vitest'
import ItemIcon from '../../src/ui/components/ItemIcon'
import Portrait from '../../src/ui/components/Portrait'

it('marks missing art explicitly',()=>{
  const view=render(<><ItemIcon id="unknown"/><Portrait race="missing" sex="f"/></>)
  expect(view.getAllByRole('img',{name:/placeholder/i})).toHaveLength(2)
})
it('records all delivered artwork',()=>{
  const record=readFileSync('art/PROVENANCE.md','utf8')
  for(const file of readdirSync('public/art',{recursive:true,encoding:'utf8'})){
    if(file.includes('.')) expect(record).toContain(file.replaceAll('\\','/'))
  }
})

it('loads the approved portrait and provides a fallback on failure',()=>{
  const view=render(<Portrait race="elf" sex="f"/>)
  const image=view.getByRole('img',{name:'elf portrait'})
  expect(image.getAttribute('src')).toContain('/art/portraits/elf_f.png')
  fireEvent.error(image)
  expect(view.getByRole('img',{name:'elf f portrait placeholder'})).toBeTruthy()
})
