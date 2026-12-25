// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { loadContent } from '../../src/content'
import { newGame } from '../../src/engine/life'
import { deserialize, serialize } from '../../src/platform/save'
import { ABILITY_TIERS } from '../../src/schemas/content'
import Abilities from '../../src/ui/components/Abilities'

const content = loadContent()

it('converts legacy Extra skills when loading a save', () => {
  const raw = JSON.parse(serialize(newGame(42, content)))
  raw.life.skills.push({ skillId: 'elastic_hide', tier: 'extra' })
  const game = deserialize(JSON.stringify(raw))!
  expect(game.life.skills.at(-1)?.tier).toBe('uncommon')
  expect(deserialize(serialize(game))?.life.skills).toEqual(game.life.skills)
})

it('groups every ability by tier and shows all ten ranks in order', () => {
  const { life } = newGame(42, content)
  life.skills = content.skills.map(s => ({ skillId: s.id, tier: s.tier }))
  life.techniques = content.techniques.map(t => t.id)
  const { container } = render(<Abilities content={content} life={life} />)
  const rows = [...container.querySelectorAll('section')]
  expect(rows).toHaveLength(10)
  rows.forEach((row, i) => {
    expect(row.dataset.abilityTier).toBe(ABILITY_TIERS[i])
    expect(row.querySelector('h3')?.textContent?.toLowerCase()).toContain(`${i+1} · ${ABILITY_TIERS[i]}`)
    expect(row.querySelectorAll('details').length).toBeGreaterThan(0)
  })
  expect(rows[9].textContent).toContain('Moonless Hour')
  expect(rows[7].textContent).toContain('Eye of Verdicts')
})
