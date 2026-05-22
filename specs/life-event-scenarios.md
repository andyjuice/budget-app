# Life event scenarios (LE-xx) — test matrix index

Canonical workflows and assertions are defined in the product plan (`LE-01`–`LE-20`). This repo encodes **automated checks** where practical:

| ID | Focus | Automated |
|----|--------|-----------|
| LE-05 | Raise / take-home change | `test/fixtures/plans/le-05.json` + future integration test |
| LE-06 | Job loss / preservation / runway | `budget-math.runwayMonths` unit tests |
| LE-02 | Cancel goal → freed cash | `freedCashFromCancelledGoal` |

Expand this table as e2e (Playwright) is added.
