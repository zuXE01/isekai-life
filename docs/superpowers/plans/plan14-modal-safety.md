# Plan 14 · Keep background actions unreachable

Implemented · [Build results](../../plans10-18-results.md) · High · [QA Q1](../../qa-gameplay.md)

**Goal.** A training session cannot accidentally spend ten years.

1. Reproduce the exact keyboard sequence in the report as a failing browser test. Record age, AP and pending event immediately after training.
2. In ActionSheet and its host, move focus into the sheet on open, contain Tab in both directions and make the background inert. Restore focus to the opener when possible. If the opener disappears, focus the next meaningful heading.
3. Close dismissible sheets on Escape and Android Back. Preserve mandatory event choices and active dives. Never interpret Back as choosing, retreating or ageing. Inspect EventCard and DivePanel separately before changing either.
4. Check Train, Adventure, People, Gear and World at both phone sizes. Include the last enabled action becoming disabled at zero AP, stacked panels and busy states.

**Pass when** background buttons cannot receive focus or activate while covered. Escape closes only the top dismissible panel. No extra year, reward or choice occurs. Confirm with keyboard and touch. Check native Back on hardware before mobile release.
