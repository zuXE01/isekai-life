# Plans 10–13 · Gameplay review

**Draft for Aaron. Nothing here is approved for implementation.** Each plan can be approved independently. Start with school progression. Confirm the class model before moving any existing jobs. Numbers are proposed playtest values.

Imagine a commoner who learns fire magic, becomes a Spellblade and earns a living as a smith. A year at the forge advances school mastery. Choosing to practice magic in the field can shape how it evolves. A former teacher later asks the player to demonstrate what they learned. Each system answers a different question about the same person.

| Order | Proposal | Approval decision |
|---|---|---|
| 1 | [Annual school XP](plan10-school-years.md) | All learned schools advance. Keep promotion trials manual? |
| 2 | [Class and work](plan11-class-and-work.md) | Separate adventuring class and paid job, keep birth status separate? |
| 3 | [Adaptive abilities](plan12-adaptive-abilities.md) | Keep the existing evolution rules and expose how choices shape them? |
| 4 | [School stories](plan13-school-stories.md) | Pilot a recurring mentor and a former classmate? |

## Verification after approval

For each approved change, record a fresh baseline from the current working tree including the local adaptation engine. The earlier balance report predates this work. Run focused tests, save and reload tests, content validation, the full suite and production build. Check both phone widths with large text. Run 200 lives for regressions and 10,000 for balance with unchanged thresholds. Compare passive-only, active study and field practice separately. Record outcomes and any remaining failures in the production ledger. No live service, paid feature or new art is required.
