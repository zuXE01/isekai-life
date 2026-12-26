// @vitest-environment jsdom
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { render,fireEvent } from '@testing-library/react'
import { it, expect } from 'vitest'
import { loadContent } from '../../src/content'
import ItemIcon, { Ingredients, SupplyLabel } from '../../src/ui/components/ItemIcon'
import Portrait from '../../src/ui/components/Portrait'

it('marks missing art explicitly',()=>{
  const view=render(<><ItemIcon id="unknown"/><Portrait race="missing" sex="f"/></>)
  expect(view.getAllByRole('img',{name:/placeholder/i})).toHaveLength(2)
})
it('records all delivered artwork',()=>{
  const paths = new Set(readFileSync('art/PROVENANCE.md','utf8').split(/\r?\n/)
    .filter(line=>line.startsWith('- ')).map(line=>line.slice(2).trim()))
  const missing = readdirSync('public/art',{recursive:true,encoding:'utf8'})
    .map(file=>file.replaceAll('\\','/')).filter(file=>file.includes('.') && !paths.has(file))
  expect(missing).toEqual([])
})

it('loads the approved portrait and provides a fallback on failure',()=>{
  const view=render(<Portrait race="elf" sex="f"/>)
  const image=view.getByRole('img',{name:'elf portrait'})
  expect(image.getAttribute('src')).toContain('/art/portraits/elf_f.png')
  fireEvent.error(image)
  expect(view.getByRole('img',{name:'elf f portrait placeholder'})).toBeTruthy()
})

it('ships a landscape and icon per school and a travel scene per kingdom',()=>{
  const c=loadContent()
  const paths=[
    ...c.schools.flatMap(s=>['schools/'+s.id+'.png','icons/schools/'+s.id+'.png']),
    ...c.kingdoms.map(k=>'world/travel/'+k.id+'.png')
  ]
  expect(paths.filter(path=>!existsSync('public/art/'+path))).toEqual([])
})

it('shows an icon for every pathway ingredient in recipes and bags',()=>{
  const {items,paths}=loadContent()
  const ids=[...new Set(paths.flatMap(p=>p.steps.flatMap(s=>s.ingredients)))]
  expect(ids.filter(id=>!existsSync('public/art/icons/materials/'+id+'.png'))).toEqual([])
  const recipe=render(<Ingredients ids={['iron_ore','steel_ingot']} items={items}/>)
  expect(recipe.container.textContent).toBe('Iron Ore, Steel Ingot')
  expect([...recipe.container.querySelectorAll('img')].map(i=>i.getAttribute('src')))
    .toEqual(['iron_ore','steel_ingot'].map(id=>expect.stringContaining('/icons/materials/'+id+'.png')))
  const bag=render(<SupplyLabel item={items.find(i=>i.id==='iron_ore')} label="Iron Ore"/>)
  expect(bag.container.querySelector('img')?.getAttribute('src')).toContain('/icons/materials/iron_ore.png')
})
