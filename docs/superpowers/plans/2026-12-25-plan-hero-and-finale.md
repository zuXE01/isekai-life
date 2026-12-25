# The True Hero and the Finale Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** waiting for approval. Written 25 December 2026.

**Goal:** Let the player meet the One True Hero at the bottom of the Void and end the story in one of three ways that later lives inherit.

**Architecture:** The Hero and the finale are Void cards chosen by world state, so `nextVoidCard` stays the only entry point. One pure function reads the finale's state from world flags. A new `life ends here` effect is not needed: `death` and `deathCause` already exist.

**Tech Stack:** TypeScript, Zod, React 19, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-25-missing-tomorrow-design.md` (Part 4)

**Starts from:** Parts 2 and 3 finished (`voidOrder`, `releasedHours`, `tenant_met`, `tenant_bargained`, `ashen_king_mercy`).

## Global Constraints

- Original names and text only. Wry, warm, short sentences. Player-facing cards call the splinters "hours".
- No save version change. New life fields are optional. Shared progress uses `world.flags` (booleans only) and `world.deeds`.
- No death the player could not see coming: every card fight goes through `choice.fight`, which shows both powers and the hopeless warning.
- Locked choices say what they need. Cards fit 375 × 812 with every choice reachable by thumb.
- Edits keep LF line endings. Stage by path, never `git add -A`.
- Every task ends green: `npx vitest run --exclude tests/sim.test.ts --exclude tests/balance.test.ts`, `npm run content:check` and `npx tsc -b`, run side by side.

## The Hero

**Wendell Oake** walked down for one evening, centuries ago, with sandwiches. They have been leaning on the door ever since. Tired, funny, a little out of practice at talking, and very glad of the company. Wendell is always "they".

What they say first depends on how the player ended mystery chapter 5:

| World flag | First words |
|---|---|
| `mystery_chapter_5_first` | "You wrote the names down. I heard them through the door. I've been learning them." |
| `mystery_chapter_5_second` | "You left the page blank. I've been trying to think what I'd put." |
| `mystery_chapter_5_record` | "She signed it? Actually signed it? She never signed for me." |
| none of these | "Oh. Hello. Is it still Tuesday?" |

If more than one is set by different lives, the latest deed wins.

## How the story can stand

| State | World flag | What is offered |
|---|---|---|
| Held | none | All three ways out |
| Held by you | `door_held` | Your later life meets your earlier one. The same three ways out, with their name |
| Loose | `tenant_loose` | "Put the day back", which returns to Held |
| Free | `tomorrow_came` | The story is over. The Void has mornings, and Wendell lives in the world |

`tomorrow_came` is final. Every other state leads back to it, so no save can get stuck.

## The three ways out

| Choice | Needs | This life | Later lives |
|---|---|---|---|
| Free the Hero | 3 released hours | Ending **Wednesday**, when this life ends; +20 happiness now | Tomorrow comes. Wendell turns up on cards, terrible at retirement |
| Take their place | nothing; the button says "This life ends here" | Ending **The One Who Held the Door**, at once | You can walk down and find yourself holding the door |
| Let the Tenant out | nothing | Ending **Do Not Disturb**, when this life ends; +300 gold | Every fifth year you lose 2 AP: "Thursday did not happen. Nobody could say where it went." |

## Decisions for you

1. **"Free the Hero" and "Let the Tenant out" do not end your life.** You live on and get the ending when you die. Only taking the Hero's place ends it at once, and the button says so.
2. **The missing days cost 2 AP every fifth year.** It is noticeable but never dangerous.
3. **The Hero is called Wendell Oake.** Easy to change before the cards are written.

## Review Focus

- "Take their place" followed by Revive or Second Dawn: neither may undo it. (Task 2)
- The deed naming who holds the door has scrolled out of the 50-deed list: the card says "someone you used to be". (Task 3)
- Hours fall short: the button says "Needs 3 released hours (you have 1)". (Task 1)
- An ageless or demon-sovereign life takes the Hero's place: it still ends, with this ending above higher-ranked ones. (Task 2)
- A pending finale card is answered after another card changed the state: a stale choice is refused, not applied. (Task 2)

---

### Task 1: Hours as a requirement

**Files:** modify `src/schemas/content.ts`, `src/engine/{conditions,resolve}.ts`, `src/ui/components/EventCard.tsx`, `tools/sim.ts`. Test: `tests/engine/finale.test.ts`, `tests/ui/keeper-card.test.tsx`.

**Interfaces:**
- Produces: `RequiresSchema.minHours?: number`
- Produces: `choiceBlockReason(life, choice, content, world?)`. It now also explains `minHours`, `worldFlag` and `notWorldFlag` when `world` is given. All callers pass it.

- [ ] **Step 1: Write failing tests**

```ts
expect(choiceBlockReason(life, free, content, hours(1))).toBe('Needs 3 released hours (you have 1)')
expect(choiceBlockReason(life, free, content, hours(3))).toBeNull()
expect(meetsRequires(life, { minHours: 3 }, content, stateWithHours(2))).toBe(false)
expect(() => resolveChoice(stateWithHours(1), content, FREE)).toThrow('choice unavailable')
```

- [ ] **Steps 2–5:** run (FAIL), implement, run (PASS), commit "Let choices require released hours".

### Task 2: Meeting the Hero, and the three ways out

**Files:** create `src/content/finale.ts`, `src/engine/finale.ts`; modify `src/content/{index,void}.ts`, `src/content/endings.json`, `src/engine/{revive,void}.ts`, `src/ui/screens/DeathScreen.tsx`. Test: `tests/engine/finale.test.ts`.

**Interfaces:**
- Produces: `type FinaleState = 'held' | 'held_by_you' | 'loose' | 'free'`; `finaleState(world): FinaleState`
- Produces: `finaleCard(state: GameState): string | undefined`, read by `nextVoidCard` after `tenant_3`
- Card ids: `hero_first_{names,blank,record,none}`, `hero_talk`, `finale_held`, `finale_held_by_you`, `finale_loose`

- [ ] **Step 1: Write failing tests**

```ts
expect(finaleState(world({}))).toBe('held')
expect(finaleState(world({ door_held: true }))).toBe('held_by_you')
expect(finaleState(world({ door_held: true, tenant_loose: true }))).toBe('loose')
expect(finaleState(world({ door_held: true, tomorrow_came: true }))).toBe('free')
const held = choose('Take their place')
expect(held.life).toMatchObject({ alive: false, deathCause: 'the_door' })
expect(finishLife(held, content).endingId).toBe('held_the_door')
expect(canRevive(finishLife(held, content))).toBe(false)
expect(choose('Free the Hero').life.alive).toBe(true)
expect(endingAfterDeath(choose('Free the Hero'))).toBe('wednesday')
// Every state can still reach the good ending.
for (const s of ['held', 'held_by_you', 'loose']) expect(reachable(s)).toContain('free')
```

- [ ] **Step 2: Run** the file. Expected: FAIL, no `finaleState`.
- [ ] **Step 3: Implement.** Endings `wednesday`, `held_the_door` and `do_not_disturb` use priority 100, above the highest ending today (95). `held_the_door` joins the list that cannot be revived. "Put the day back" is a cha or mag check at dc 60 that can be retried every year. `hero_talk` lets you ask about the sandwiches, the town, and why they stayed; if `ashen_king_mercy` is set, they thank you for sitting with their old mayor. If `tenant_bargained` is set, the third choice reads "Give the Tenant your key".
- [ ] **Step 4: Run** all engine tests and the content check. Expected: PASS.
- [ ] **Step 5: Commit** "Let the Hero go home".

### Task 3: What later lives find

**Files:** modify `src/content/finale.ts`, `src/engine/{finale,year,people}.ts`. Test: `tests/engine/finale.test.ts`, `tests/engine/heir.test.ts`.

**Interfaces:**
- Produces: `doorHolder(world): string`, read from the deed `door_held`, else "someone you used to be"; `{holder}` in `fillNames`
- Produces: `missingDay(state): GameState`, called by `advanceYear`

- [ ] **Step 1: Write failing tests:** a new life and an heir both meet `finale_held_by_you` with the earlier name; with `tenant_loose`, world years divisible by 5 start with 2 fewer AP and one log line, never below 1 AP; it stops the year after the day is put back; with `tomorrow_came`, the three Wendell cards can appear and the Tenant's cannot.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Three everyday cards for Wendell, one per life at most: **Terrible at Fishing**, **Holding the Door** (they cannot stop doing it, and there is a queue), and **A Second Sandwich**. In the Void, `void_morning` replaces `void_quiet`.
- [ ] **Step 4: Run** all tests. Expected: PASS.
- [ ] **Step 5: Commit** "Let later lives live with the ending".

### Task 4: Play the whole story through

- [ ] **Step 1:** Add `tests/engine/missing-tomorrow.test.ts`, one save played across several lives: hear of the Stair, reach landing 100 over three lives, meet the Tenant and the Hero, take their place, return as the next life, release three hours, free them. It uses real content and the real `applyAction`, `resolveChoice` and `advanceYear`.
- [ ] **Step 2:** Save and reload between every life in that test. Expected: the same result.
- [ ] **Step 3:** In the browser at 375 × 812, check the finale card with 0 and 3 hours, each ending screen, and a missing day.
- [ ] **Step 4:** Run the simulator for seeds 1 to 4 side by side. Expected: no change in median age beyond 3 years.
- [ ] **Step 5:** Update `docs/notable-characters.md`, commit, then have one independent reviewer read the whole branch.
