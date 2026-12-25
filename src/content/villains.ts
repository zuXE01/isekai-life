import type { ArcDefinition, Choice, Effects, GameEvent, Requires } from '../schemas/content'

type Story = 'ashen_king' | 'unsigner' | 'auctioneer'
const arc = (id: Story, title: string, gaps: [number, number][], requires: Requires = {}): ArcDefinition => ({
  id, title, kind: 'villain', maxActive: 2,
  trigger: { requires: { minAge: 18, worldFlag: ['stair_known'], notWorldFlag: [`${id}_done`, 'tomorrow_came'], ...requires }, chance: 0.02 },
  beats: gaps.map((gap, index) => ({ event: `${id}_${index + 1}`, gap })),
})

export const villainArcs: ArcDefinition[] = [
  arc('ashen_king', 'The Ashen King', [[0, 1], [1, 3], [2, 5]]),
  arc('unsigner', 'The Unsigner', [[0, 1], [1, 2], [1, 3]], { anyRole: ['friend', 'sibling'] }),
  arc('auctioneer', 'The Pale Auctioneer', [[0, 1], [1, 4], [2, 5]]),
]

/** Remember a choice, then move to the next card. */
const on = (id: Story, key: string, value: string): Pick<Effects, 'arc'> => ({ arc: { branch: id, key, value, advance: id } })
/** Remember how it ended, and end it. */
const over = (id: Story, value: string): Pick<Effects, 'arc'> => ({ arc: { branch: id, key: 'ending', value, end: id, outcome: value } })
const deed = (id: string, text: string, ...flags: string[]): Pick<Effects, 'deed'> => ({ deed: { id, text, flags } })

type Extra = Pick<Choice, 'requires' | 'locked'>
type Result = [log: string, effects: Effects]
const plain = (label: string, [log, effects]: Result, extra: Extra = {}): Choice =>
  ({ label, ...extra, outcomes: [{ chance: 1, log, effects }] })
const result = ([log, effects]: Result) => ({ log, effects })
const test = (label: string, stat: 'str' | 'mag' | 'cha' | 'luk', dc: number, good: Result, bad: Result, extra: Extra = {}): Choice =>
  ({ label, ...extra, check: { stat, dc }, success: result(good), failure: result(bad) })
const fight = (label: string, power: number, good: Result, bad: Result, extra: Extra = {}): Choice =>
  ({ label, ...extra, fight: { power, cause: 'villain' }, success: result(good), failure: result(bad) })

const card = (story: Story, beat: 1 | 2 | 3, title: string, text: string, choices: Choice[], requires: Requires = {}): GameEvent => ({
  id: `${story}_${beat}`, title, text, ageRange: [18, 9999], weight: 0, chainOnly: true, tags: ['arc', 'villain'],
  requires: { arcActive: story, ...requires }, choices,
})

const kingDone = 'ashen_king_done'
const ashenKing: GameEvent[] = [
  card('ashen_king', 1, 'The Ashen King, Again',
    'He has been beaten before. It never takes. His army is at the river, and his soldiers cast no shadows at breakfast.', [
      test('Hold the bridge', 'str', 65,
        ['The bridge held. So did you, mostly. Across the water, someone in a grey crown took off a glove and saluted.',
          { xp: 60, happiness: 6, ...on('ashen_king', 'way', 'held') }],
        ['The bridge went, and you went with it. You climbed out downstream with one boot and a fish.',
          { health: -20, ...on('ashen_king', 'way', 'lost') }], { requires: { minHealth: 21 } }),
      test('Ask a prisoner what he wants', 'cha', 65,
        ['"Him? Nothing," said the prisoner. "He wants it to stay evening." You gave your name, to be polite. It was passed along.',
          { xp: 40, ...on('ashen_king', 'way', 'asked') }],
        ['The prisoner asked what you wanted. You talked for an hour. In the morning the cell was empty, except for some ash.',
          { happiness: -4, ...on('ashen_king', 'way', 'fooled') }]),
      plain('Leave it to others',
        ['Others went. They won, as others always do. You had a quiet year and tried not to count the breakfasts.', over('ashen_king', 'left')]),
    ]),
  card('ashen_king', 2, 'A Man With a Calendar',
    'His tent holds one chair, and a calendar with a single page.{if:ashen_king.way=held| "You\'re the one from the bridge," says the Ashen King. "That was well stood."}{if:ashen_king.way=asked| "Sit," says the Ashen King, and uses your name.} Everything he touches leaves a grey thumbprint.', [
      plain('Tear out the page',
        ['It said TUESDAY. He watched it burn, and it left no ash at all. "That was the only one," he said, very quietly.',
          { kar: -2, ...on('ashen_king', 'talk', 'torn') }]),
      plain('Ask about the town',
        ['"I was mayor," he said. "I ran. Out through the last evening, before she shut it. This is what the evening left on me." He offered you the chair.',
          { kar: 2, ...on('ashen_king', 'talk', 'asked') }]),
    ]),
  card('ashen_king', 3, 'The Last Evening',
    'He is alone on a hill, facing the wrong way for the sunset. "If Wednesday comes," says the Ashen King, "I\'m in it for about a minute."{if:ashen_king.talk=torn| He has kept the torn edge of the page.}', [
      fight('Fight him', 200,
        ['He came apart like a log that had only looked whole. This time nobody will be meeting him again by spring.',
          { xp: 150, gold: 200, happiness: 8, ...over('ashen_king', 'beaten'), ...deed(kingDone, 'Beat the Ashen King, and this time it took.', kingDone) }],
        ['You hit him, and it was like hitting a fireplace. He walked off into the evening, which waited for him.',
          { happiness: -5, ...over('ashen_king', 'lost') }]),
      test('Sit with him until dark', 'cha', 60,
        ['You talked about gutters, mostly. He had meant to get the gutters done. When it was dark he handed you his crown, and there was nobody holding it.',
          { kar: 8, happiness: 6, ...over('ashen_king', 'mercy'), ...deed(kingDone, 'Sat with the Ashen King until it was dark.', kingDone, 'ashen_king_mercy') }],
        ['You said something hopeful about tomorrow. It was the wrong word. He got up, and the hill was only a hill.',
          { happiness: -4, ...over('ashen_king', 'lost') }],
        { requires: { arcBranch: { id: 'ashen_king', key: 'talk', value: 'asked' } }, locked: 'Needs his trust' }),
      plain('Walk away', ['You left him the view. He did not seem to be enjoying it.', over('ashen_king', 'left')]),
    ]),
]

const clerkDone = 'unsigner_done'
const unsigner: GameEvent[] = [
  card('unsigner', 1, 'A Gap at the Table',
    'You have laid one plate too many. You nearly remember why.', [
      plain('Keep the plate',
        ['You turned it over. There was a name scratched underneath, in handwriting you used to tease somebody about.', {
          unwrite: true, happiness: -8, ...on('unsigner', 'plate', 'kept'),
          remember: { id: 'unsigner_plate', text: 'A plate with {unwritten} scratched underneath.', tags: ['villain'], weight: 3 },
        }]),
      plain('Put it away',
        ['You put it back on the shelf. The table looked tidier. You sat there until the food was cold.',
          { unwrite: true, happiness: -3, ...on('unsigner', 'plate', 'away') }]),
    ], { anyRole: ['friend', 'sibling'] }),
  card('unsigner', 2, 'The Office of Corrections',
    'The clerk is very tidy and already has your file open. "One town won\'t balance," they say, "so I take the difference from elsewhere. Nobody was hurt. Nobody was anybody."', [
      test('Steal the ledger page', 'luk', 65,
        ['You left with it up your sleeve. One line had been scraped so thin that you could see your fingers through it.',
          { luk: 1, happiness: 4, ...on('unsigner', 'office', 'stolen') }],
        ['"That is a copy," said the clerk, without looking up. They charged you for it.', { gold: -50, ...on('unsigner', 'office', 'caught') }]),
      test('Argue the sum', 'mag', 65,
        ['You found the mistake on the second page. The clerk went pink. "I shall have to look into that," they said, and stamped nothing for a whole minute.',
          { mag: 1, happiness: 4, ...on('unsigner', 'office', 'argued') }],
        ['You carried the one. The clerk showed you, kindly, where it should have gone.', { happiness: -4, ...on('unsigner', 'office', 'corrected') }]),
      plain('Accept the correction · They are gone for good',
        ['"Very sensible," said the clerk. On the way home you kept leaving room on the path for someone.',
          { happiness: -6, kar: -3, ...over('unsigner', 'accepted') }]),
    ]),
  card('unsigner', 3, 'Sign Here',
    'The ledger is open on the counter. One line is blank, and there is a pen. {if:unsigner.office=stolen|The page you stole has been put back, and ironed. }{if:unsigner.office=argued|The sum on the second page has been crossed out, twice. }The clerk has gone to see about some tea.', [
      test('Read the name off the plate you kept', 'cha', 65,
        ['You copied it out, wobbly S and all. The clerk came back, read the line twice and sighed. "Well," they said. "It\'s in ink."',
          { rewrite: true, happiness: 12, ...over('unsigner', 'written'), ...deed(clerkDone, 'Wrote a name back into the Unsigner\'s ledger.', clerkDone) }],
        ['Your hand shook, and it came out as somebody else. The clerk blotted it and shut the book.', { happiness: -12, ...over('unsigner', 'lost') }],
        { requires: { arcBranch: { id: 'unsigner', key: 'plate', value: 'kept' } }, locked: 'Needs the plate you put away' }),
      test('Write their name from memory', 'cha', 75,
        ['You did not know it until the pen was moving. Then you knew the laugh as well, and the terrible hat.',
          { rewrite: true, happiness: 12, ...over('unsigner', 'written'), ...deed(clerkDone, 'Wrote a name back into the Unsigner\'s ledger.', clerkDone) }],
        ['You wrote three names and none of them turned round. The clerk took back the pen.', { happiness: -12, ...over('unsigner', 'lost') }]),
      plain('Sign your own name instead · costs {toll:10}',
        ['The sum came out even. The clerk checked it, checked you, and for the first time looked sorry about the arithmetic.',
          { rewrite: true, yearsLost: 10, agelessHealth: 30, kar: 6, ...over('unsigner', 'traded'), ...deed(clerkDone, 'Paid the Unsigner with their own years.', clerkDone) }]),
      plain('Put the pen down',
        ['You put it down exactly parallel to the edge of the desk. The clerk will like that.', { happiness: -10, ...over('unsigner', 'left') }]),
    ]),
]

const saleDone = 'auctioneer_done'
const invited = deed('auctioneer_known', 'Was sent a paddle by the Pale Auctioneer.', 'auctioneer_known')
const freed = (text: string): Effects => ({ releaseHours: 3, happiness: 8, ...over('auctioneer', 'closed'), ...deed(saleDone, text, saleDone) })
const auctioneer: GameEvent[] = [
  card('auctioneer', 1, 'Lot Thirty-One',
    'An invitation comes, with a paddle. Your name is already on the paddle. The Pale Auctioneer never raises their voice, because the room always leans in. "Lot thirty-one," they say. "One hour. Barely used."', [
      plain('Bid on it · 200 gold',
        ['You were outbid by a man who was late for something. But you saw how it works: they find a Keeper, they sell the hour, and the Keeper stops.',
          { gold: -200, luk: 1, ...invited, ...on('auctioneer', 'sale', 'bid') }], { requires: { minGold: 200 } }),
      test('Look behind the curtain', 'luk', 65,
        ['Shelves, floor to ceiling, mostly empty. Each one has a label with somebody\'s name on it.', { xp: 40, ...invited, ...on('auctioneer', 'sale', 'peeked') }],
        ['Behind the curtain was a second curtain, and behind that was the Auctioneer. "The cloakroom is on the left," they murmured.',
          { happiness: -3, ...invited, ...on('auctioneer', 'sale', 'caught') }]),
      plain('Leave', ['You left the paddle on your chair. On the way out you heard it go for eleven gold.', { ...invited, ...over('auctioneer', 'left') }]),
    ]),
  card('auctioneer', 2, 'The Back Room',
    'Hours in jars, all along the wall. A dawn. A lunch. One of them is ticking at you.', [
      test('Swap the labels', 'luk', 60,
        ['You swapped nine before the footsteps came. Somebody is going to pay a fortune for a lunch and get the washing-up.',
          { ...on('auctioneer', 'labels', 'swapped') }],
        ['You dropped a lid. It rolled all the way to a very clean pair of shoes.', { health: -10, ...on('auctioneer', 'labels', 'caught') }], { requires: { minHealth: 11 } }),
      test('Warn the Keepers', 'cha', 65,
        ['You wrote thirty letters. A few came back with corrections. All of them moved house.',
          { kar: 5, ...on('auctioneer', 'labels', 'warned'), ...deed('auctioneer_warned', 'Warned the Keepers about the Pale Auctioneer.') }],
        ['You wrote thirty letters. The Auctioneer returned them, unopened, with the postage made up.', { happiness: -4, ...on('auctioneer', 'labels', 'returned') }]),
      plain('Keep your hands in your pockets', ['You counted the full jars instead. It did not take long. It felt long.', on('auctioneer', 'labels', 'looked')]),
    ]),
  card('auctioneer', 3, 'Going, Going',
    'The paddle comes back in the post. This time it says LOT THIRTY-TWO{if:auctioneer.sale=bid|, with your two hundred gold taken off}{if:auctioneer.sale=peeked|, and there is a new curtain}. The room is already leaning in. The next lot is you.', [
      fight('Climb onto the block and fight', 200,
        ['You took the gavel off them and used it once. The jars all rang. Then, one by one, they were empty, and it was a little lighter outside.',
          freed('Broke up the Pale Auctioneer\'s last sale.')],
        ['"Sold," they said, before you had landed one. The room was very polite about it.', { happiness: -6, ...over('auctioneer', 'lost') }]),
      fight('Fight while the labels are wrong', 160,
        ['They reached for a stolen midnight and got somebody\'s lunch. You did the rest.', freed('Broke up the Pale Auctioneer\'s last sale.')],
        ['They reached for a stolen midnight and found it on the second try. Then it was dark.', { happiness: -6, ...over('auctioneer', 'lost') }],
        { requires: { arcBranch: { id: 'auctioneer', key: 'labels', value: 'swapped' } } }),
      plain('Outbid the room · 800 gold',
        ['You bought yourself, and then the shelf, and then the building. "Pleasure," whispered the Auctioneer, with nothing left to sell. You opened every jar.',
          { ...freed('Outbid the Pale Auctioneer for everything on the shelf.'), gold: -800 }], { requires: { minGold: 800 } }),
      plain('Slip out', ['You ducked under the last row. Behind you, the room bought your chair.', over('auctioneer', 'left')]),
    ]),
]

export const villainEvents: GameEvent[] = [...ashenKing, ...unsigner, ...auctioneer]

const inVoid = (n: 1 | 2 | 3, title: string, text: string, choices: Choice[]): GameEvent => ({
  id: `tenant_${n}`, title, text, ageRange: [16, 9999], weight: 0, chainOnly: true, tags: ['void', 'villain'], choices,
})
const met = deed('tenant_met', 'Met somebody living in the day that never came.', 'tenant_met')

/** Found in the Void after the clock, in this order. Only the finale can move them out. */
export const tenantEvents: GameEvent[] = [
  inVoid(1, 'Someone Lives Here',
    'A pair of slippers waits by a door that was never yours. The door opens. "Ah," says the Tenant. "You\'ll be the noise."', [
      plain('Apologise', ['"Thank you," says the Tenant, and means it. "Most people explain." They turn the clock back a minute, for the one you used.', { kar: 1, ...met }]),
      plain('Ask how long they have been here',
        ['"Since it was empty," says the Tenant. "I have only ever wanted somewhere that stayed that way." They look at your boots, and then at the floor.', { mag: 1, ...met }]),
    ]),
  inVoid(2, 'House Rules',
    '"No whistling. No mornings," says the Tenant. "It\'s not much to ask." They hold out a key. "There is a room, if you would like to be left alone. People do."', [
      plain('Take the key',
        ['The room is exactly as warm as you like. Nothing in it will ever need doing. You catch yourself staying a little too long.',
          { happiness: 15, flag: { tenant_key: true }, ...deed('tenant_bargained', 'Took a room in the Void, and its key.', 'tenant_bargained') }]),
      plain('Refuse', ['"No," says the Tenant, sadly. "You have the look of somebody who opens curtains."', { kar: 2 }]),
      plain('Knock over the milk', ['It goes everywhere. It is the loudest thing that has ever happened here. It is very satisfying.', { kar: -5, happiness: 6 }]),
    ]),
  inVoid(3, 'Notice to Quit',
    'At the end of the road there is a door standing on its own. It shakes a little. Someone is leaning on the far side of it. The Tenant would like you to stop looking at it.', [
      fight('Fight the Tenant', 300,
        ['They fold up like a chair. They will be back; it is their house. A jar rolls out of one slipper, with an hour in it. You let it go. Behind the door somebody says, "Hello?"',
          { xp: 150, happiness: 6, releaseHours: 1 }],
        ['The Tenant shows you out. All the way out. You are on the stairs before you notice that your feet have stopped touching anything.', { happiness: -5 }]),
      plain('Hold the key up',
        ['The Tenant looks at the key for some time. "I did give you that," they say, and stand aside. Behind the door somebody coughs, and tries to make it sound casual.', { luk: 1 }],
        { requires: { flag: ['tenant_key'] }, locked: "Needs the Tenant's key" }),
      plain('Say you will be back', ['"Everyone says that," says the Tenant. From behind the door, quite clearly, somebody says, "Good."', { happiness: 2 }]),
    ]),
]
