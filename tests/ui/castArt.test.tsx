// @vitest-environment jsdom
import { existsSync } from 'node:fs'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { loadContent } from '../../src/content'
import { masters } from '../../src/content/destiny'
import { encounter } from '../../src/content/bestiary'
import { availableActions } from '../../src/engine/actions'
import { STORY_CAST, bossArt, castForEvent } from '../../src/ui/castArt'
import AdventureSheet from '../../src/ui/components/AdventureSheet'
import DivePanel from '../../src/ui/components/DivePanel'
import EventCard from '../../src/ui/components/EventCard'
import { Monster } from '../../src/ui/components/Rich'
import { makeLife, makeState } from '../helpers/fixtures'

afterEach(cleanup)
const content = loadContent()
const big = () => document.querySelector('.cast-art')?.getAttribute('src')

it('has a picture for every creature, boss, duelist, master and Keeper', () => {
  const ids = [
    ...content.regions.flatMap((r) => [...r.common, ...r.mythical, ...r.giants]).map((b) => b.id),
    ...content.bosses.map(bossArt),
    ...content.duelists.map((d) => d.id),
    ...masters.map((m) => m.id),
    ...content.events.map((e) => castForEvent(e.id)).filter((id) => id !== undefined),
  ]
  expect(ids.length).toBeGreaterThan(300)
  expect(ids.filter((id) => !existsSync(`public/art/cast/${id}.webp`))).toEqual([])
})

it('names only story cards that exist', () => {
  const known = new Set(content.events.map((e) => e.id))
  expect(Object.values(STORY_CAST).flat().filter((id) => !known.has(id))).toEqual([])
})

it.each([
  ['tenant_1', 'the_tenant'],
  ['visit_lesson_kael', 'lesson_kael'],
  ['keeper_world_sword', 'keeper_world_sword'],
  ['keeper_world_sword_again', 'keeper_world_sword'],
])('shows who the card %s is about', (id, art) => {
  render(<EventCard event={content.events.find((e) => e.id === id)!} life={makeLife({ age: 30 })} content={content} onChoose={vi.fn()} />)
  expect(big()).toContain(`art/cast/${art}.webp`)
})

it('shows no picture on other cards', () => {
  render(<EventCard event={content.events.find((e) => e.id === 'child_cheat_hum')!} life={makeLife({ age: 8 })} content={content} onChoose={vi.fn()} />)
  expect(big()).toBeUndefined()
})

it('shows the creature on a floor, and the boss on a boss floor', () => {
  const dungeon = content.dungeons.find((d) => d.id === 'cinderdeep')!
  const dive = (floor: number) => {
    const life = makeLife({ age: 30, dive: { dungeonId: dungeon.id, floor, loot: 0, xp: 0, items: [] } })
    render(<DivePanel life={life} dungeon={dungeon} options={[]} power={10} party={0} results={[]} onAct={vi.fn()} content={content} />)
    const src = big()
    cleanup()
    return { src, foe: encounter(content.regions, dungeon, floor + 1, 30, life) }
  }
  const { src, foe } = dive(1)
  expect(src).toContain(`art/cast/${foe!.id}.webp`)
  expect(dive(4).src).toContain('art/cast/cinderdeep_5.webp')
})

it('shows the opponent with the result of a duel', () => {
  const life = makeLife({ age: 30 })
  const options = availableActions(makeState({ life }), content)
  const sheet = (results: string[]) => <AdventureSheet content={content} life={life} options={options} power={10} results={results} onAct={vi.fn()} onClose={vi.fn()} />
  const view = render(sheet([]))
  fireEvent.click(screen.getByRole('button', { name: /Duel Tamsin/ }))
  view.rerender(sheet(['You beat Tamsin in a duel.']))
  expect(big()).toContain('art/cast/brisk_tamsin.webp')
})

it('falls back to a shared face when a picture is missing', () => {
  const { container } = render(<Monster name="Odd Bat" kingdom="verdane" art="odd_bat" />)
  fireEvent.error(container.querySelector('img')!)
  expect(container.querySelector('img')!.getAttribute('src')).toContain('art/destiny/wing')
})
