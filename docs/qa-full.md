# Isekai Life · Full QA after Plans 10–18

**Recommendation — continue private playtesting and hold public release.** The production web build runs and saves restored reliably in testing. An unpaid purchase can determine the ending, dungeon deaths can name the wrong floor, and one balance target missed on a second seed.

Tested the working tree based on ea250a1, including local changes and untracked game files. Production entry was index-C24SGv9x.js. QA used disposable saves and made no gameplay changes.

## Findings in priority order

### 1. High · The Old Inn can be bought for free and determines the ending

At age 30, seed 42, the event adult_inn_for_sale was eligible at zero gold. Choose Buy it. At 0, 1, 99, 100 and 120 gold the balances became 0, 0, 0, 0 and 20. All five cases retained owns_inn after reload. A subsequent simulated dungeon death selected tavern_keeper. The text gives no price. The choice lacks a minimum gold requirement, effects clamp losses to zero, and pickEnding gives unlocked flags precedence over death conditions.

The tavern ending appeared in 2,815 of 10,000 lives. The sample does not count how many purchases were underfunded. Review the ending priority separately from the price defect. Show 100 gold on the choice, require those funds, keep Walk past available and test 99 versus 100 across reload. Review the other six zero-balance payment candidates in [the probe](qa-probe.ts) individually. Forced losses and voluntary purchases may need different rules.

Relevant code includes [adult events](../src/content/events/adult.json), [choice conditions](../src/engine/conditions.ts), [gold effects](../src/engine/effects.ts) and [ending selection](../src/engine/death.ts).

### 2. Medium · A first-floor death names the third floor

Seed 2, age 30, rank F in Verdane, one HP, first entry into Mossgrave Hollow. The Fern Viper encounter logged “Floor 1: you were driven back.” The character died and the ending opened with “The third floor keeps what it takes.” The [ending](../src/content/endings.json) handles both the scripted third-floor trap and general dungeon deaths. Use floor-neutral wording for ordinary dives or preserve the actual floor. Test first-floor, boss and scripted trap deaths.

### 3. Medium · Paid work disappears at the profession level cap

With Bard level 15 and Swordsman level 3, Work as Bard is disabled as Max level. Unpaid class training remains available. [Action availability](../src/engine/actions.ts) uses the same progression check for earning wages and training. Confirm whether retirement is intentional. If wages should continue, cap XP independently and test income, AP and career switching. Other sources of gold remain available.

### 4. Medium · Childhood repeats and offers little agency

During one Catkin playthrough The Bell Game appeared four times by age 15. The cooldown permits this. Of 578 event records, 277 have a single choice. All 64 records with a race requirement and maximum age at most 15 have one choice, and 63 lack a once-only flag. These counts include narrative acknowledgments. They do not measure every child's actual encounter mix.

Start with the repeated Catkin scenes. Let the player try the bells alone, enlist a friend or refuse. Remember the choice and turn the next appearance into a consequence. Track repeat exposure per life, since the existing cross-life frequency check cannot detect this experience.

### 5. Balance · Guild progression and sword evolution need further playtesting

[Seed 2026](qa-balance-2026.json) passed 22 of 23 targets. Rank A or higher reached 0.91% of guild members against a 1% minimum. The [previous seed 1 run](balance-plans-final.md) reached 1.16%. Rank C or higher reached 8.28% against an 8% minimum. Test additional seeds and a dedicated guild playstyle before changing rewards. A small shortfall on one seed does not establish that players are blocked.

| Track | Eligible lives | Bound | Stage I | Stage II |
|---|---:|---:|---:|---:|
| Signature skill | 10,000 | 9,864 | 9,745 | 9,355 |
| Magic | 7,406 | 5,770 | 2,834 | 1,516 |
| Martial | 4,043 | 2,463 | 838 | 484 |
| Sword | 2,009 | 587 | 48 | 3 |

Combined one-year and decade cohorts at first eligibility. A life can qualify for several tracks. Sword Stage II is possible but rarely seen under this bot strategy. Check how often players keep a sword equipped through duels, hunts and dungeon entries. Consider showing the next qualifying action directly after a fight.

## Verification

- **Automated suite** — 542 of 542 passed in 75 files in 143.95 seconds when run alone. The first run overlapped the simulation and build, and the thousand-life heraldry test exceeded 180 seconds. No assertion failed. Keep heavy simulations separate in CI. Tests include corrupted and older saves, retry behavior, slots, heirs, combat, schools, evolution, stories, art and UI.
- **Fresh simulation** — 10,000 lives on seed 2026, zero stuck, 59 median taps, 28 endings, 53.11% reached mastery rank three or higher and 98.32% finished an arc. Only the three documented rare events were unseen. All 10,000 finished states deserialized with matching life ID and ending ID. This checks in-memory serialization, not a device filesystem or equality of every field. The [1,000-life sample](qa-seed-2026.txt) is the start of the same seed, not an extra independent population. It recorded 306 defeated bosses and 1% dungeon conquest.
- **Production browser** — started Cosima Emberline with Quiet Step, prayed, reloaded and confirmed favour 3 and two AP. Escape could not dismiss A Story for a Sweet and reload restored the pending card. Gear, People, World and Train returned focus to their opener. At 15, declaring Swordsman was free. Bard work gave 58 XP and 8 gold. Swordsman training gave 53 XP without wages. Reload and Profile preserved Bard 63 XP, Swordsman 53 XP, 18 gold and one AP. No browser errors observed on this route.
- **Phone fixtures** — at 375×812 joined Lantern Guild and completed Guard the Salt Caravan for 20 gold and 10 reputation. At 430×932 with large text, opened an ended life and continued via keyboard. Pointer activation of New Life was inconclusive in the nested browser fixture. Retest by touch. The old background aging defect did not reproduce. With locked schools expanded, Train Magic gave +6, consumed one AP and Shift+Tab from Close stayed inside Train at age 26. No horizontal page overflow measured on these two sheets.
- **Build and packaging** — content validation, TypeScript/Vite build, Oxlint exit status and git diff whitespace check passed. Lint warnings remain. All 348 files in dist matched the existing web ZIP by SHA-256. The main script is 938.74 kB minified and 246.53 kB gzipped. Vite warned about chunk size. Cold-start performance on a low-end device remains unmeasured.
- **Mobile and commerce** — no physical Android or iOS run, signed package, native storage interruption test or live transaction. Java and adb were unavailable. The [app entry](../src/main.tsx) supplies no live providers to [Library](../src/ui/Library.tsx). Current defaults cannot deliver ads, list paid products or restore purchases. Verify native adapters and test accounts before advertising these features.

## Reproduce from project root

Run separately to avoid resource contention. The JSON targets use measured value, minimum and maximum in that order. A null maximum represents infinity.

~~~powershell
npm run content:check
npm run build
npm test -- --reporter=dot --maxWorkers=4
npx tsx docs/qa-probe.ts
npx tsx docs/qa-balance.ts
npm run --silent sim -- --lives 1000 --seed 2026
~~~

The [balance audit](qa-balance.ts) uses the project's existing thresholds. The [focused probes](qa-probe.ts) print observations for inspection. They do not modify player saves.
