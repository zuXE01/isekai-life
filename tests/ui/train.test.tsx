// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { createRng } from '../../src/engine/rng'
import type { GameState, Life } from '../../src/engine/types'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'

afterEach(cleanup)
const content = loadContent()

async function start(patch: Partial<Life> = {}, extra: Partial<GameState> = {}) {
  const g = newGame(42, content)
  const game: GameState = { ...g, ...extra, life: { ...g.life, ...patch } }
  const save = memorySaveStore()
  await save.save(serialize(game))
  const store = createGameStore(save, content, { seedSource: () => 42 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return store
}

const passSeed = () => {
  for (let s = 1; s < 1000; s++) if (createRng(s).d100() > 5) return s
  throw new Error('no seed')
}

describe('Train sheet', () => {
  it('wraps focus in both directions and returns it to Train on cancellation', async () => {
    await start({ age: 15 }, { pending: [] })
    const opener = screen.getByRole('button', { name: 'Train' })
    opener.focus()
    fireEvent.click(opener)
    const dialog = screen.getByRole('dialog')
    const buttons = dialog.querySelectorAll<HTMLButtonElement>('button:enabled')
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    expect(first).not.toBe(last)
    // jsdom has no layout, so mark the two endpoints visible.
    for (const button of [first, last]) Object.defineProperty(button, 'getClientRects', { value: () => [{}] })
    first.focus()
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(first)
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect(document.activeElement).toBe(opener)
  })

  it.each([false, true])('keeps Schools visible before learning a school (awakened %s)', async awakened => {
    await start({ age: 10, magic: { awakened, knownSchools: [], awakenRolls: 0 } }, { pending: [] })
    fireEvent.click(screen.getByRole('button', { name: 'Train' }))
    const section = screen.getByRole('heading', { name: 'Schools' }).closest('section')!
    expect(section.textContent).toContain(awakened ? 'teachers' : 'Awaken your magic')
    fireEvent.click(within(section).getByText(/Browse locked schools/))
    expect(section.querySelectorAll('button:disabled img.school-landscape')).toHaveLength(content.schools.length)
  })

  it('keeps secondary school practice visible after specializing', async () => {
    await start({
      age: 25, enrollment:'tide', mana: 30, manaMax: 30,
      magic: { awakened: true, knownSchools: ['flame','tide'], awakenRolls: 0 },
      mastery: { flame: { rank: 1, progress: 15 }, tide: { rank: 1, progress: 0 } },
      techniques: ['flame_ember_spark', 'tide_water_bead'],
      growth: { magic: { source: 'flame', study: 1, field: 0, stage: 0, branch: 'study' } },
    }, { pending: [] })
    fireEvent.click(screen.getByRole('button', { name: 'Train' }))
    expect(screen.getByRole('button', { name: /Study Tide/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Practice Water Bead.*Specialized in Flame/ }).hasAttribute('disabled')).toBe(true)
  })
  it('pairs each study button with its school building', async () => {
    const knownSchools = content.schools.map(s => s.id)
    await start({ age: 20, magic: { awakened: true, knownSchools, awakenRolls: 0 } }, { pending: [] })
    fireEvent.click(screen.getByRole('button', { name: 'Train' }))
    const sheet = screen.getByRole('dialog', { name: 'Train' })
    const scenes = [...sheet.querySelectorAll<HTMLImageElement>('img.school-landscape')]
    expect(scenes.map(scene => scene.getAttribute('src'))).toEqual(
      knownSchools.map(id => `${import.meta.env.BASE_URL}art/schools/${id}.png`))
    expect(scenes.every(scene => scene.alt === '' && scene.closest('button'))).toBe(true)
  })
  it('opens from the Train button and spends points', async () => {
    await start({ age: 20 })
    expect(screen.getByLabelText('Action points: 3 of 10')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Train' }))
    const sheet = screen.getByRole('dialog', { name: 'Train' })
    fireEvent.click(within(sheet).getByRole('button', { name: /^Rest/ }))
    await waitFor(() => expect(screen.getByLabelText('Action points: 2 of 10')).toBeTruthy())
    expect(screen.getByRole('dialog', { name: 'Train' })).toBeTruthy()
  })
  it('shows why options are disabled at 0 points, and Age +1 refills them', async () => {
    const store = await start({ age: 20, actionPoints: 0 })
    fireEvent.click(screen.getByRole('button', { name: 'Train' }))
    const rest = within(screen.getByRole('dialog', { name: 'Train' })).getByRole('button', { name: /^Rest/ }) as HTMLButtonElement
    expect(rest.disabled).toBe(true)
    expect(rest.textContent).toContain('No action points left')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await store.getState().ageUp()
    await waitFor(() => expect(screen.getByLabelText('Action points: 10 of 10')).toBeTruthy())
  })
  it('shows a mana bar', async () => {
    await start({ mana: 4, manaMax: 9, magic: { awakened: true, knownSchools: ['flame'], awakenRolls: 0 } })
    fireEvent.click(screen.getByRole('button',{name:'Open profile'}))
    expect(screen.getByRole('progressbar', { name: 'Mana' }).getAttribute('aria-valuenow')).toBe('4')
    expect(screen.getByText('4/9')).toBeTruthy()
  })
  it('shows a mastery line after a passed trial', async () => {
    const store = await start(
      { age: 20, enrollment:'flame', stats: { ...newGame(42, content).life.stats, mag: 100 }, magic: { awakened: true, knownSchools: ['flame'], awakenRolls: 0 }, mana: 10, manaMax: 10, mastery: { flame: { rank: 0, progress: 100 } } },
      { rngState: createRng(passSeed()).state(), pending: [] },
    )
    await store.getState().act({ type: 'trial', school: 'flame' })
    await waitFor(() => expect(screen.getByText('Flame — Apprentice (0/100) · Enrolled')).toBeTruthy())
    expect(screen.getByText(/Techniques known: 1/)).toBeTruthy()
    expect(screen.getByText(/Flame — Apprentice/).querySelector('img.school-landscape')).toBeTruthy()
  })
})

describe('locked choices', () => {
  it('render disabled with a reason and do nothing when clicked', async () => {
    const store = await start({ age: 8, mana: 0, manaMax: 0, magic: { awakened: true, knownSchools: ['flame'], awakenRolls: 0 } }, { pending: ['tr_candle'] })
    const locked = screen.getByRole('button', { name: /Light it with a spark/ }) as HTMLButtonElement
    expect(locked.disabled).toBe(true)
    expect(locked.textContent).toContain('Needs 3 mana')
    fireEvent.click(locked)
    expect(store.getState().game!.pending).toEqual(['tr_candle'])
    expect((screen.getByRole('button', { name: 'Train' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

it('announces the result and remaining AP inside the active modal',async()=>{
  await start({age:26, actionPoints:1},{pending:[]})
  const opener=screen.getByRole('button',{name:'Train'})
  opener.focus()
  fireEvent.click(opener)
  const panel=screen.getByRole('dialog',{name:'Train'})
  expect(panel.tagName).toBe('DIALOG')
  fireEvent.click(within(panel).getByRole('button',{name:/^Rest/}))
  await waitFor(()=>expect(within(panel).getByRole('status').textContent).toContain('You rested.'))
  expect(panel.textContent).toContain('0 AP')
  fireEvent(panel,new Event('cancel',{cancelable:true}))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(opener)
})

it('shows binding consequences before practice and offers a free preview',async()=>{
  const store=await start({age:26,actionPoints:3,mana:30,manaMax:30,
    magic:{awakened:true,knownSchools:['flame'],awakenRolls:0},
    mastery:{flame:{rank:1,progress:15}},techniques:['flame_ember_spark']},{pending:[]})
  fireEvent.click(screen.getByRole('button',{name:'Train'}))
  expect(screen.getByRole('button',{name:/Practice Ember Spark.*Binds Flame for life/})).toBeTruthy()
  fireEvent.click(screen.getByText(/Review techniques/))
  expect(store.getState().game?.life).toMatchObject({actionPoints:3,mana:30})
})

it('puts ready promotions first when opened from the dashboard',async()=>{
  await start({age:26,enrollment:'flame',magic:{awakened:true,knownSchools:['flame'],awakenRolls:0},
    mastery:{flame:{rank:0,progress:100}}},{pending:[]})
  fireEvent.click(screen.getByRole('button',{name:/Review trials/}))
  const sheet=screen.getByRole('dialog',{name:'Train'})
  expect(sheet.querySelector('h3')?.textContent).toBe('Trials')
})
