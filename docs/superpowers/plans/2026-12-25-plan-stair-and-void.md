# The Endless Stair and the Void Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** waiting for approval. Written 25 December 2026.

**Goal:** Add a dungeon with no last floor, whose landings are shared by every life in a save, and open the Void at floor 100.

**Architecture:** The Stair is one more `Dungeon` record, so diving, party, loot and retreat all work as they do now. Two helpers change what differs: where a dive starts and how danger grows. The Void is a yearly action that queues event cards.

**Tech Stack:** TypeScript, Zod, React 19, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-25-missing-tomorrow-design.md` (Part 2)

**Starts from:** `plans-5-to-8`, which holds the Keeper fixes.

## Global Constraints

- Original names and text only. Wry, warm, short sentences. Player-facing cards call the splinters "hours".
- No save version change. New life fields are optional. Shared progress uses `world.flags` (booleans only) and `world.deeds`.
- No death the player could not see coming: every card fight goes through `choice.fight`, which shows both powers and the hopeless warning.
- Locked choices say what they need. Cards fit 375 × 812 with every choice reachable by thumb.
- Edits keep LF line endings. Stage by path, never `git add -A`.
- Every task ends green: `npx vitest run --exclude tests/sim.test.ts --exclude tests/balance.test.ts`, `npm run content:check` and `npx tsc -b`, run side by side.

## Numbers

| What | Value | Why |
|---|---|---|
| Danger on floor f | `25 + 1.6 × f`, rounded | Measured: a life with party power 210 gets from floor 90 to 100 49% of the time. About 1 life in 20 reaches 210 |
| Lives needed to reach floor 100 | about 10, or 29 for the unluckiest tenth | Estimated from the peak power of 1,600 simulated lives. The design forbids "only after a hundred lives" |
| Landings | every 10 floors, no upper limit | Design |
| Gold and XP | as other dungeons, but computed from `min(floor, 5)`; 1 gold per floor; each floor pays once in a life; no guild reputation | Measured: 6 gold up to floor 50 doubled the typical peak gold. The review found repeat climbs paid far more XP than anything else |
| Ways in | from the deepest landing, or from the top | Measured: with only the landing, weak later lives died at once and median age fell by 4 to 5 years |
| Entry | age 16+, no guild needed, from any kingdom, 3 AP | My call: the Stair is under everywhere, and guild ranks would hide the story |
| Void visit | 2 AP, once a year | My call |

## Flags

| Flag | Where | Meaning |
|---|---|---|
| `stair_known` | world | Set when `stair_rumoured` (a Keeper spoke) or `mystery_clue` (chapter 1 finished) is set |
| `stair_landing_<n>` | world | Some life cleared floor n, a multiple of 10 |
| `void_open` | world | Some life cleared floor 100 |
| `void_year` | life | Age at the last visit |
| `void_seen_<id>` | life | This life has seen that Void card |

## Review Focus

- A life dies on floor 57: the next life still starts from landing 50. (Task 2)
- Old saves with neither flag: no Stair, and no error for a missing `deepestFloor` entry. (Task 1)
- War, a demon lord or a world event raises danger everywhere: the Stair is unaffected. (Task 1)
- Floor 100 is cleared and the player keeps going: floor 101 works, and `void_open` is not granted twice. (Task 2)
- The Void is visited with four cards already waiting: the action is locked with "Settle this year's events first". (Task 3)

---

### Task 1: The Stair as a dungeon

**Files:**
- Create: `src/content/stair.ts`
- Modify: `src/content/index.ts`, `src/schemas/content.ts`, `src/engine/{combat,world,year,actions,conditions}.ts`, `tools/content-check.ts`
- Test: `tests/engine/stair.test.ts`

**Interfaces:**
- Produces: `STAIR = 'endless_stair'`; `DungeonSchema.baseDanger?: number` and `DungeonSchema.rewardFloor?: number`
- Produces: `RequiresSchema.minAge?: number`, honoured by `meetsRequires`, which Part 3 also uses
- Produces: `floorDanger` = `(baseDanger ?? 0) + floor × dangerPerFloor`; `resolveFloor` and `diveFloor` pay for `min(floor, rewardFloor ?? floor)`

- [ ] **Step 1: Write failing tests**

```ts
expect(floorDanger(stair, 1)).toBe(27)
expect(floorDanger(stair, 100)).toBe(185)
expect(worldDangerMod(life, warAndDemonLord, content, stair.kingdom)).toBe(1)
expect(diveOption(state())).toBeUndefined()
expect(diveOption(state({ world: { flags: { stair_known: true } } }))).toMatchObject({ enabled: true })
expect(advanceYear(withWorldFlag('stair_rumoured'), content).world.flags.stair_known).toBe(true)
expect(advanceYear(withWorldFlag('mystery_clue'), content).world.flags.stair_known).toBe(true)
// Rewards stop growing at floor 5.
expect(clear(80).gold).toBe(clear(5).gold)
```

- [ ] **Step 2: Run** `npx vitest run tests/engine/stair.test.ts`. Expected: FAIL, no `endless_stair`.
- [ ] **Step 3: Implement.** Record: name "The Endless Stair", `kingdom: 'beneath'`, `floors: 9999`, `bosses: {}`, `dangerPerFloor: 1.6`, `baseDanger: 25`, `goldPerFloor: 1`, `rewardFloor: 5`, `minRank: 'F'`. Text: "Down past the cellar, past the foundations, past where the ground stops. Someone has swept it." `worldDangerMod` returns 1 for `beneath`. The dive option skips the guild, rank, kingdom and "Already conquered" checks for the Stair. `content-check` accepts the `beneath` kingdom for this id only.
- [ ] **Step 4: Run** the test file and the other dungeon tests. Expected: PASS.
- [ ] **Step 5: Commit** "Add the Endless Stair".

### Task 2: Landings and the door at floor 100

**Files:**
- Create: `src/engine/stair.ts`
- Modify: `src/engine/actions.ts`, `src/ui/components/{AdventureSheet,DivePanel}.tsx`
- Test: `tests/engine/stair.test.ts`, `tests/ui/adventure.test.tsx`

**Interfaces:**
- Produces: `startFloor(life: Life, world: GameState['world'], dungeonId: string): number`. For the Stair, the deepest shared landing; otherwise today's `checkpoint(deepest)`
- Produces: `reachFloor(world, floor): GameState['world']`, which sets the landing flag and, at 100, `void_open` plus a deed

- [ ] **Step 1: Write failing tests**

```ts
expect(startFloor(newborn, { ...world, flags: { stair_landing_10: true, stair_landing_50: true } }, STAIR)).toBe(50)
expect(startFloor(life, world, 'mossgrave_hollow')).toBe(checkpoint(life.deepestFloor.mossgrave_hollow ?? 0))
// Clear floor 50, die on 51: the landing survives into the next life.
expect(afterDeath.world.flags.stair_landing_50).toBe(true)
expect(clearFloor(99).world.flags.void_open).toBeFalsy()
expect(clearFloor(100).world.deeds.filter((d) => d.id === 'void_open')).toHaveLength(1)
expect(clearFloor(100, { flags: { void_open: true } }).world.deeds).toHaveLength(0)
```

- [ ] **Step 2: Run** the file. Expected: FAIL, `startFloor` is not defined.
- [ ] **Step 3: Implement.** Replace every `checkpoint(...deepestFloor...)` call in `actions.ts` and `AdventureSheet.tsx` with `startFloor`. `diveFloor` has no way to return a changed world, so `applyAction` calls `reachFloor` after a cleared Stair floor. Logs: "You rest on the landing. Whoever comes next can start from here." and, at 100, "There is a door at the bottom. It opens onto your own street." The button reads `Go down the Endless Stair (from floor 51)`.
- [ ] **Step 4: Run** the engine and adventure tests. Expected: PASS.
- [ ] **Step 5: Commit** "Share the Stair's landings between lives".

### Task 3: Visiting the Void

**Files:**
- Create: `src/content/void.ts`, `src/engine/void.ts`
- Modify: `src/engine/actions.ts`, `src/content/index.ts`, `src/ui/components/AdventureSheet.tsx`, `tools/content-check.ts`
- Test: `tests/engine/void.test.ts`, `tests/content.test.ts`

**Interfaces:**
- Produces: action `{ type: 'visit_void' }`
- Produces: `nextVoidCard(state: GameState, content: Content): string`, the first unseen eligible id in `voidOrder`, else `void_quiet`. Parts 3 and 4 add ids to `voidOrder`

- [ ] **Step 1: Write failing tests**

```ts
expect(option(state())).toBeUndefined()
expect(option(opened)).toMatchObject({ label: 'Visit the Void', enabled: true })
expect(option({ ...opened, pending: ['x'] }).reason).toBe("Settle this year's events first")
expect(option(visitedThisYear).reason).toBe('Once a year')
expect(visit(opened).pending).toEqual(['void_street'])
expect(sixVisits.map((s) => s.pending[0])).toEqual(['void_street', 'void_kitchen', 'void_shop', 'void_school', 'void_shoes', 'void_clock'])
expect(seventhVisit.pending).toEqual(['void_quiet'])
```

- [ ] **Step 2: Run** the file. Expected: FAIL, unknown action.
- [ ] **Step 3: Implement**, with these cards. Each has two or three choices, small effects, and nothing that can kill.

| Id | Title | What you find |
|---|---|---|
| `void_street` | Your Street | "It is your street, on a wet Tuesday. The puddles are there. Nobody has stepped in them yet." |
| `void_kitchen` | Your Kitchen | The table is laid for a breakfast nobody has eaten. The toast is still bread. |
| `void_shop` | The Corner Shop | Everything has a price, and there is nobody to pay. The till rings when you leave money anyway. |
| `void_school` | The Empty School | Every slate says "Tomorrow:" and stops. |
| `void_shoes` | Someone Else's Boots | A second set of footprints, very old, going one way. This hints at the Hero. |
| `void_clock` | The Town Clock | It is one minute to. Somebody has wound it recently. This hints at the Tenant. |
| `void_quiet` | Nothing Yet | Repeatable. +4 happiness, or sit and gain 10 health. |

- [ ] **Step 4: Run** all tests. Expected: PASS.
- [ ] **Step 5: Commit** "Open the Void".

### Task 4: Measure it, and look at it

- [ ] **Step 1:** Add `tests/engine/stair-odds.test.ts`: 4,000 seeded climbs from floor 90 at party power 210 succeed 40–60% of the time, in under 5 seconds.
- [ ] **Step 2:** `tools/sim.ts` enters the Stair when it is offered, and reports `story.stairMedianFloor` and `story.voidPct`.
- [ ] **Step 3:** Run `npm run sim` for seeds 1 to 4 side by side, before and after. Expected: median age at death moves by no more than 3 years, and median gold by no more than 10%. If not, lower `rewardFloor` first, then record the change here.
- [ ] **Step 4:** In the browser at 375 × 812, check the Stair button, a climb across a landing, and the first Void card.
- [ ] **Step 5:** Commit, then have one independent reviewer read the whole branch.

## Also changes

- Sister Vellum's line "Follow the stairs and don't expect a landing" becomes "Follow the stairs and mind the landings", because there now are some.
