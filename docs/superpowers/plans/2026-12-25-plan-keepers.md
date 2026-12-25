# Keepers of the World Items Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give all 30 world items an overpowered Keeper who can be met, talked to, bargained with or fought, in about 1 life in 10.

**Architecture:** A content table (`keepers.ts`) generates two event cards per Keeper: first meeting and later-life meeting. A pure engine module decides from the life's id whether, when and whom you meet, and `advanceYear` queues the card. Three small additions to the card format (`fight`, `gainItem`, `inventorySpace`) carry the outcomes. World flags carry the result to later lives.

**Tech Stack:** TypeScript, Zod, React 19, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-25-missing-tomorrow-design.md` (Part 1)

## Global Constraints

- Original names and text only. Wry, warm, short sentences. Player-facing cards call the splinters "hours".
- 8–12% of lives meet a Keeper, at most one per life, at an age between 16 and 40.
- Keeper power is 600–890: `600 + 10 * index` in table order. Bargain dc is 85.
- No save version change. Shared progress uses `world.flags` and `world.deeds` only.
- The meeting roll never consumes the gameplay random stream.
- Edits keep LF line endings.
- `src/schemas/content.ts`, `src/engine/{conditions,effects}.ts` and `tools/content-check.ts` had uncommitted edits by someone else on 25 Dec 2026. Do not start until those are committed or the user says how to handle them. Stage by path, never `git add -A`.

## Flags

| Flag | Where | Meaning |
|---|---|---|
| `keeper_met` | life | This life has had its meeting |
| `keeper_<itemId>_known` | world | Some life met this Keeper |
| `keeper_<itemId>_gone` | world | The Keeper is gone and the hour is released |
| `stair_rumoured` | world | A Keeper spoke of the Stair; Part 2 reads it |

## Review Focus

- Full bags (20 items): Bargain and Fight are locked with "Needs a free bag slot"; no item is silently lost. (Task 1)
- An old save already carrying a world item: its Keeper is never picked. (Task 3)
- All 30 Keepers gone: years advance normally with no card. (Task 3)
- Reloading before the meeting: the same Keeper appears at the same age. (Task 3)
- The meeting year already has four cards waiting: the Keeper comes the next year instead of being lost. (Task 4)

---

### Task 1: Card format: fights, item rewards and bag space

**Files:**
- Modify: `src/schemas/content.ts`, `src/engine/conditions.ts`, `src/engine/effects.ts`, `src/engine/resolve.ts`, `src/engine/combat.ts`, `tools/content-check.ts`
- Test: `tests/engine/fight.test.ts`, `tests/schemas.test.ts`

**Interfaces:**
- Produces: `RequiresSchema.inventorySpace?: boolean`; `EffectsSchema.gainItem?: string`; `ChoiceSchema.fight?: { power: number }`, used with the existing `success` and `failure`
- Produces: `resolveCardFight(life: Life, content: Content, power: number, rng: Rng): 'win' | 'driven' | 'deadly'` in `combat.ts`

- [ ] **Step 1: Write failing tests**

```ts
const card = (fight: { power: number }): GameEvent => ({
  id: 'brawl', title: 'Brawl', text: 'x', ageRange: [0, 200], weight: 0, chainOnly: true,
  choices: [{ label: 'Fight', fight, requires: { inventorySpace: true },
    success: { effects: { gainItem: 'relic' } }, failure: { effects: {} } }],
})
// Content holds one item 'relic'. State is newGame-shaped with pending ['brawl'], health 80.

it('wins against a power far below yours and gives the item', () => {
  const { state } = resolveChoice(stateWith(card({ power: 0 })), content, 0)
  expect(state.life.inventory.map(i => i.itemId)).toEqual(['relic'])
})
it('kills you, as a duel, against a power far above yours', () => {
  const { state } = resolveChoice(stateWith(card({ power: 890 })), content, 0)
  expect(state.life).toMatchObject({ alive: false, deathCause: 'duel' })
  expect(state.life.inventory).toEqual([])
})
it('leaves you at 10 health on a narrow loss', () => {
  // Fixed rng stub: d100 returns 30; power equals combatPower + partyBonus, so score is 30.
  expect(resolveCardFight(life, content, even, stub(30))).toBe('driven')
  expect(resolveCardFight(life, content, even, stub(50))).toBe('win')
  expect(resolveCardFight(life, content, even, stub(19))).toBe('deadly')
})
it('locks the choice when the bags are full', () => {
  expect(choiceBlockReason(lifeWith20Items, choice, content)).toBe('Needs a free bag slot')
})
```

In `schemas.test.ts`: a choice with both `fight` and `check`, or with `fight` and `outcomes`, fails to parse; `fight` with `success` and `failure` parses.

- [ ] **Step 2: Run** `npx vitest run tests/engine/fight.test.ts tests/schemas.test.ts` — expect FAIL.

- [ ] **Step 3: Implement**
  - The choice refinement allows exactly one of `check`, `fight`, `outcomes`.
  - `resolveCardFight` scores `d100 + combatPower(life, content, 'duel') + partyBonus(life) - power`: ≥50 win, ≥20 driven, else deadly. These are the boss thresholds.
  - `resolveChoice`: win applies `success`. Driven applies `failure` and sets health to `min(health, 10)`. Deadly applies `failure`, then sets `alive: false`, `deathCause: 'duel'`; the existing `secondDawn` wrapper still runs.
  - `gainItem` calls `addItem` and logs `You received <name>.`
  - `inventorySpace` is checked in both `meetsRequires` and `choiceBlockReason` against `INVENTORY_MAX`.
  - `content-check`: report `event "<id>": gainItem "<item>" does not exist`.

- [ ] **Step 4: Run** the same command — expect PASS. Then `npx tsc -b` — expect no errors.

- [ ] **Step 5: Commit** `add fights and item rewards to event cards`

### Task 2: The Keepers' cards

**Files:**
- Create: `src/content/keepers.ts`
- Modify: `src/content/index.ts`, `src/content/arsenal.ts`, `src/content/regalia.ts`, `tools/content-check.ts`
- Test: `tests/engine/keepers.test.ts`; update `tests/engine/arsenal.test.ts`, `tests/engine/regalia.test.ts`

**Interfaces:**
- Consumes: `fight`, `gainItem`, `inventorySpace` from Task 1
- Produces: `interface Keeper { itemId: string; name: string; stat: StatKey; power: number; meeting: string; again: string; hour: string; accepts: string; refuses: string; falls: string }`
- Produces: `keepers: Keeper[]` in the spec table's order, and `keeperEvents: GameEvent[]` with ids `keeper_<itemId>` and `keeper_<itemId>_again`

- [ ] **Step 1: Write failing tests**

```ts
it('gives every world item exactly one Keeper', () => {
  const world = content.items.filter(i => i.weaponRank === 'World' || i.gearRank === 'World').map(i => i.id)
  expect(keepers.map(k => k.itemId).sort()).toEqual(world.sort())
  expect(new Set(keepers.map(k => k.name)).size).toBe(30)
})
it('writes each Keeper by hand', () => {
  for (const field of ['meeting', 'again', 'hour', 'accepts', 'refuses', 'falls'] as const) {
    // Blank out names so a template with the name swapped counts as a repeat.
    const lines = keepers.map(k => k[field].replaceAll(k.name, '').replaceAll(itemName(k), ''))
    expect(new Set(lines).size).toBe(30)
  }
})
it('is stronger than every boss', () => {
  expect(keepers.map(k => k.power)).toEqual(keepers.map((_, i) => 600 + 10 * i))
  expect(Math.min(...keepers.map(k => k.power))).toBeGreaterThan(Math.max(...content.bosses.map(b => b.power)))
})
it('keeps world items out of the shop', () => {
  expect(content.items.filter(i => (i.weaponRank === 'World' || i.gearRank === 'World') && i.shop)).toEqual([])
})
```

- [ ] **Step 2: Run** `npx vitest run tests/engine/keepers.test.ts` — expect FAIL.

- [ ] **Step 3: Write `keepers.ts`.** Names, hours, asks and stats come from the spec table. `meeting` and `again` are 2–4 short sentences; `meeting` shows who they are and what they ask for, and `again` shows they remember an earlier life. `hour` is what they tell you and mentions stairs that go down without stopping. The other three are one or two sentences. Each generated card is `chainOnly`, weight 0, ageRange `[16, 9999]`, tags `['keeper']`, with these choices:

| Label | Requires | Result |
|---|---|---|
| `Ask about the hour` | none | `hour`; `remember` id `keeper_<itemId>`, tags `['keeper']`, weight 2; deed flags `_known`, `stair_rumoured` |
| `Bargain · ten years of your life` | `inventorySpace` | check `{ stat, dc: 85 }`. Success: `accepts`, `gainItem`, health −20, life flag `shortened`, deed flags `_known`, `_gone`. Failure: `refuses`, happiness −3, deed flag `_known` |
| `Fight` | `inventorySpace` | `fight: { power }`. Success: `falls`, `gainItem`, kar −5, deed flags `_known`, `_gone`. Failure: `refuses`, deed flag `_known` |
| `Walk away` | none | deed flag `_known` |

- [ ] **Step 4: Wire in.** Parse `keeperEvents` in `loadContent`. Remove `shop: true` from world items in `arsenal.ts` and `regalia.ts`, keeping `price`. In `content-check`, treat events tagged `keeper` as queued by the engine.

- [ ] **Step 5: Update the two old tests.** They expect world items in S+ stock. Change them to expect none at S+, and take the world items for the bonus and scaling checks from `content.items`.

- [ ] **Step 6: Run** `npx vitest run tests/engine tests/content.test.ts` and `npm run content:check` — expect PASS and no problems.

- [ ] **Step 7: Commit** `give every world item a Keeper`

### Task 3: Who you meet, and when

**Files:**
- Create: `src/engine/keepers.ts`
- Test: `tests/engine/keepers.test.ts`

**Interfaces:**
- Consumes: `keepers` from Task 2; `createRng` from `rng.ts`
- Produces: `KEEPER_CHANCE = 0.12`; `keeperVisit(state: GameState): string | undefined`, the card id due now

- [ ] **Step 1: Write failing tests**

```ts
it('is fixed by the life, so a reload cannot reroll it', () => {
  expect(keeperVisit(state)).toBe(keeperVisit(structuredClone(state)))
  expect(state.rngState).toBe(before)
})
it('comes once per life, and never before 16', () => {
  expect(keeperVisit(at(meetingLife, 15))).toBeUndefined()
  expect(keeperVisit(at(meetingLife, 40))).toMatch(/^keeper_/)
  expect(keeperVisit(withFlag(at(meetingLife, 40), 'keeper_met'))).toBeUndefined()
})
it('uses the second card once the world knows the Keeper', () => {
  expect(keeperVisit(knownWorld)).toMatch(/_again$/)
})
it('skips Keepers who are gone or whose item you carry', () => {
  expect(keeperVisit(onlyLeft('world_sword'))).toBe('keeper_world_sword')
  expect(keeperVisit(carrying(onlyLeft('world_sword'), 'world_sword'))).toBeUndefined()
  expect(keeperVisit(allGone)).toBeUndefined()
})
it('chooses about 12% of 10,000 life ids', () => {
  expect(share).toBeGreaterThan(0.11); expect(share).toBeLessThan(0.13)
})
```

- [ ] **Step 2: Run** `npx vitest run tests/engine/keepers.test.ts` — expect FAIL.

- [ ] **Step 3: Implement `keeperVisit`.** Hash `life.id + '/keeper'` the way `selectYear` in `shop.ts` does and seed `createRng` with it. Draw in this order: `chance(KEEPER_CHANCE)`, `int(16, 40)` for the age, then `int(0, n - 1)` over the remaining Keepers. Return a card whenever `age >= target`, so ten-year taps and older heirs are not skipped.

- [ ] **Step 4: Run** the same command — expect PASS.

- [ ] **Step 5: Commit** `decide Keeper meetings from the life id`

### Task 4: Queue the meeting

**Files:**
- Modify: `src/engine/year.ts`
- Test: `tests/engine/year.test.ts`, `tests/engine/heir.test.ts`

**Interfaces:**
- Consumes: `keeperVisit(state)` from Task 3

- [ ] **Step 1: Write failing tests**
  - `queues the Keeper and marks the life`: after `advanceYear` in the meeting year, `pending` contains the card once and `life.flags.keeper_met` is `true`.
  - `waits a year when four cards are already due`: with four due chains, `pending` has no Keeper card and `keeper_met` is unset; after clearing `pending` and advancing again, the card is there.
  - `an heir's world remembers`: bargain successfully, finish the life, call `continueAsHeir`; `world.flags.keeper_<itemId>_gone` is `true`.

- [ ] **Step 2: Run** `npx vitest run tests/engine/year.test.ts tests/engine/heir.test.ts` — expect FAIL.

- [ ] **Step 3: Implement.** In `advanceYear`, after `basePending` is built: if it has fewer than 4 cards and `keeperVisit` returns an id, append it and set `keeper_met`. Do this before `storyStep`, so its limit counts the card.

- [ ] **Step 4: Run** the same command — expect PASS.

- [ ] **Step 5: Commit** `let Keepers find you`

### Task 5: Honest warning on the fight button

**Files:**
- Modify: `src/ui/components/EventCard.tsx`
- Test: `tests/ui/keeper-card.test.tsx`

**Interfaces:**
- Consumes: `choice.fight.power`; `combatPower(life, content, 'duel') + partyBonus(life)`

- [ ] **Step 1: Write a failing test.** Render a Keeper card with power 600 for a fixture life. The Fight button's text contains `Their power 600 · yours <n>` and `You will almost certainly die`. With power 0, the warning is absent and the powers still show.

- [ ] **Step 2: Run** `npx vitest run tests/ui/keeper-card.test.tsx` — expect FAIL.

- [ ] **Step 3: Implement** using the existing `reason` span style. Show the warning when even a roll of 100 scores below 20, or when at least 80 of the 100 rolls are deadly.

- [ ] **Step 4: Run** the same command — expect PASS. Open the game at 375 px wide and check the button text wraps without overflowing.

- [ ] **Step 5: Commit** `warn before a hopeless fight`

### Task 6: Prove the rarity and run everything

**Files:**
- Modify: `tools/sim.ts`, `tests/sim.test.ts`

**Interfaces:**
- Produces: `SimReport.story.keeperMetPct: number`

- [ ] **Step 1: Write a failing test:** `keeperMetPct` is between 8 and 12 in the test's existing simulation. If that run has too few lives for a stable figure, raise the lives for this check only.

- [ ] **Step 2: Implement** by counting lives with `flags.keeper_met`. If the figure is outside 8–12, change `KEEPER_CHANCE` and the range in Task 3's last test to match.

- [ ] **Step 3: Run** `npx vitest run`, `npm run content:check`, `npm run sim` and `npm run build`. Expect all to pass. Compare median age and death causes with a run from before Task 1 and report any shift.

- [ ] **Step 4: Commit** `measure how often Keepers appear`
