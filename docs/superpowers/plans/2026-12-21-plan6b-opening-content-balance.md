# Isekai Life — Plan 6B: Opening Sequence, Save Slots, Content Pass & Balance

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The game is complete as a game before it is made beautiful.
- **Start:** a title screen, three bloodline save slots, and an opening where you die on Earth, meet the goddess and pick one of three offered cheat skills, then see where you were reborn.
- **Collection:** endings are collected and the bloodline is listed.
- **Settings:** reduced motion and larger text.
- **Content:** reaches the v1 targets, and every minor issue deferred from Plans 3–4 is closed.
- **Balance:** a balance script checks the simulator against written targets until every target is green.

**Architecture:**
- **Engine:** `origin.ts` splits `newGame` into `rollOrigin` (who, where, how you died, the goddess's offer) and `beginLife` (the chosen skill).
- **Saves:** `platform/save.ts` gains slots and a shared meta (endings and settings are account-wide; lives are per slot).
- **Store:** gets the statuses `title` and `opening`.
- **Tools:** `tools/balance.ts` runs 10,000 lives and fails on any target outside its band.
- **UI:** functional screens (Title, Slots, Earth Death, Goddess, Rebirth, Endings, Bloodline, Settings). Plain styling; Plan 7 designs them.

**Tech Stack:** unchanged.

**Specs:** `docs/specs/2026-12-19-systems-design.md` §1 (goals: 5–15 min lives, no event spam), §9 (reincarnation, goddess, cheat skill), §13 (death causes incl. illness; endings), §16 (3 bloodline slots), §17 (v1 content targets, sim report), §18 (screens 1, 2, 6, 7); `docs/specs/2026-12-19-power-systems.md` §11. Plan 6A describes the code you are extending. Deferred minors: the final reports of Plans 3 and 4 (listed in Task 7).

## Changes from Plan 9 (these override anything below that disagrees)

Build order is now 5A → 9A → 5B → 6A → 9B → 6B → 7 → 8 (`docs/specs/2026-12-21-story-driven-lives-design.md`, "Build order").

- **The world carries across new lives:** Plan 9B's `state.world`, `bloodline.mystery` and bloodline seeds belong to the slot. A New Life in the same slot keeps them, and the mystery continues.
- **The opening:**
  - The rebirth screen uses 9A's `racePath.rebirthLine` (no "to a family" for a slime).
  - The goddess screen shows the life's goddess favour as 0 and introduces her as the character 9B built.
- **The content pass also writes:**
  - Plan 9B's remaining 6 shared arcs
  - mystery chapters 3–5
  - enough race-path cards that every race's first-15-years race-specific share is ≥ 50%
- **More balance targets** (from the design): never awakened (no magic cheat skill) 15–25%; an arc finished ≥ 60%; 2+ arcs started ≥ 30%; Kin class changes 10–30%; monster stage 2 ≥ 30%, stage 3 ≥ 5%.
- **Deferred minor 1** (affinity effects hit every person of a role) is solved by Plan 9B's `harm.who` plus this plan's `affinity.who`; keep both consistent (`'top'` default).
- **Endings target:** rises from ≥ 30 to ≥ 40, because Plans 9A and 9B add 9 endings.

## Global Constraints

- **Earlier plans still hold.**
- **Slots:**
  - Keys `isekai-life/slot/1`, `/2`, `/3` (each with its own `…/backup`), plus `isekai-life/meta`.
  - A slot holds either a `GameState` or an opening in progress (`{ kind: 'origin', origin }`).
  - **Shared meta** is `{ endingsUnlocked, recentEvents, totalLives, settings: { reducedMotion, largeText } }`. On load, the slot's `state.meta` is replaced by the shared meta. On save, the shared meta is written first, then the slot.
  - **The old key** `isekai-life/save` moves to slot 1 on the first load (its meta becomes the shared meta), and is then deleted. The old backup key is kept untouched.
  - **Deleting a slot** needs a confirm. Delete all data is in Settings, behind a confirm whose button reads `"Delete everything"`.
- **Origin:** `rollOrigin(seed, content, meta) → Origin`, where `Origin` is `{ seed, rngState, name, sex, raceId, kingdom, familyTier, earthDeath, offers: [id, id, id], rerolls }`.
  - **Offers:** 3 distinct cheat skills, drawn by rarity weight (common 50, rare 30, epic 15, legendary 5).
  - **`rerollOffers(origin, content)`:** allowed when `rerolls < 1` (Plan 8 adds a second, ad-gated reroll). Draws 3 new distinct offers that differ from the current set where possible.
  - **`beginLife(origin, skillId, content, meta) → GameState`:** the skill must be one of the offers. It produces exactly what `newGame` produces today.
  - **`newGame(seed, content, meta)`** stays as `beginLife(o, o.offers[0])` with `o = rollOrigin(...)`, for tests and the sim.
- **Store statuses:** `'loading' | 'title' | 'opening' | 'playing' | 'dead'`.
  - **Actions:** `openSlot(n)`, `startOpening(n)`, `reroll()`, `chooseSkill(id)`, `deleteSlot(n)`, `setSettings(patch)` and `toTitle()`.
  - **New Life** from the Death screen starts an opening in the same slot. Continue as heir is unchanged.
- **Opening screens:**
  - **Earth Death:** the `earthDeaths` text, then a button `"Open your eyes"`.
  - **Goddess:** three cards with name, tier and text, a `"Choose <name>"` button on each, and `"Ask for other gifts (1 left)"`.
  - **Rebirth:** `"You were reborn as a <Race> in <Kingdom>, to a <tier> family. They named you <name>."` and a `"Begin"` button.
  - Reloading during the opening returns to the same screen with the same offers.
- **Illness:** a new death cause, `illness`.
  - At each tap, from age 40 (Kin) or `0.5 × lifespan` (others), the chance is `0.002 × (age − start) / 10 × step`. It never applies to ageless races or to Demon Sovereigns.
  - The `illness_` events can lower or raise it via a flag `frail` (×2) or `hale` (×0.5).
- **v1 content targets (systems §17; jobs per power systems §11):**
  - events ≥ 155
  - cheat skills 12
  - endings ≥ 30
  - items ≥ 30
  - jobs 20
  - guilds 4
  - dungeons 3
- **Balance targets** are checked by `tools/balance.ts` over 10,000 lives with seed 1 (`npm run balance`). Each target has a band:

  | metric | band |
  |---|---|
  | median taps per life | 40–90 |
  | old-age share of deaths | 35–60% |
  | largest other single death cause | ≤ 25% |
  | guild members reaching rank C+ | ≥ 8% |
  | guild members reaching rank A+ | ≥ 1% |
  | mastery rank 3+ | ≥ 5% |
  | married | 25–45% |
  | heirs | 3–12% |
  | median peak gold | 200–5,000 |
  | endings reached at least once | ≥ 25 |
  | events never seen | ≤ 3, each listed in `RARE_BY_DESIGN` |
  | any non-milestone event seen in more than this share of lives | ≤ 60% |
  | `advancedJobPct` | ≥ 8% |
  | `homeOwnerPct` | ≥ 20% |

## Review Focus

1. **The old single save on first launch of this version:** it becomes slot 1 with its endings preserved, the title shows Continue for it, and the old key is gone; a corrupt old save is kept as backup and slot 1 starts empty. *(Task 1 test)*
2. **Killing the app mid-opening:** reloading on the Goddess screen shows the same three offers and the same reroll count; rerolling then reloading shows the rerolled set. *(Task 3 test)*
3. **Two slots, one meta:** an ending unlocked in slot 2 shows as unlocked in slot 1's Endings screen; deleting slot 2 keeps the ending. *(Task 1 test)*
4. **A heir of a life started before this plan** (no origin data): continuing as heir works and New Life afterwards runs the full opening. *(Task 3 test)*
5. **Balance tuning that changes content numbers:** every tuned number is ledgered with before/after metric values, and no earlier plan's test is weakened to make a target pass. *(Task 9)*

---

### Task 1: Save slots and shared meta

**Files:** Modify `src/platform/save.ts` (`SlotSaveStore`, `MetaStore`, old-key migration), `src/store/game.ts`; Test `tests/platform/save.test.ts`, `tests/store/slots.test.ts`

**Interfaces:**
- Produces: `slotKey(n)`, `loadSlot(n)`, `saveSlot(n, value)`, `deleteSlot(n)`, `loadMeta()`, `saveMeta(meta)`, `migrateLegacySave()`, `SlotSummary { n, empty, name?, age?, generation?, alive? }`, `listSlots()`.
- The memory store gets the same API for tests.

- [ ] **Step 1: Tests:** Review Focus 1 and 3; the meta is written before the slot (fake store records order); a slot holding an origin summarises as `"Opening"`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(platform): three save slots and shared meta`.

### Task 2: Origin and the goddess's offer

**Files:** Create `src/engine/origin.ts`; Modify `src/engine/life.ts`; Test `tests/engine/origin.test.ts`

- [ ] **Step 1: Tests:**
  - offers are 3 distinct cheat skills
  - over 10,000 origins the rarity frequencies sit within ±2 points of 50/30/15/5 (normalised by availability)
  - one reroll is allowed and a second throws
  - `beginLife` with a non-offered skill throws
  - `newGame(seed)` deep-equals the pre-plan output for 20 seeds (snapshot taken before the change)
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): origin and the goddess's offer`.

### Task 3: Store statuses and the opening flow

**Files:** Modify `src/store/game.ts`; Test `tests/store/game.test.ts`

- [ ] **Step 1: Tests:**
  - with no slots → `title`
  - `startOpening(2)` → `opening`, with an origin saved to slot 2
  - `chooseSkill` → `playing`
  - death → `dead`; New Life → `opening` in the same slot
  - Review Focus 2 and 4
  - `toTitle` from any status keeps saves
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(store): title, slots and opening statuses`.

### Task 4: Title, slots and opening screens

**Files:** Create `src/ui/screens/TitleScreen.tsx`, `SlotsScreen.tsx`, `EarthDeathScreen.tsx`, `GoddessScreen.tsx`, `RebirthScreen.tsx`; Modify `src/ui/App.tsx`, `LifeScreen.tsx` (a `"Menu"` button in the header that calls `toTitle`); Test `tests/ui/opening.test.tsx`

- **Title:** the game name, then `"Continue"` (the most recently played slot), `"New Life"`, `"Endings"`, `"Bloodlines"` and `"Settings"`.
- **Slots:** three rows, each `"Slot <n>: <name>, age <a>, generation <g>"`, `"Slot <n>: opening"` or `"Slot <n>: empty"`, plus a delete button with a confirm on a filled slot.

- [ ] **Step 1: Tests:** clicking through Title → New Life → empty slot → Earth Death → Goddess → reroll → Choose → Rebirth → Begin reaches the life screen with the chosen skill in the log; Continue opens the last slot.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(ui): title, slots and the opening sequence`.

### Task 5: Endings, Bloodline and Settings screens

**Files:** Create `src/ui/screens/EndingsScreen.tsx`, `BloodlineScreen.tsx`, `SettingsScreen.tsx`; Modify `src/ui/base.css` (`.large-text` root class, reduced-motion class), `src/ui/App.tsx`; Test `tests/ui/collections.test.tsx`

- **Endings:**
  - `"<unlocked> of <total> endings"`.
  - Unlocked endings show title and text. Locked ones show `"Locked"` and nothing else, so no spoilers.
- **Bloodline:** pick a slot, then list ancestors oldest first (`"<name>, <race>, died at <age>: <ending title>"`), and finally the current life.
- **Settings:**
  - Reduced motion: the default follows `prefers-reduced-motion`.
  - Larger text.
  - Delete everything, behind a confirm.

- [ ] **Step 1: Tests:** counts and locked rows; the bloodline order; toggles persist through a reload and apply root classes; delete everything clears slots and meta after the confirm only.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(ui): endings, bloodline and settings screens`.

### Task 6: Four new cheat skills

**Files:** Modify `src/content/skills.json`, `src/engine/skills.ts`; Test `tests/engine/skills.test.ts`

All names are ours. Each has a working effect and a test:
- `ledger_mind` (rare): study and trial progress ×1.5.
- `quiet_step` (rare): the first deadly floor result in each dive becomes "driven back".
- `kindred_heart` (epic): talk and gift affinity gains ×2, and acquaintances start at +20.
- `second_dawn` (legendary): on death, once per bloodline, the life continues at health 30. Log `"The goddess's gift held one more morning."` The flag is kept on `bloodline` so heirs cannot use it again.

- [ ] **Step 1: Tests** for each effect. **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(content): four more cheat skills`.

### Task 7: Deferred minors from Plans 3 and 4

**Files:** as each item needs; Test one regression test per item in `tests/engine/minors.test.ts` (UI items in `tests/ui/minors.test.tsx`)

- [ ] **Step 1: Tests**, one per item, each failing first:
  1. **`Effects.affinity.who`:** `'top' | 'all'`, default `'top'` (the person the placeholder names). Content that means everyone says `'all'`.
  2. **New `Requires.minGold`:** the checker flags any choice label containing `"(<n> gold)"` without `minGold ≥ n`.
  3. **`addPerson` cap:** respects the 12-acquaintance cap and adds no one beyond it.
  4. **Ending titles:** pass through `fillNames`, and the checker scans them.
  5. **Disabled choices** never show `someone`: the checker refuses a placeholder covered only by a choice's own `hasRole`.
  6. **Old saves in the UI:** a raw v3 save loads end-to-end into the UI (header and People sheet).
  7. **Widowhood:** when a spouse dies, `married` is cleared and `widowed` is set; `people_first_crush` requires `notFlag: ['married']` only.
  8. **Quest deaths:** a death on a quest gets the quest-death ending text, not the generic one.
  9. **Auctions** never sell for 0 gold (minimum 1).
  10. **Second Wind's scope:** it covers quest and duel deaths too, once per life.
  11. **Rank climb:** promotion trial dc eased per the balance pass (Task 9 decides the numbers; this test pins the formula's shape).
  12. **S+:** needs the flag `legend_named` from a once-per-life event at rank S with ≥ 2 boss kills.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `fix: close the deferred minors from Plans 3 and 4`.

### Task 8: Content pass to v1 targets

**Files:** Modify and create under `src/content/events/` (`illness.json`, and add to `childhood`, `teen`, `adult`, `elder`, `people`, `guild`), `endings.json`, `src/engine/death.ts` (illness); Test `tests/content.test.ts`, `tests/engine/death.test.ts`

New content is original, in the established voice (wry, warm, short sentences):
- **Illness:**
  - death rule and its test
  - 6 `illness_` events (fevers, a healer, a plague year, a miracle cure; some set `frail` or `hale`)
  - ending `taken_by_the_cough` (cause `illness`)
- **People (≥ 6):** divorce (a choice that ends a marriage: spouse → friend at affinity −20, `married` cleared), an affair, adopting a child (adds a child whose race may differ), a sibling's wedding, a parent's last words, a grandchild (needs a child aged ≥ 18).
- **Guild (≥ 4):** founding your own guild at rank A (a flag and reputation), expulsion for karma ≤ −50, a rival guild, guild politics.
- **Age bands:** add events until the total is ≥ 155, with no band (childhood 0–12, teen 13–17, adult 18–59, elder 60+) under 25 events.
- **Endings:** reach ≥ 30, each with requirements a life can meet.
- **Checker:** unchanged rules, all passing.

- [ ] **Step 1: Tests:** totals per target; the illness death test; each new mechanic-bearing event's effect (divorce, adoption).
- [ ] **Step 2:** FAIL. **Step 3:** Write. **Step 4:** PASS, `content OK`. **Step 5: Commit** `feat(content): v1 content targets`.

### Task 9: Balance script and tuning

**Files:** Create `tools/balance.ts` (`npm run balance`), `docs/balance.md` (each target, its band, the measured value, the date); Modify content and engine constants as tuning needs; Test `tests/balance.test.ts` (runs `checkTargets` on a fixed fake report to test the checker itself; the 10,000-life run stays out of `vitest`)

- [ ] **Step 1: Test** the target checker against fake reports (inside, below and above each band).
- [ ] **Step 2:** FAIL. **Step 3:** Implement the script.
- [ ] **Step 4:** Run `npm run balance`. For each red target, change the smallest relevant number:
  - a dc, a weight, a cost, a chance, or the bot only where the bot is unrealistic, with a ruling
  - each change ledgered `Balance: <number> <before>→<after> — <metric> <before>→<after>`
  - re-run until green; full suite green after every change
- [ ] **Step 5:** Write `docs/balance.md` with the final table.
- [ ] **Step 6: Commit** `chore(balance): v1 balance targets met`.

### Task 10: A whole-game check in the browser

- [ ] Back up the live save (`isekai-life/save.bak-plan6b`), and also note that the first load migrates it to slot 1 (Review Focus 1): **expected**, and the old key is the backup.
- [ ] At 375×812, check each of these:
  - title → new life in slot 2 → full opening → play to the Calling
  - menu → title → continue slot 1 (the migrated save) intact
  - unlock an ending, see it in Endings
  - Bloodline lists ancestors
  - Settings toggles apply
- [ ] Restore: put the backed-up save back under the old key **only if** the user's slot 1 was damaged; otherwise leave the migration (tell the user either way).
- [ ] **Commit** any fixes found, test-first.

---

## Not in this plan

- the visual design of all these screens (Plan 7)
- ad-gated extra reroll, extra slots, revive (Plan 8)
- cloud saves, accounts, cross-device sync
- localisation
