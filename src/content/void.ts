import type { Effects, GameEvent, Requires } from '../schemas/content'

type Way = [label: string, log: string, effects?: Effects, requires?: Requires]
const place = (id: string, title: string, text: string, ...ways: Way[]): GameEvent => ({
  id, title, text, ageRange: [16, 9999], weight: 0, chainOnly: true, tags: ['void'],
  choices: ways.map(([label, log, effects = {}, requires]) => ({ label, ...(requires ? { requires } : {}), outcomes: [{ chance: 1, log, effects }] })),
})

export const VOID_QUIET = 'void_quiet'

export const voidEvents: GameEvent[] = [
  place('void_street', 'Your Street',
    'It is your street, on a wet Tuesday. The puddles are there. Nobody has stepped in them yet.',
    ['Jump in a puddle', 'The splash goes up and comes down. It is the first thing that has ever happened here.', { happiness: 6 }],
    ['Walk around them', 'You leave them for somebody. You are not sure who. It feels polite.', { kar: 2 }]),
  place('void_kitchen', 'Your Kitchen',
    'The table is laid for a breakfast nobody has eaten. The toast is still bread.',
    ['Sit down for a minute', 'The chair knows you. You get up feeling rested, and slightly early.', { health: 8 }],
    ['Count the plates', 'There is one more than you expected. You put it back exactly where it was.', { luk: 1 }]),
  place('void_shop', 'The Corner Shop',
    'Everything has a price and there is nobody to pay. The bell over the door is still deciding whether to ring.',
    ['Leave money on the counter', 'You take an apple and leave ten gold. The till rings, very quietly, by itself.', { gold: -10, kar: 3 }, { minGold: 10 }],
    ['Take an apple', 'It tastes of the moment before you bite it.', { health: 4, kar: -1 }],
    ['Only look', 'Nothing is out of date. Nothing has had a date.', { happiness: 2 }]),
  place('void_school', 'The Empty School',
    'Every slate in the room says "Tomorrow:" and stops.',
    ['Finish one', 'You write "bring boots". It is the best you can do. It may be the best anyone has done.', { happiness: 4, kar: 1 }],
    ['Read them all', 'Thirty hands, thirty ways of making a T. You will know them again.',
      { mag: 1, remember: { id: 'void_school', text: 'Thirty slates that said "Tomorrow:" and stopped.', tags: ['void'], weight: 2 } }]),
  place('void_shoes', "Someone Else's Boots",
    'There are footprints in the wet road. Large boots, centuries old, all going one way. Beside them, every few yards, are crumbs.',
    ['Follow them a while', 'They go down the hill and round the corner. The stride gets shorter. Whoever it was got tired, and kept walking.',
      { remember: { id: 'void_boots', text: 'Old footprints in the Void, all going one way.', tags: ['void'], weight: 2 } }],
    ['Try one for size', 'Your foot rattles in it. You feel a little braver anyway.', { str: 1 }]),
  place('void_clock', 'The Town Clock',
    'It is one minute to. There is no dust on the key, and the oil on the cogs is fresh.',
    ['Listen to it', 'It ticks, and takes the tick back. Behind one of the windows on the square, a curtain moves.',
      { remember: { id: 'void_clock', text: 'A clock in the Void that somebody keeps wound.', tags: ['void'], weight: 2 } }],
    ['Leave the key alone', 'You put your hands in your pockets. You have the feeling this was noticed, and approved of.', { kar: 1 }]),
  place(VOID_QUIET, 'Nothing Yet',
    'The street is as you left it. So is everything else. Somewhere below, something large leans on something heavy.',
    ['Enjoy the quiet', 'Nobody needs you for anything. You had forgotten what that was like.', { happiness: 4 }],
    ['Sit on the kerb', 'You rest for as long as you like. It takes no time at all.', { health: 10 }]),
]

/** The order things are found in. The quiet street is what is left. */
export const voidOrder = [
  'void_street', 'void_kitchen', 'void_shop', 'void_school', 'void_shoes', 'void_clock',
  'tenant_1', 'tenant_2', 'tenant_3',
]
