# The Missing Tomorrow

Status: the plot was approved in chat on 25 Dec 2026. Items marked **(my call)** were settled while writing this and are open to correction.

## Intent

Give the world items owners, add stronger enemies, an endless dungeon, a void world and one true hero, and make them one story with the lantern mystery already in the game.

The mystery's fifth chapter ends with a tomorrow that arrives on "a perfectly ordinary wet Tuesday" and a door someone is turning from the other side. Nothing in the game reads how the player ended it. This story picks up that door.

## The story in one paragraph

To stop a town's last day, the goddess cut its tomorrow away. That tomorrow, one wet Tuesday, did not vanish. It broke. Thirty splinters fell into the world as weapons, armor and trinkets, and each stops its owner ageing. What was left is **the Void**: a copy of the world where nothing has happened yet. **The Endless Stair** goes down to it. The **Tenant** lives there and wants the day kept empty. Centuries ago the **One True Hero** walked down and has been holding the door shut ever since.

## Goals

- Each of the 30 world items has a named Keeper with their own voice, not a template with the name swapped.
- Meeting a Keeper is rare: 8–12% of lives.
- What one life does to a Keeper, villain or the Hero stays done for later lives in the same save.
- Every part points at the next: Keepers speak of the Stair, the Stair reaches the Void, the Void holds the Hero.

## Non-goals

- No new portraits or pixel art here. Cards use the existing layout.
- No change to the five mystery chapters' text.
- No save version change. Shared progress lives in `world.flags` and `world.deeds`.

## Anti-goals

- A death the player could not see coming. A hopeless fight must say so on the button.
- World items turning back into something bought with gold.
- A finale only reachable after a hundred lives.

## Constraints

From `PRODUCT.md`: original names and text only; wry, warm, short sentences; decisions fit one thumb; locked choices say what they need; no save is ever lost; no pay-to-win. Player-facing cards call the splinters "hours".

## Approaches

1. **Cards on the existing story system, with shared world flags.** Picked. Keepers, villains and the finale are event cards. World flags already survive heirs and new lives.
2. **Keepers as people in the Relationships list.** Richer over time, but they would age, marry and die by rules that contradict who they are.
3. **Keepers as dungeon bosses.** Least work, but you could only fight them, and talking is the point.

## Part 1: The Keepers

**Meeting.** Each life has a fixed chance of one meeting, at an age between 16 and 40. It is decided from the life's own id, so reloading cannot reroll it. At most one per life. A Keeper who is gone, or whose item you already carry, is never picked.

**The card** has four choices:

| Choice | What happens |
|---|---|
| Ask about the hour | You learn what they hold. The world remembers you met, and hears of the Stair. |
| Bargain | A hard check on the Keeper's stat (dc 85). Win: you get the item, lose ten years and 20 health, and the Keeper is gone from this world. Lose: they refuse. |
| Fight | Power 530–559, so only a perfect character with a full party can win; the strongest current boss is 520. The button shows both powers. Win: the item, and the Keeper is gone. Lose narrowly: 10 health left. Lose badly: death, with its own ending. |
| Walk away | Nothing lost. The world remembers you met. |

Bargain and Fight need a free inventory slot, and Bargain needs more than 20 health, so its cost can never kill you. Anything that saves you from a deadly fight elsewhere, such as Second Wind, also works here. A later life that meets a known Keeper gets a different opening line. **(my call)** Ageless races have no years to lose, so they pay only the health.

**World items leave the shop.** Items already owned in existing saves stay owned.

| Item | Keeper | The hour they hold | Asks for | Stat |
|---|---|---|---|---|
| The Last Sunrise | Ansa Dell, who lights lamps at noon | The Tuesday's dawn | A morning you wasted | cha |
| Needle of Fate | Old Pim, tailor | The minute a button came off | A true measurement of yourself | luk |
| The Unwritten Hour | Sister Vellum, librarian of one book | The hour nobody wrote down | A page you are ashamed of | mag |
| Mountain Eater | Dunmar Holt, who misses hills | The noon the quarry bell rang | To be beaten at something | str |
| Horizon String | Ferrin Lisk, retired from distance | A glance out of a window | The farthest place you ever wanted | luk |
| Axis of the Heavens | Magister Oune, who holds very still | The moment the clouds turned | One question she cannot answer | mag |
| Anchor of Creation | Bosk the ferryman | The first step out of bed | Help with a rope | str |
| Fortune’s Debt | Madam Penny, who pays in advance | The hour the rent was due | A debt, forgiven | luk |
| The First Word | Little Ode, nine years old for six centuries | The first "good morning" | A bedtime story | cha |
| Thronebreaker | Harrow, once somebody's king | The hour the court sat empty | That you do not bow | str |
| Carapace of the First Sun | Captain Runa Brand | A warm patch on a stone floor | Someone to stand her watch | str |
| Vestments of Midnight | Father Nocturne, a poor sleeper | The last hour of the day | A quiet night | mag |
| Wings of the North Wind | Etta Gale, postwoman | A letter coming through a door | A delivery made on foot | luk |
| Heart of the Volcano | Orrik Cindermaw, baker | The hour the bread rose | An honest opinion of the bread | cha |
| Citadel of Glass | The Lady Verrine | Light through a clean window | To be seen without flinching | cha |
| Shell of the Deep | Uncle Barnacle, who has not surfaced since | The first puddle | News from the shore | luk |
| The Ivory Sentinel | Sir Emmerant, still on duty | The changing of the guard | To be told his shift is over | cha |
| Shroud of the Red Moon | Widow Sanguine, not a widow yet | The hour a wedding was planned for | A dance | cha |
| Garden of Arms | Hesper Bramble, gardener | The rain on the beans | An hour of weeding | str |
| The Last Bastion | Grandmother Wall | The hour the children came home | That you wipe your feet | cha |
| Loop of Time | Jory Again, who has met you before | The hour that felt like the last one | A joke he has not heard | luk |
| Tear of the Ocean | Merrin Salt, professional mourner | A good cry about nothing | Something worth crying for | cha |
| Eye of the Eclipse | Professor Umber | The minute a cloud crossed the sun | An error in his notes | mag |
| Crown of Roots | Mother Tansy, mostly tree | The hour the cat slept through | To be left alone, politely | cha |
| Star of Winter | Eirwen Frost, ice seller | The first cold breath | Something warm | luk |
| Ouroboros Seal | Mister Coil, his own landlord | Leftovers for lunch | An argument with an end | mag |
| Key to Tomorrow | Wren Latch, locksmith | The click of a front door | The lock you never opened | luk |
| Butterfly of Dawn | Pia Mothwick, collector | A window left open | That she let one go | mag |
| Seven Peaks | The Brothers Seven, of whom one remains | The hour of the family lunch | A seat at a table | str |
| The Falling Sun | Asher Low, who is always leaving | The Tuesday's dusk | A proper goodbye | cha |

## Part 2: The Stair and the Void

- The Stair appears in the dungeon list once a Keeper has spoken of it, or once the first mystery chapter is finished. Before that it is not shown.
- It has no last floor. Danger rises every floor. Every tenth floor is a landing: later lives in the same save start from the deepest landing any life reached. **(my call)** This is what makes floor 100 reachable without one perfect life.
- Reaching floor 100 opens the Void for that save. The Void is a place to visit, with its own cards: your own street, with nobody in it yet.
- Target, checked by simulation: a top-tier life starting at floor 90 reaches floor 100 about half the time.

## Part 3: The villains

- **The Ashen King** escaped the town. If tomorrow comes, so does his death. He becomes a full storyline, building on his one existing card.
- **The Unsigner** crosses names out of the ledger, and those people were never born. A person you know can vanish from your life. You can win them back.
- **The Pale Auctioneer** hunts Keepers and sells their hours. Beating them releases two hours. If they are left alone too long, a Keeper is sold.
- **The Tenant** is met only in the Void.

Each has at least three cards, choices that change the later cards, and an outcome later lives can see.

## Part 4: The Hero and the finale

The One True Hero is a character you meet at the bottom, tired and glad of the company. The finale has three ways out:

| Choice | Needs | What later lives find |
|---|---|---|
| Free the Hero | Three released hours to wedge the door | Tomorrow comes. The Hero is alive in the world and terrible at retirement. |
| Take their place | Nothing | Your next life can walk down and find you holding the door. |
| Let the Tenant out | Nothing | Whole days start going missing until a later life puts it back. |

Each has its own ending. An "hour" is released when its Keeper is gone, however that happened. Mystery chapter 5's three outcomes change the Hero's first words to you.

## Order

Keepers, then Stair and Void, then villains, then Hero and finale. Each part gets its own plan and is playable when it lands.

## Left to the builder

Card wording beyond the table, within the voice rules. Exact danger curves, checked with `npm run sim`. The villains' card-by-card outlines, set in their own plan.
