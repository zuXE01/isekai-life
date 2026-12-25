# Production ledger

## Phase 5A baseline

Recorded before Phase 5A changes, seed 1:

- `npm test`: 31 files, 337 tests passed.
- `npm run build`: passed.
- `npm run content:check`: `content OK`.
- `npm run sim -- --lives 1000 --seed 1`: median death age 73; median 63 taps (max 108); deepest dungeon floor median 4; no dungeon conquests.

## Phase 5A verification

After adding gear, loot, bosses and save version 5:

- `npm test`: 35 files, 363 tests passed.
- `npm run build`: passed.
- `npm run content:check`: `content OK`.
- 1,000 lives, seed 1: median death age 75; 93.4% had equipped gear; median weapon power 24; 90.7% had soul-forged gear; 622 bosses beaten.
- 10,000 lives, seed 1: median death age 75; 93.2% had equipped gear; median weapon power 24; 90.3% had soul-forged gear; 5,884 bosses beaten.

## Phase 9A verification

After adding race paths, class and standing, hidden/discoverable magic, stat-based Callings, evolution and monster heirs:

- `npm test`: 38 files, 392 tests passed.
- `npm run build`: passed (Vite reports the existing 525 kB main-chunk size warning).
- `npm run content:check`: `content OK`.
- 10,000 lives, seed 1: median death age 76; 15.0% of lives without a magic-gift skill never awakened; 81.9% of Kin changed class; 84.0% of monster lives reached stage 2 and 74.6% reached stage 3.
- Race-specific youth-card share in the first 15 years: human 66.5%, elf 70.1%, dwarf 71.1%, wolfkin 71.2%, catkin 71.7%, slime 84.3%, goblin 86.0%.
- Awakening bases tuned for the no-magic-gift target: human 0.07, elf 0.12, dwarf 0.05, wolfkin 0.06, catkin 0.07, slime 0.12, goblin 0.05.

## Story, opening and balance checkpoint

The existing engine, activities, guilds, family, equipment, race paths, jobs and property systems were present at inspection. The project history and local AI records support this inventory. Earlier acceptance checks have not all been repeated.

- **9B** Fixed story progress being overwritten at year end, active thread limits, blocked beats, inherited ghost scheduling and hidden secret titles. Expanded shared and race threads, delayed rival consequences and the five-chapter mystery. Do not regenerate authored arcs from the older scaffold without reviewing the diff.
- **6B** Added three slots with shared account progress, opening choices, twelve gifts, illness and family events, guild cards and additional endings. The migration keeps the old save as a fallback. The opening retains the seeded game state to preserve random rolls.
- **7** Added palette, kit, self-hosted fonts, heraldry model and approved shield samples. See DESIGN.md. Screen work and visual review remain open.
- **8** Mobile builds, store integration and device verification remain open.

### Balance evidence

Both reports used seed 1 and 10,000 simulated lives. [Baseline](balance-baseline.md) predates some new stories and bot changes. [Retest](balance.md) measures a different mix of actions, so these are bot outcomes and cannot isolate the effect of a single rule.

| Measure | Baseline | Retest |
|---|---:|---:|
| Stuck lives | 0 | 0 |
| Median taps | 53 | 60 |
| Other deaths | 26.30% | 22.91% |
| C or higher | 4.10% | 12.33% |
| A or higher | 0% | 0.45% |
| Mastery | 4.98% | 8.83% |
| Married | 22.81% | 41.09% |
| Heirs | 18.82% | 6.44% |
| Median peak gold | 120 | 1446 |
| Endings reached | 19 | 27 |
| Class changes | 55.27% | 25.66% |
| Highest event exposure | 91.80% | 69.61% |
| Unseen events | 47 | 40 |

Reduced overlapping shared story starts and society weights, limited academy offers by age and lowered the generic remembrance ending priority to let specific endings surface. Added job pay, adjusted promotion difficulty and reputation, scaled illness risk by lifespan and applied late health loss to ageless lives beyond 1,000. The bot now budgets for courtship, training, trade and promotion and continues fewer lines as heirs.

Four checks remain red. A rank is below 1%, nine cards appear in over 60% of lives, and all 40 unseen cards lack exceptions. These include fallback endings for interrupted threads, Earth myths and high-level offers. Verify trigger paths individually before allowing exceptions. Keep the balance command failing until the targets are met.

## Follow-up balance and narrative work

The earlier four failures describe the first retest. Each subsequent report uses 10,000 simulated lives with seed 1. Bot strategies changed alongside game tuning, so these figures measure coverage and cannot predict player behavior.

| Report | Stuck | Endings | Rank A | Most frequent event | Unseen |
|---|---:|---:|---:|---:|---:|
| [Exploration](balance-latest.md) | 0 | 27 | 1.82% | 61.76% | 35 |
| [Story](balance-story.md) | 0 | 29 | 1.47% | 61.00% | 5 |

Added an explicit exit for 29 threads and a distinct memory a decade later. Rewrote 15 scenes across five secrets. Preserved personal names at handoff and stopped abandoned mysteries from advancing. Reduced repeated adoption and rival offers. The final simulation includes aspiring sages and paladins. The three rare triggers are covered in tests/engine/paths.test.ts and tests/engine/ascensions.test.ts. They still count toward the unseen limit.

## Presentation and mobile

Approved Cinzel, the smaller dashboard shield, 14 portraits, six-kingdom map with castle controls and the sword launcher and splash. Codixel exports were sized directly for native resources. A browser playtest covered two phone layouts, choices, travel, death and rebirth. Long-lived adults now see the actual decade step. The chronicle shows newer years first and preserves the order of events within a year.

Content validation, production build and Capacitor sync passed. Vite flagged the 901 KB minified main chunk. Check performance on hardware. Android debug assembly stopped because Java was unavailable. No Android SDK or adb was found. No device, signed release or iOS build was verified. Live ad and purchase services remain disconnected pending publisher configuration, consent review, product IDs, pricing and a hosted policy. See [phone checks](phone-checklist.md) and [listing draft](store-listing.md).

[Career retest](balance-final.md) reached both advanced offers and 28 endings with no stuck lives. Seven events went unseen, including all four chapter-five outcomes. One Last Adventure reached 60.09%. Reduced its weight from 9 to 4. The next run uses the existing origin flow for 90% of non-heir transitions with an unfinished mystery, retaining the world, bloodline seeds and chapter. This is a coverage scenario, not observed player behavior.

## Final verification

The [rebirth run](balance-rebirth.md) reached chapter five but missed the guild hearing. Reduced elder wound and apprentice weights from 12 and 10 to 5 and 6. The hearing now requires karma at or below −35 instead of −50 and has weight 12 instead of 4. The [next run](balance-release.md) passed the frequency ceiling but missed the spellblade invitation.

The [latest run](balance-careers.md) adds a spellblade strategy alongside sage and paladin in the simulator. All 23 targets passed on seed 1 over 10,000 lives. Zero stuck, 60 median taps, 30 endings, 59.10% maximum non-milestone exposure. Only the three documented rare events went unseen. All 510 tests passed across 72 files. Content validation, build and native sync passed. Physical device and publisher checks above remain open.

## Plans 10–18

[Implementation and QA](plans10-18-results.md) covers automatic school years, class and job separation, growth, stories and interaction fixes. All 542 tests passed. The [10,000-life run](balance-plans-final.md) passed all 23 targets. Web build and native sync passed. Physical device and publisher checks remain open.

## Plans 19–34

[Playing guide and QA](plans19-34-results.md) covers manual enrollment, Powers, Profile and death summaries. Approved portrait variations are enabled in Profile and People. All 572 tests passed across runs. The 10,000-life audit met 19 of 23 balance targets.

## Plans 35–49

[Delivery and QA](plans35-49-results.md) covers character creation, progression, teachers, Journal and world changes. All 631 tests passed across runs. The 1,500-life simulation met 21 of 23 balance targets. All 936 packaged web files were verified. Device testing remains open.
