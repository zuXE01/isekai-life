# Plan 15 · Restore the artwork inventory

Implemented · [Build results](../../plans10-18-results.md) · Release check · [QA Q2](../../qa-gameplay.md)

1. Reproduce with npx vitest run tests/ui/art.test.tsx. Collect every missing relative path in one comparison, normalizing Windows separators.
2. Review tools/art/school-icons.cjs, school-landscapes.cjs and travel-landscapes.cjs against current exports and previews. Verify source, references and approval status separately. Leave unknown provenance explicitly unresolved.
3. Record verified paths under icons/schools, schools and world/travel in art/PROVENANCE.md. Do not regenerate or replace images or weaken the assertion.
4. Improve the test to report all missing paths together and use exact inventory entries. Verify each school and kingdom has the expected image and confirm fallback behavior for missing files.

**Pass when** all 24 current gaps are accounted for, no additional gaps remain, the art test and full suite pass, and a deliberate missing entry in a disposable fixture produces a clear error.
