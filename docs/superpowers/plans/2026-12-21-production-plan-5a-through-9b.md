# Isekai Life — Production Plan 5A through 9B

> **For agentic workers:** Implement the phases below in order. Use test-first work, keep the engine pure, preserve the existing save, and stop at every explicit user decision gate.

**Goal:** Convert the implemented engine core into the complete, shippable v1 product described across Plans 5A–9B: gear and bosses, race-specific lives and magic, jobs and Arcane Paths, kingdoms and holdings, long-running story systems, the opening and save-slot flow, the heraldic UI, and the mobile shell.

**Source plans:**

1. `2026-12-21-plan5a-gear-items-bosses.md`
2. `2026-12-21-plan9a-race-paths-class-magic.md`
3. `2026-12-21-plan5b-jobs-skills-paths.md`
4. `2026-12-21-plan6a-homes-business-travel.md`
5. `2026-12-21-plan9b-story-arcs-world.md`
6. `2026-12-21-plan6b-opening-content-balance.md`
7. `2026-12-21-plan7-visual-design-system.md`
8. `2026-12-21-plan8-mobile-monetization.md`

The build order is explicit. Do not implement phases in file-number order:

```text
5A -> 9A -> 5B -> 6A -> 9B -> 6B -> 7 -> 8
```

## 1. Production baseline

Before Phase 5A:

- [ ] Run `npm test`, `npm run build`, `npm run content:check`, and `npm run sim -- --lives 1000`.
- [ ] Record the baseline in `docs/balance.md` or `docs/production-ledger.md`.
- [ ] Confirm the worktree has no unrelated uncommitted changes.
- [ ] Use Windows backslash paths in commands and file references.
- [ ] Keep engine modules free of React, Zustand, DOM APIs, `localStorage`, `Math.random`, and `Date.now`.
- [ ] Route every random draw through `Rng` and persist `rngState`.

## 2. Cross-cutting correctness fixes

These fixes belong at the start of production even though they are named in later plans.

### 2.1 Reentrancy

Implement one synchronous guard for store actions:

- [ ] Add an action-in-progress guard to `ageUp`, `choose`, and `act`.
- [ ] Do not process a stale event choice after the pending event changes.
- [ ] Prefer resolving choices by event ID and choice ID, not an index alone.
- [ ] Disable the relevant UI control while the action is transitioning.
- [ ] Rejected or duplicate taps must make no state or RNG change.
- [ ] Test double Age +1 taps and double event-choice taps.

### 2.2 Save failure recovery

Do not leave persistence as a silent catch:

- [ ] Expose save failure state in the store.
- [ ] Retain the latest in-memory state for retry.
- [ ] Reject stale writes if a newer state has already started.
- [ ] Re-send the latest state on Retry.
- [ ] Do not show the game as successfully saved after a rejected write.
- [ ] Flush pending writes on app pause once the mobile shell exists.

## 3. Save-version strategy

Every phase owns a migration and must remain backward-compatible.

| Production phase | Save version |
|---|---:|
| 5A | 5 |
| 9A | 6 |
| 5B | 7 |
| 6A | 8 |
| 9B | next version after 8 |
| 6B | later than 9B; set once the story migration is known |

Rules:

- [ ] Migration steps are explicit, lossless, and independently tested.
- [ ] A save can migrate through every known older version.
- [ ] Unknown item IDs are dropped or skipped with a store warning, never a crash.
- [ ] Unknown content IDs in openings and saves are handled defensively.
- [ ] `CURRENT_VERSION` and every schema migration are updated together.
- [ ] Save fixtures are migrated from real Plan 1–4 state shapes, not only synthetic data.

## Phase 5A — Gear, items, shops and boss floors

Source: `2026-12-21-plan5a-gear-items-bosses.md`

### Scope

- Item schemas and item instances
- Inventory and equipment slots
- Weapon, armour and accessory effects
- Consumables
- Shop buy/sell/equip/use actions
- Dungeon loot
- Scripted boss encounters
- Soul-forged weapons
- Heirloom equipment
- Save version 5

### Implementation gates

- [ ] Add `inventory`, `equipped`, `nextItemUid`, and dive `items`.
- [ ] Implement all slot-specific schema validation.
- [ ] Implement effective stats, weapon power, armour guard, and item stacking limits.
- [ ] Add shop actions with 0 action points.
- [ ] Move found dive items into inventory on retreat or conquest.
- [ ] Sell overflow items instead of silently losing them.
- [ ] Replace boss auto-clear with `boss_fight` and `boss_trick`.
- [ ] Implement soul-forging ticks and soul growth.
- [ ] Continue inherited soul-forged gear to an heir.
- [ ] Add at least 30 valid items and every existing boss floor.

### Required verification

- [ ] A version 4 save mid-dive migrates to version 5.
- [ ] Full bags keep one item and sell the remainder with exact logs.
- [ ] A reload one floor before a boss restores boss actions.
- [ ] Selling an equipped or soul-forged weapon follows the correct rule.
- [ ] An unknown heirloom item is skipped.
- [ ] 200-life and 10,000-life simulations exercise equipment and bosses.

## Phase 9A — Race paths, class, magic awakening and evolution

Source: `2026-12-21-plan9a-race-paths-class-magic.md`

### Scope

- Race-specific births and youth
- Humanoid class and standing
- Hidden magic awakening
- Known magic schools
- Stat-based Calling selection
- Branching monster evolution
- Guise and soul bonds
- Slime buds and goblin tribes
- Monster heirs
- Save version 6

### Implementation gates

- [ ] Add `class`, `standing`, `magic`, `evolution`, `tribeRank`, and race-path state.
- [ ] Replace the flat awakening check with race-aware jobs and qualification.
- [ ] Hide magic actions until awakening.
- [ ] Gate humanoid upbringing cards by race family.
- [ ] Implement branching forms and their requirements.
- [ ] Remove or avoid relying on the older monstrous-ascension model.
- [ ] Implement monster birth families and the first evolution instinct.
- [ ] Implement slime budding and goblin tribe family actions.

### Required verification

- [ ] 15–25% of lives without a magic gift remain unawakened.
- [ ] Every race's race-specific share in the first 15 years is at least 50%.
- [ ] Monster forms never bypass the level budget.
- [ ] Hidden magic is absent from the UI until awakened.
- [ ] Evolution and guises survive reload and heirs.
- [ ] Race-path checker rejects ungated parents, school or family cards.

## Phase 5B — Jobs, skills, Ascensions and Arcane Paths

Source: `2026-12-21-plan5b-jobs-skills-paths.md`

### Scope

- Advanced and apex jobs
- Focus and learn job actions
- Functional cheat skills
- Sovereign skill evolution
- Arcane Paths
- Elixirs and essences
- Sanity and Losing Control
- Hero, Demon Sovereign and Saint Ascensions
- Save version 7

### Implementation gates

- [ ] Add `minStats`, `minJobLevel`, class and standing gates.
- [ ] Keep the character-level budget at or below 100.
- [ ] Implement every cheat-skill effect in `skills.ts`, not only content text.
- [ ] Add two Sovereign evolutions.
- [ ] Implement 9A branching evolution and remove all old monstrous ascension paths.
- [ ] Implement Arcane Paths without requiring magic awakening.
- [ ] Make elixirs and essences inventory items.
- [ ] Queue Losing Control exactly once at zero sanity.
- [ ] Inherit Essence and soul-forged gear in one deterministic heir setup.

### Required verification

- [ ] Learning a level-0 job is allowed at budget 100, but leveling is blocked.
- [ ] Out-of-order elixirs, other-path elixirs and unritualized steps are refused without consumption.
- [ ] Sanity zero resolves once per turn.
- [ ] Demon Sovereigns ignore old age but still lose health under ageless aging.
- [ ] Caster skills and techniques require 9A awakening.
- [ ] Path essence, sanity, weapon heirlooms and parent logs coexist correctly.

## Phase 6A — Kingdoms, properties and businesses

Source: `2026-12-21-plan6a-homes-business-travel.md`

### Scope

- Six kingdoms
- Per-kingdom standing
- Travel
- Location-aware dungeon entry
- Property ownership and upgrades
- Home and unpaid upkeep
- Businesses and yearly economy
- Save version 8

### Implementation gates

- [ ] Replace name-based kingdom state with kingdom IDs.
- [ ] Convert 9A standing to per-kingdom standing.
- [ ] Apply standing tiers to happiness and quest gold.
- [ ] Implement travel action points and dungeon kingdom gates.
- [ ] Implement holdings and 5-property / 3-business limits.
- [ ] Apply property upkeep and business income for every year in a tap step.
- [ ] Sell holdings at death only once, with clear logs.
- [ ] Route every gold gain through cheat-skill gold hooks.

### Required verification

- [ ] A migrated unknown kingdom falls back to Verdane.
- [ ] Broke properties never produce negative gold and are taken after repeated unpaid years.
- [ ] A mid-dive runs no economy.
- [ ] Long-life taps calculate yearly income and upkeep without float drift.
- [ ] Heirs receive gold but no properties or businesses.
- [ ] Travel is blocked by pending events and action points.

## Phase 9B — Story arcs, memories, living people and world history

Source: `2026-12-21-plan9b-story-arcs-world.md`

### Scope

- Story arcs and branches
- Delayed life and bloodline seeds
- Memories and epitaphs
- Traits, ambitions and private regard
- World events, deeds and seasons
- Festivals
- Goddess favour and bargains
- Earth ideas
- Secrets
- Dilemmas
- Card kinds
- News and epilogues
- A new save version after 8

### Pacing invariants

- [ ] At most 1 arc beat, 1 seed, 1 epilogue, 1 festival and 2 news lines per tap.
- [ ] Story cards never push the normal card total above its prior limit plus 1.
- [ ] Arc beats, seeds and epilogues wait rather than duplicate or disappear.
- [ ] Life seeds end with the life; bloodline seeds survive heirs.

### Implementation gates

- [ ] Implement cap and overflow rules for memories, news and deeds.
- [ ] Implement arc start, beat, branch, fade and end behavior.
- [ ] Implement person traits, ambitions, regard and secret enemies.
- [ ] Implement world events and world/deed flags.
- [ ] Implement goddess faith actions and bargain affordability.
- [ ] Implement Earth strength inheritance and Earth-myth fallback.
- [ ] Implement all card kinds and the placeholder/dream/letter rules.
- [ ] Implement parent epilogues and inherited memories.
- [ ] Keep unrevealed secrets completely absent from UI and state-derived text.

### Required verification

- [ ] A single tap handles simultaneous arc, seed, festival, epilogue and dream cards under the pacing limits.
- [ ] A key person dying fades an arc within 10 years and triggers the ghost thread in the heir.
- [ ] Bloodline seeds planted in one generation fire in a later generation.
- [ ] Ten generations keep memories, news and deeds bounded and saves below 200 KB.
- [ ] An unaffordable goddess bargain price is disabled and the bargain itself remains open if one price is payable.
- [ ] Epitaph generation is deterministic and identity-bearing.

## Phase 6B — Opening, collections, save slots and balance

Source: `2026-12-21-plan6b-opening-content-balance.md`

### Scope

- Title and slot screens
- Three bloodline save slots
- Shared meta and endings
- Earth-death, goddess and rebirth flow
- Illness death
- Four more cheat skills
- Deferred Plan 3 and Plan 4 fixes
- Content pass
- Balance script

### Implementation gates

- [ ] Add title, opening and collection statuses.
- [ ] Implement three slots and shared meta.
- [ ] Migrate legacy `isekai-life/save` to slot 1 once.
- [ ] Preserve the old key as an untouched backup if migration is needed.
- [ ] Persist origin offers and rerolls through reload.
- [ ] Implement full opening-to-begin flow.
- [ ] Implement illness death and illness events.
- [ ] Implement four new cheat skills.
- [ ] Close all named deferred minors.
- [ ] Add 155+ events, 40+ endings, 30+ items, 20 jobs and 4 guilds.

### Required verification

- [ ] Legacy save migrates to slot 1 with meta preserved.
- [ ] A reload during the goddess or rebirth flow preserves the same offer state.
- [ ] Shared meta is shared without deleting endings when a slot is deleted.
- [ ] New Life opens the next origin in the same slot.
- [ ] Balance targets pass over 10,000 seeded lives.
- [ ] Every tuned number is ledgered with before/after metrics.

## Phase 7 — Visual design system

Source: `2026-12-21-plan7-visual-design-system.md`

### Scope

- Heraldic token system
- Kit components
- Arms and pixel-shield model
- Ten screens
- Dashboard, event cards and dive view
- Profile and education
- Relationships and world
- Gear and inventory
- Opening, death and collections
- Accessibility and reduced motion

### User decision gates

Stop and ask the user before:

- [ ] Selecting the display face from three candidates.
- [ ] Selecting the shield grid and charge style.
- [ ] Shipping user-supplied key portrait or location art.
- [ ] Approving the dashboard composition.
- [ ] Approving any visual work that depends on missing art.

### Implementation gates

- [ ] Implement and test tincture and contrast rules.
- [ ] Implement the heraldic arms model with a six-charge cap.
- [ ] Keep all existing accessible labels and UI behavior stable.
- [ ] Add the Plan 9B Threads and News regions.
- [ ] Add Plan 9A class/form information to the dashboard.
- [ ] Show all five event-card kinds.
- [ ] Use marked placeholders for every missing raster.
- [ ] Check 375×812 and 430×932 layouts.
- [ ] Verify large text and reduced motion.

### Required verification

- [ ] A long life with extremes fits at 360 px without horizontal overflow.
- [ ] Every text/tincture and field/charge pair obeys the contrast rules.
- [ ] No motion runs when reduced motion is enabled except the allowed 120 ms cross-fade.
- [ ] Missing art always renders a visible placeholder.
- [ ] `npm run build` and the complete test suite pass.

## Phase 8 — Mobile shell and monetization

Source: `2026-12-21-plan8-mobile-monetization.md`

### Scope

- Capacitor shell
- Android project
- Native save storage
- Ordered write queue
- Lifecycle and back-button behavior
- Failed-save UI
- Rewarded revive
- Extra goddess reroll
- Purchase and entitlement interfaces
- Store packaging

### Implementation gates

- [ ] Wrap the web app with Capacitor.
- [ ] Preserve portrait layout and safe areas.
- [ ] Copy localStorage into Preferences only once on native startup.
- [ ] Queue writes with sequence numbers and stale-write rejection.
- [ ] Flush writes on pause.
- [ ] Add save-failure retry UI.
- [ ] Keep all monetization out of the engine.
- [ ] Implement no-op web ad and purchase services.
- [ ] Prepare iOS project files, but do not claim App Store completion without a Mac.

### Explicit stop points

Do not create or enter:

- [ ] AdMob or billing accounts
- [ ] Ad unit IDs or real product IDs
- [ ] Signing keys or keystore passwords
- [ ] Store account credentials or privacy policy infrastructure

The user must perform or supply these external actions.

### Required verification

- [ ] App pause flushes the latest state.
- [ ] Rapid-save ordering stores the newest state.
- [ ] Revive never unlocks the death-ending or ancestor twice.
- [ ] Offline ads and purchases fail safely.
- [ ] Refund removes entitlements while keeping slot 4–6 data readable and locked.
- [ ] Debug APK builds successfully.

## 4. Release gates

No phase is complete until all of these are true:

- [ ] The smallest relevant test suite passes.
- [ ] Full `npm test` passes.
- [ ] `npm run build` passes.
- [ ] `npm run content:check` passes.
- [ ] A targeted 200-life simulation passes.
- [ ] A 10,000-life balance simulation passes for the phase.
- [ ] Browser checks pass at 375×812 and 430×932.
- [ ] No known save migration loses a pending event or active dive.
- [ ] No engine module imports UI or platform code.
- [ ] The implementation and all tuning changes are documented in the ledger.

## 5. Production sequence

1. Add reentrancy and save-failure recovery.
2. Implement Phase 5A and complete a gear/boss browser pass.
3. Implement Phase 9A and complete a race/magic browser pass.
4. Implement Phase 5B and complete a job/Path/Ascension pass.
5. Implement Phase 6A and complete an economy/travel pass.
6. Implement Phase 9B and complete a story/world pass.
7. Implement Phase 6B and meet the balance and content targets.
8. Implement Phase 7 and finish the visual audit.
9. Implement Phase 8, excluding external ad/store accounts until the user approves them.
10. Run the final browser, mobile, balance, migration and build checks.

## 6. Definition of done

The production build is complete when a player can:

- create a life through the full opening,
- encounter a race-specific childhood and Calling,
- train, study, choose jobs and develop a Path,
- join guilds, fight duels and dive bosses,
- use gear, shops and consumables,
- form relationships and heirs,
- travel, own homes and run businesses,
- follow arcs and witness a living world,
- die, collect an ending and continue a bloodline,
- reload or pause without losing progress,
- play at mobile phone sizes with accessible controls,
- install the Android build,
- use optional monetization hooks that never alter stats or odds.
