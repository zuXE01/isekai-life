# Plan 10 · Learn every year

Implemented · [Build results](../../plans10-18-results.md) A player who only taps Age should see school progress without opening Train. This covers learned magic and martial schools. Childhood academy attendance remains a separate story system.

## Proposed rules

- Each known, eligible school earns 10 mastery XP per elapsed year once awakened. No enrolment click, AP cost, mana cost or random roll. Unknown schools earn nothing. Count only schools eligible at the start of the interval. A school discovered at the end starts next year.
- Reuse the current 100-point meter. At 100, hold progress and offer the existing trial. Never spend AP, roll failure or discard a rank automatically. A failed trial keeps its existing retry progress. Maxed schools stop.
- A ten-year step adds up to 100 XP per school. Stop at the trial with no banked overflow. Display the actual gain. A school at 85 shows +15 and Trial ready. This cap is the tradeoff of keeping trials manual.
- Keep Study as optional extra progress using the current stat and Ledger Mind formula. Practice remains a way to shape a technique. Passive gains never call observeAction or bind an adaptation track.
- Show a single compact yearly summary with a link to ready trials. In Train, show annual rate, current total and what each optional button does. Avoid repeated popups and reminders for unchanged meters.

## Implementation after approval

1. Test a pure annual mastery calculation in src/engine/training.ts. Cover 0, 90, 99, full and maximum rank, multiple schools, unawakened characters and missing mastery records.
2. Apply once per accepted age advance in src/engine/year.ts using the elapsed step. Never apply on a blocked tap, choice resolution, reload or UI render. Preserve earlier progress and the current random stream.
3. Update MasteryList, TrainSheet and the chronicle. Test that three single years from 0 give 30 without opening Train and ten years give a ready trial. Verify that the same elapsed time gives the same progress until the first trial.
4. Measure years to first trial, number of ready trials per life, mastery rates and unused AP by race. If all-school gains overwhelm the game, bring a reduced rate back for approval.

**Alternative for approval:** automatic trials at 100. This would change failure, AP and decade-step behavior and needs its own rules before implementation.
