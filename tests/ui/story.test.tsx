// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { loadContent } from '../../src/content'
import { availableActions } from '../../src/engine/actions'
import { finishLife } from '../../src/engine/death'
import { makeContent, makeEvent, makeLife, makePerson, makeState } from '../helpers/fixtures'
import EventCard from '../../src/ui/components/EventCard'
import NewsStrip from '../../src/ui/components/NewsStrip'
import Threads from '../../src/ui/components/Threads'
import TrainSheet from '../../src/ui/components/TrainSheet'
import DeathScreen from '../../src/ui/screens/DeathScreen'

afterEach(cleanup)

describe('Phase 9B story UI', () => {
  it('shows active threads with their next beat and recent world news', () => {
    const event = makeEvent({ id: 'next_beat', title: 'The Lantern Moves' })
    const content = makeContent({
      events: [event],
      arcs: [{
        id: 'lantern', title: 'The Lantern Thread', kind: 'shared',
        trigger: { requires: {}, chance: 1 },
        beats: [{ event: event.id, gap: [1, 2] }],
      }],
    })
    const life = makeLife({ arcs: [{ id: 'lantern', beat: 0, nextAt: 4, branch: {} }] })
    const { container } = render(<>
      <Threads life={life} content={content} />
      <NewsStrip news={[{ year: 7, text: 'The ferry bells rang before dawn.' }]} />
    </>)
    expect(screen.getByLabelText('Active story threads').textContent).toContain('The Lantern Thread')
    expect(screen.getByLabelText('Active story threads').textContent).toContain('The Lantern Moves')
    expect(screen.getByLabelText('Recent news').textContent).toContain('The ferry bells rang before dawn.')
    expect(container.querySelector('.story-threads')).not.toBeNull()
  })

  it('frames letter, rumour, diary and dream cards with accessible labels', () => {
    const content = makeContent()
    const life = makeLife({ people: [makePerson({ name: 'Nima', role: 'friend' })] })
    const kinds = [
      { kind: 'letter' as const, speaker: '{friend}', label: 'Letter from Nima' },
      { kind: 'rumour' as const, speaker: '{friend}', label: 'Rumour' },
      { kind: 'diary' as const, speaker: '{friend}', label: 'Diary entry by Nima' },
      { kind: 'dream' as const, label: 'A dream' },
    ]
    for (const [index, item] of kinds.entries()) {
      const event = makeEvent({ id: `kind_${index}`, kind: item.kind, speaker: item.speaker })
      const { unmount } = render(
        <EventCard event={event} life={life} content={content} onChoose={() => undefined} />,
      )
      expect(screen.getByRole('dialog').getAttribute('data-card-kind')).toBe(item.kind)
      expect(screen.getByLabelText(item.label)).toBeTruthy()
      unmount()
    }
  })

  it('shows faith actions in their own training group', () => {
    const game = makeState()
    const content = loadContent()
    render(
      <TrainSheet life={game.life} content={content} options={availableActions(game, content)} onAct={() => undefined} onClose={() => undefined} />,
    )
    expect(screen.getByRole('heading', { name: 'Faith' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Pray/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Defy the goddess/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Bargain with the goddess/ })).toBeTruthy()
  })

  it('shows the completed life epitaph on the death screen', () => {
    const content = loadContent()
    const state = makeState({
      life: makeLife({ id: 'epitaph-life', name: 'Mira', alive: false, deathCause: 'health' }),
    })
    const game = finishLife(state, content)
    render(<DeathScreen game={game} content={content} onNewLife={() => undefined} onContinueAs={() => undefined} />)
    expect(screen.getByLabelText('Epitaph').textContent).toBe(game.life.epitaph)
  })
})

it('keeps the original choice index when a magic option is hidden', () => {
  const event = makeEvent({choices:[{label:'Spell',manaCost:1},{label:'Walk'}]})
  let result = ''
  const life = makeLife()
  life.magic.awakened = false
  render(<EventCard content={makeContent()} life={life} event={event} onChoose={(_,id)=>{result=id}}/>)
  screen.getByText('Walk').click()
  expect(result).toBe('1')
})

it('conceals the title and next beat of a secret until its reveal', () => {
  const content = loadContent()
  const arc = content.arcs.find(a=>a.trigger.requires.secret)!
  const life = makeLife({secret:{id:arc.trigger.requires.secret!,revealed:false},arcs:[{id:arc.id,beat:0,nextAt:5,branch:{}}]})
  const {container}=render(<Threads life={life} content={content}/>)
  expect(container.textContent).not.toContain(arc.title)
})
