# Isekai Life QA report

**Recommendation — hold release.** The current working tree at bbd2c91 includes uncommitted school, travel and adaptation work. This report covers that working tree. All interventions below are proposals pending approval.

## Evidence

| Check | Result |
|---|---|
| npm run content:check | Passed |
| npm run build | Passed. Vite warned about the 907.34 KB minified main script, 237.27 KB gzip. Device latency remains unmeasured. |
| npm test -- --reporter=dot --maxWorkers=4 | 514 of 515 tests passed in 73 files. One artwork inventory assertion failed. |
| npm run sim -- --lives 200 --seed 42 | Completed. Median death age 72, median 55 age taps, maximum 105. All seven races appeared. 28 events went unseen in this sample. |
| Browser | Temporary sample saves in docs/design/playtest.html. 375×812 and 430×932 with large text on the latter. Opened slot 1 and Train on both. |
| Engine probes | Disposable seed 42 states using newGame, advanceYear, availableActions and performAction. No player saves modified. |

The 200-life sample is a smoke test. The older 10,000-life pass predates this working tree. No fresh 10,000-life run, physical device, native persistence, purchase or screen-reader certification is claimed.

## Findings in priority order

### Q1 · High · A hidden action can consume a decade

At 430×932 load Corin at age 26. Open Train and press Train Magic. Escape left the sheet open. Shift+Tab moved from Train Magic to Train Strength, Close, then the background Age +10 button. Enter advanced Corin to 36 and changed 2/3 AP to 3/3. The sheet declares itself modal in src/ui/components/ActionSheet.tsx. The player should have to return to the dashboard before ageing. Other sheets use the same component and need individual tests. [Plan 14](superpowers/plans/plan14-modal-safety.md)

### Q2 · Release check failed · Artwork inventory

tests/ui/art.test.tsx line 15 stopped at schools/flame.png. A separate recursive PNG comparison against art/PROVENANCE.md found nine school landscapes, nine school icons and six travel landscapes missing from the record. The files exist. This check says nothing about ownership or whether they render. [Plan 15](superpowers/plans/plan15-art-inventory.md)

### Q3 · High usability impact · A second school loses practice

Set age 26, awakened dwarf, standing 40, three AP, 30 mana, Flame and Tide rank 1 at zero progress, Ember Spark and Water Bead known. Both practice buttons were available. Study Flame once. Flame reached 15 and the magic track recorded one study point. Water Bead disappeared. Study Tide once. Tide reached 15, but the magic track still showed Flame with one study point. This matches the current single-source rule in adaptation.ts and actions.ts. It makes the first choice consequential before the player knows it. [Plan 16](superpowers/plans/plan16-school-access.md)

### Q4 · Requested progression change · Years alone give no school XP

Advancing the prepared dwarf from 26 to 36 left both rank-one meters at zero. Manual study below 40 effective local standing returned “You are not accepted here”. The check follows the current kingdom. [Plan 10](superpowers/plans/plan10-school-years.md) addresses annual XP. Plan 16 proposes how travel and low standing should affect it.

### Q5 · Medium · Training results are behind the open sheet

Compact Work as Mage gave 45 XP and 14 gold. Large-text Train Magic raised Magic from 11 to 17. Both spent one AP and left Train open. The results appeared in the underlying chronicle. TrainSheet supplies no in-sheet resource header or result line. Once Q1 is fixed the background should be inaccessible, making feedback inside Train more important. [Plan 17](superpowers/plans/plan17-action-feedback.md)

### Q6 · Measurement gap · Evolution coverage

The bot permits drill actions but the report does not break down growth by source, branch or stage. The six technique requirements in training.json mention Flame, Radiance, Umbral and all three martial schools. Tide, Gale and Stone lack an equivalent technique requirement there. This is an opportunity for story variety, not evidence that those schools cannot evolve. [Plan 18](superpowers/plans/plan18-evolution-coverage.md)

## Approval order

Approve 14 and 15 first for the confirmed defect and failing check. Review 10 and 16 together before changing school rules. Pair 17 with 14 for feedback. Start 18 with measurement before expanding content. Class separation, growth explanations and mentor stories remain in draft Plans 11–13. No trials policy has been approved.
