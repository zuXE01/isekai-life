// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import type { GameState, Life } from '../../src/engine/types'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'

afterEach(cleanup)
const content = loadContent()

async function start(patch: Partial<Life> = {}, extra: Partial<GameState> = {}) {
  const game = newGame(42, content)
  const saved: GameState = { ...game, ...extra, life: { ...game.life, ...patch } }
  const save = memorySaveStore()
  await save.save(serialize(saved))
  const store = createGameStore(save, content, { seedSource: () => 42 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return store
}

describe('Path and Ascension entry points', () => {
  const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', {name}))
  it('brews and drinks a first elixir through Train and Gear', async () => {
    const store = await start({
      age: 20, actionPoints: 10, flags: {path_known_chronicler:true, recipe_chronicler_9:true},
      inventory: [{uid:'i1', itemId:'iron_ore', years:0}], nextItemUid:2,
    }, {pending:[]})
    click('Train')
    click(/Brew Chronicler/)
    await waitFor(()=>expect(store.getState().game!.life.inventory[0]?.itemId).toBe('elixir'))
    click('Close')
    click('Gear')
    click(/Drink Chronicler Elixir/)
    await waitFor(()=>expect(store.getState().game!.life.path?.step).toBe(9))
    click('Close')
    click('Train')
    click('Embody')
    await waitFor(()=>expect(store.getState().game!.life.path!.digestion).toBeGreaterThan(0))
  })
  it('offers Saint when a qualified player ages to forty', async () => {
    const store = await start({
      age:39, raceId:'human', jobs:[{jobId:'mage',level:10}],focusJob:'mage',
      stats:{str:50,mag:80,cha:50,luk:50,kar:60},
      magic:{awakened:true,knownSchools:['radiance'],awakenRolls:0},
      mastery:{radiance:{rank:6,progress:0}},
    }, {pending:[]})
    click('Age +1')
    const card=await screen.findByRole('dialog',{name:'Saint of Small Mercies'})
    fireEvent.click(within(card).getByRole('button',{name:'Accept what you have found'}))
    await waitFor(()=>expect(store.getState().game!.life.flags.saint).toBe(true))
  })
})
