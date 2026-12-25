// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { shopStock } from '../../src/engine/shop'
import type { GameState } from '../../src/engine/types'
import { memorySaveStore, serialize } from '../../src/platform/save'
import { createGameStore } from '../../src/store/game'
import App from '../../src/ui/App'

afterEach(cleanup)
const content = loadContent()

async function start(patch: Partial<GameState['life']> = {}) {
  const save = memorySaveStore()
  const game = newGame(42, content)
  await save.save(serialize({
    ...game,
    pending: [],
    life: {
      ...game.life,
      kingdom: 'verdane',
      age: 20,
      gold: 200,
      guild: { guildId: 'lantern_guild', rank: 'F', reputation: 0 },
      stats: { ...game.life.stats, str: 100 },
      ...patch,
    },
  }))
  const store = createGameStore(save, content, { seedSource: () => 42 })
  await store.getState().init()
  render(<App store={store} content={content} />)
  return store
}

describe('Gear sheet', () => {
  it('uses the same bottle in the supply shop, inventory and potion actions', async () => {
    await start({ inventory: [{uid:'i1',itemId:'mana_tonic',years:0}], nextItemUid:2 })
    fireEvent.click(screen.getByRole('button', {name:'Gear'}))
    const gear = screen.getByRole('dialog', {name:'Gear'})
    for (const selector of ['.roster', 'button']) {
      const icons = gear.querySelectorAll(selector + ' img[src$="/potions/mana_tonic.png"]')
      expect(icons).toHaveLength(selector === '.roster' ? 1 : 2)
    }
  })
  it('opens the matching owned items for each slot, swaps equipment and sells the exact row', async () => {
    const store = await start({
      cheatSkill: 'iron_body', skills: [{ skillId: 'iron_body', tier: 'unique' }],
      inventory: ['iron_short_sword','steel_dagger','quilted_jack','copper_band'].map((itemId,i) =>
        ({ uid: 'i' + (i+1), itemId, years: 0 })),
      equipped: { weapon: 'i1' }, nextItemUid: 5,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Gear' }))
    const slots = within(screen.getByRole('group', { name: 'Equipped items' }))
    for (const [slot, name, uid] of [
      ['weapon','Greywing Dagger','i2'], ['armor','Quilted Jack','i3'], ['accessory','Copper Band','i4'],
    ] as const) {
      fireEvent.click(slots.getByRole('button', { name: new RegExp('^' + slot, 'i') }))
      const picker = within(screen.getByRole('region', { name: 'Choose ' + slot }))
      expect(picker.getAllByRole('button', { name: /^Equip / })).toHaveLength(1)
      fireEvent.click(picker.getByRole('button', { name: 'Equip ' + name }))
      await waitFor(() => expect(store.getState().game!.life.equipped[slot]).toBe(uid))
    }
    const row = screen.getByRole('button', { name: 'Equip Ironleaf Short Sword' }).closest('li')!
    fireEvent.click(within(row).getByRole('button', { name: 'Sell Ironleaf Short Sword (12 gold)' }))
    await waitFor(() => expect(store.getState().game!.life.gold).toBe(212))
    expect(store.getState().game!.life.inventory.map(i => i.uid)).toEqual(['i2','i3','i4'])
    expect(store.getState().game!.life.equipped.weapon).toBe('i2')
  })
  it('shows five starter items per shop and equips purchases without spending AP', async () => {
    const store = await start({ age: 23 })
    fireEvent.click(screen.getByRole('button', { name: 'Gear' }))
    const sheet = within(screen.getByRole('dialog', { name: 'Gear' }))
    const stock = shopStock(store.getState().game!.life, content)
    let gold = 200
    for (const [tab, slot] of [
      ['Weapons', 'weapon'],
      ['Armor', 'armor'],
      ['Accessories', 'accessory'],
    ] as const) {
      const {name, price} = stock.find(item => item.slot === slot)!
      gold -= price
      fireEvent.click(sheet.getByRole('tab', { name: tab }))
      const shop = within(sheet.getByRole('region', { name: /shop$/ }))
      expect(shop.getAllByRole('button', { name: /^Buy / })).toHaveLength(5)
      fireEvent.click(shop.getByRole('button', { name: new RegExp('^Buy ' + name) }))
      fireEvent.click(await sheet.findByRole('button', { name: 'Equip ' + name }))
      await waitFor(() => expect(store.getState().game!.life.equipped[slot]).toBeTruthy())
    }
    expect(store.getState().game!.life.gold).toBe(gold)
    expect(store.getState().game!.life.actionPoints).toBe(3)
  })

  it('previews all three shops without granting a guildless life purchase access', async () => {
    await start({ guild: undefined })
    fireEvent.click(screen.getByRole('button', { name: 'Gear' }))
    for (const name of ['Weapons','Armor','Accessories']) {
      fireEvent.click(screen.getByRole('tab', { name }))
      const entries = screen.getByRole('region', { name: /shop$/ }).querySelectorAll('button:disabled')
      expect(entries).toHaveLength(5)
    }
  })
  it('colors all eleven ranks and preserves the World rank over its S+ guild requirement', async () => {
    const relic = content.items.find(i => i.weaponRank === 'World')!
    await start({ inventory: [{ uid: 'i1', itemId: relic.id, years: 0 }], equipped: { weapon: 'i1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Gear' }))
    const sheet = screen.getByRole('dialog', { name: 'Gear' })
    expect([...sheet.querySelectorAll('.weapon-ranks [data-weapon-rank]')].map(el => el.textContent))
      .toEqual(['F','E','D','C','B','A','S','SS','SSS','SSS+','World'])
    expect(sheet.querySelector('.equipment [data-weapon-rank="World"]')?.textContent).toContain(relic.name)
    expect(sheet.querySelector('.roster [data-weapon-rank="World"]')).toBeTruthy()
    expect(sheet.querySelector('.weapon-label[data-weapon-rank="F"]')).toBeTruthy()
  })
  it('asks before selling a World item, and only then', async () => {
    const relic = content.items.find(i => i.weaponRank === 'World')!
    const plain = content.items.find(i => i.weaponRank === 'F')!
    await start({ inventory: [{ uid: 'i1', itemId: relic.id, years: 0 }, { uid: 'i2', itemId: plain.id, years: 0 }] })
    fireEvent.click(screen.getByRole('button', { name: 'Gear' }))
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const sell = (name: string) => screen.queryAllByRole('button', { name: new RegExp('^Sell ' + name) })[0]
    fireEvent.click(sell(relic.name)!)
    expect(ask).toHaveBeenCalledWith(expect.stringContaining('There is only one ' + relic.name))
    expect(sell(relic.name)).toBeTruthy()
    ask.mockClear()
    await act(async () => { fireEvent.click(sell(plain.name)!) })
    expect(ask).not.toHaveBeenCalled()
    ask.mockReturnValue(true)
    await act(async () => { fireEvent.click(sell(relic.name)!) })
    expect(sell(relic.name)).toBeUndefined()
    ask.mockRestore()
  })
  it('keeps the top rank shop and prices at five annual offers', async () => {
    await start({ guild: { guildId: 'lantern_guild', rank: 'S+', reputation: 500 } })
    fireEvent.click(screen.getByRole('button', { name: 'Gear' }))
    for (const name of ['Weapons','Armor','Accessories']) {
      fireEvent.click(screen.getByRole('tab', { name }))
      const region = screen.getByRole('region', { name: /shop$/ })
      expect(region.querySelectorAll('button.choice')).toHaveLength(5)
      expect(region.querySelectorAll('tbody tr')).toHaveLength(5)
      expect(region.querySelector('h3')?.textContent).toContain('5 items')
      expect(region.textContent).not.toContain('Show more')
    }
  })

  it('lists shop stock, buys and equips a weapon, and updates power and results', async () => {
    const store = await start({ age: 23 })
    fireEvent.click(screen.getByRole('button', { name: 'Gear' }))
    const sheet = screen.getByRole('dialog', { name: 'Gear' })
    expect(within(sheet).getByRole('button', { name: /Buy Ironleaf Short Sword \(25 gold\)/ })).toBeTruthy()
    fireEvent.click(within(sheet).getByRole('button', { name: /Buy Ironleaf Short Sword/ }))
    await waitFor(() => expect(store.getState().game!.life.inventory).toHaveLength(1))
    expect(within(screen.getByRole('dialog', { name: 'Gear' })).getByText(/175 gold/)).toBeTruthy()
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Gear' })).getByRole('button', { name: 'Equip Ironleaf Short Sword' }))
    await waitFor(() => expect(store.getState().game!.life.equipped.weapon).toBe('i1'))
    expect(within(screen.getByRole('dialog', { name: 'Gear' })).getByText(/Power 14/)).toBeTruthy()
    expect(within(screen.getByRole('dialog', { name: 'Gear' })).getByRole('status').textContent).toContain('You equipped Ironleaf Short Sword.')
  })

  it('shows found items and boss actions in the dive panel, with a full-width age button', async () => {
    await start({
      dive: { dungeonId: 'mossgrave_hollow', floor: 4, loot: 10, xp: 0, items: ['healing_draught'] },
    })
    const panel = screen.getByRole('dialog', { name: 'Mossgrave Hollow' })
    expect(within(panel).getByText('Found: Healing Draught')).toBeTruthy()
    expect(within(panel).getByText('the Fungal Matron')).toBeTruthy()
    expect(within(panel).getByRole('button', { name: /^Fight the Fungal Matron/ })).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Age +1' }) as HTMLButtonElement).className).toContain('age-plate')
  })
})
