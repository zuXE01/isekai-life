# The Villains Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** waiting for approval. Written 25 December 2026.

**Goal:** Add four villains whose stories later lives can see: the Ashen King, the Unsigner, the Pale Auctioneer and the Tenant.

**Architecture:** The first three are three-beat storylines on the existing arc system, so they appear in the Threads list and fade politely if ignored. The Tenant is a run of Void cards. Three small effects carry what cards cannot do yet: unwriting a person, bringing them back, and releasing hours.

**Tech Stack:** TypeScript, Zod, React 19, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-25-missing-tomorrow-design.md` (Part 3)

**Starts from:** Part 2 finished (`stair_known`, `minAge`, `voidOrder`).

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
| Starts | age 18+, `stair_known`, 2% a year each (measured; 3% met two in three lives), at most two storylines at once (today's limit) | Most long lives meet one or two villains |
| Fight power | Ashen King 200, Auctioneer 200 (160 after the swap), Tenant 300. Measured: at 230 and 240 almost nobody finished them | Below every Keeper. About 1 life in 50 reaches 260, so fighting is for strong lives and each villain has another way out |
| Checks | dc 60–75 | An average life fails about half the time and can try again in a later life |
| Auctioneer's sales | one Keeper every 20 world years while they are known and unbeaten | Slow enough to see coming; each sale makes the news |

## Flags

| Flag | Meaning, all in `world` |
|---|---|
| `ashen_king_done`, `unsigner_done`, `auctioneer_done` | Finished; the storyline never starts again in this save |
| `ashen_king_mercy` | He was talked round instead of beaten; Part 4 reads it |
| `auctioneer_known` | Sales have begun |
| `keeper_<itemId>_sold` | That Keeper's hour is on the Auctioneer's shelf |
| `tenant_met`, `tenant_bargained` | Part 4 reads both |

## Two decisions for you

1. **A sold hour is locked away, not released.** The design says an hour is released when its Keeper is gone, however that happened. Read literally, ignoring the Auctioneer would help you win. In this plan a sold hour counts only once the Auctioneer is beaten, which frees every sold hour plus two more.
2. **The Unsigner never takes a spouse or a child.** They take a friend or a sibling. Losing a child to a random card felt cruel instead of sad. Easy to widen.

## Review Focus

- The life ends while someone is unwritten: the heir's family has no gap and nothing crashes. (Task 1)
- The unwritten person was in your party: party power drops, and returning does not add a fourth member. (Task 1)
- Fewer than two Keepers are left when the Auctioneer falls: release what there is. (Task 1)
- The Keeper on your pending card is sold before you answer it: that Keeper is skipped by the sale. (Task 4)
- The person's own card is pending when they vanish: names fall back to "someone". (Task 1)

---

### Task 1: Three new effects

**Files:**
- Modify: `src/schemas/{content,state}.ts`, `src/engine/{effects,resolve,people,keepers,heir}.ts`, `tools/content-check.ts`
- Test: `tests/engine/villains.test.ts`

**Interfaces:**
- Produces: `EffectsSchema.unwrite?: true`, `rewrite?: true`, `releaseHours?: number`; `life.unwritten?: Person`
- Produces in `keepers.ts`: `releasedHours(world): number` (count of `_gone`), `releaseHours(world, count, rng): world`, `sellHour(state, rng): GameState`
- Produces: `{unwritten}` in `fillNames`, falling back to "someone"

- [ ] **Step 1: Write failing tests**

```ts
const gone = applyEffects(withPeople(friend70, friend20, spouse, child), { unwrite: true }, content).life
expect(gone.unwritten?.id).toBe(friend70.id)             // closest friend, then sibling
expect(gone.people.map((p) => p.id)).not.toContain(friend70.id)
const back = applyEffects(gone, { rewrite: true }, content).life
expect(back.people.find((p) => p.id === friend70.id)).toMatchObject({ affinity: 90, inParty: false })
expect(back.unwritten).toBeUndefined()
expect(applyEffects(withPeople(spouse), { unwrite: true }, content).life.unwritten).toBeUndefined()
expect(releasedHours(releaseHours(world, 2, rng))).toBe(2)
expect(releasedHours(releaseHours(oneKeeperLeft, 2, rng))).toBe(30)
expect(keeperVisit(allSold)).toBeUndefined()
```

- [ ] **Step 2: Run** the file. Expected: FAIL, unknown effects.
- [ ] **Step 3: Implement.** `rewrite` adds 20 affinity, capped at 100. `releaseHours` turns every `_sold` flag into `_gone` first, then picks `count` more Keepers. `sellHour` never picks a Keeper on a pending card. Heirs start with no `unwritten`.
- [ ] **Step 4: Run** all engine tests. Expected: PASS.
- [ ] **Step 5: Commit** "Let cards unwrite people and release hours".

### Task 2: The Ashen King

**Files:** Create `src/content/villains.ts`; modify `src/content/index.ts`, `src/content/events/adult.json`. Test: `tests/engine/villains.test.ts`.

**Interfaces:** Produces `villainArcs: ArcDefinition[]` and `villainEvents: GameEvent[]`.

He is the town's old mayor. He ran out through the last evening before the goddess closed it, and the ash is what the town left on him. If tomorrow comes, so does his death.

| Beat | Card | Choices |
|---|---|---|
| 1 `ashen_king_1` | **The Ashen King, Again.** "He has been beaten before. It never takes. His army is at the river, and his soldiers cast no shadows at breakfast." | Hold the bridge (str 65) · Ask a prisoner what he wants (cha 65) · Leave it to others, which ends the thread |
| 2 `ashen_king_2` | **A Man With a Calendar.** His tent holds one chair and a calendar with a single page. If you held the bridge, he respects you; if you asked, he already knows your name. | Tear out the page (he is angry; the last fight is at 200) · Ask about the town (opens the third way in beat 3) |
| 3 `ashen_king_3` | **The Last Evening.** "If Wednesday comes, I'm in it for about a minute." | Fight him (200) · Sit with him until dark (needs the question from beat 2; cha 60; sets `ashen_king_mercy`) · Walk away |

- [ ] **Step 1: Write failing tests:** the arc starts only at 18+ with `stair_known` and without `ashen_king_done`; both endings set `ashen_king_done`; only the second sets `ashen_king_mercy`; the second is locked with "Needs his trust" unless beat 2 was `ask`; walking away sets neither flag, so a later life can meet him.
- [ ] **Step 2: Run.** Expected: FAIL, missing arc.
- [ ] **Step 3: Implement.** The old guild card stays. Its win log gains "By spring he was back." so the two agree. Later lives see the outcome as a deed in the Chronicle.
- [ ] **Step 4: Run** tests and the content check. Expected: PASS.
- [ ] **Step 5: Commit** "Give the Ashen King his story".

### Task 3: The Unsigner

**Files:** as Task 2.

A very tidy clerk who keeps the ledger of everyone born. The goddess's town is the one page they cannot balance, so they cross out other names to make the sum work.

| Beat | Card | Choices |
|---|---|---|
| 1 `unsigner_1` | **A Gap at the Table.** Opening it uses `unwrite`. "You have laid one plate too many. You nearly remember why." | Keep the plate (you remember a name) · Put it away (easier now, harder later) |
| 2 `unsigner_2` | **The Office of Corrections.** The clerk is polite and has your file. "Nobody was hurt. Nobody was anybody." | Steal the ledger page (luk 65) · Argue the sum (mag 65) · Accept the correction, which ends the thread |
| 3 `unsigner_3` | **Sign Here.** {unwritten}'s line is blank, and there is a pen. | Write their name from memory (cha 75, or 65 if you kept the plate) · Sign your own name instead (always works; lose 10 years; brings them back) · Put the pen down |

- [ ] **Step 1: Write failing tests:** the arc needs a living friend or sibling; beat 1 moves exactly one person out of `life.people`; both signing choices return them; "put the pen down" leaves them gone and does not set `unsigner_done`; an ageless race pays 30 health instead of years.
- [ ] **Steps 2–5:** run (FAIL), implement, run (PASS), commit "Add the Unsigner". `ArcSchema` triggers check one list of roles together, so `RequiresSchema` gains `anyRole?: Role[]`.

### Task 4: The Pale Auctioneer

**Files:** as Task 2, plus `src/engine/world.ts` for the yearly sale.

They never raise their voice, because the room always leans in. They hunt Keepers and sell the hours by the minute to people who are late.

| Beat | Card | Choices |
|---|---|---|
| 1 `auctioneer_1` | **Lot Thirty-One.** An invitation, with your name already on a paddle. Sets `auctioneer_known`. | Bid (200 gold; you learn how the sales work) · Look behind the curtain (luk 65) · Leave, which ends the thread |
| 2 `auctioneer_2` | **The Back Room.** Hours in jars. One of them is ticking at you. | Swap the labels (luk 60; the last fight drops to 160) · Warn the Keepers (cha 65; no sale for 40 years) |
| 3 `auctioneer_3` | **Going, Going.** The next lot is you. | Fight (200, or 160 after the swap) · Outbid the room (800 gold) · Slip out |

- [ ] **Step 1: Write failing tests:** beating or outbidding them sets `auctioneer_done` and releases every sold hour plus two; with `auctioneer_known`, world year 20 sells one Keeper and adds news "Sold: one hour, one careful owner."; no sale before they are known or after they are done; a warned save sells nothing for 40 years; a sold Keeper is never met.
- [ ] **Steps 2–5:** run (FAIL), implement, run (PASS), commit "Add the Pale Auctioneer". Fight power is fixed per choice, so the swap is a second Fight choice shown by `arcBranch`.

### Task 5: The Tenant

**Files:** `src/content/void.ts`, `src/content/villains.ts`. Test: `tests/engine/void.test.ts`.

The Tenant moved into the empty day centuries ago and likes it quiet. Not cruel, only certain. They wind the clock so that it never strikes.

| Card, in `voidOrder` after `void_clock` | What happens | Choices |
|---|---|---|
| `tenant_1` **Someone Lives Here** | Slippers by a door that was never yours. "You'll be the noise," says the Tenant. Sets `tenant_met`. | Apologise · Ask how long they have been here |
| `tenant_2` **House Rules** | "No mornings. It's not much to ask." They offer you a room. | Take the key (+15 happiness; sets `tenant_bargained`) · Refuse · Knock over the milk (−5 karma, and it is very satisfying) |
| `tenant_3` **Notice to Quit** | Someone is leaning on the far side of a door. The Tenant would like you to stop looking at it. | Fight (300; winning buys one quiet year and reveals the Hero) · Say you will be back · Hold the key up (needs `tenant_bargained`; reveals the Hero) |

- [ ] **Step 1: Write failing tests:** the cards come in order, once per life; `tenant_3` shows "Needs the Tenant's key" without the bargain; no choice removes the Tenant for good, because that belongs to Part 4.
- [ ] **Steps 2–5:** run (FAIL), implement, run (PASS), commit "Let the Tenant answer the door".

### Task 6: Measure it, and look at it

- [ ] **Step 1:** `tools/sim.ts` reports how often each villain is met and finished. Expected over seeds 1 to 4 with `stair_known` set: each met in 25–60% of lives reaching 60, and finished in 10–35% of those meetings. Adjust the 3% chance or the checks if not.
- [ ] **Step 2:** Median age at death moves by no more than 3 years.
- [ ] **Step 3:** In the browser at 375 × 812, check one card per villain and the People sheet with someone missing.
- [ ] **Step 4:** Update `docs/notable-characters.md`: the four move from "Planned" to "In the game".
- [ ] **Step 5:** Commit, then have one independent reviewer read the whole branch.
