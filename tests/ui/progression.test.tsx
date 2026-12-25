// @vitest-environment jsdom
import {fireEvent,render} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {makeLife} from '../helpers/fixtures'
import {loadContent} from '../../src/content'
import Powers from '../../src/ui/components/Powers'

it('opens all seven power views and routes to training',()=>{
  const train=vi.fn()
  const view=render(<Powers life={makeLife()} content={loadContent()} close={vi.fn()} train={train}/>)
  for(const name of ['Skills','Schools','Weapons','Classes','Paths','Ascension','Secrets']){
    const tab=view.getByRole('button',{name})
    fireEvent.click(tab)
    expect(tab.getAttribute('aria-pressed')).toBe('true')
  }
  fireEvent.click(view.getByRole('button',{name:'Open Train'}))
  expect(train).toHaveBeenCalledOnce()
  view.unmount()
})
