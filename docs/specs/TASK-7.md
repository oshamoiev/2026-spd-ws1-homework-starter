# Spec — TASK-7 Estimates in whole hours

Ticket: [`docs/tickets/TASK-7.md`](../tickets/TASK-7.md) · Branch: `TASK-7-whole-hour-estimates` · Drafted by Claude Code, approved by @oshamoiev

## Behaviour

`createTask` in `lib/tasks.ts` validates `estimateHours`:

- **Omitted** (`undefined`): allowed. The task is stored with `estimateHours: null`.
- **Present**: must be a JavaScript `number`, an integer, from 1 to 40 inclusive. Anything else throws `RuleViolation("estimateHours must be a whole number 1..40")` before the insert, so nothing is stored.
- The route handler is unchanged. It already maps `RuleViolation` to **422** and a created task to **201**.

| Input | Result |
|---|---|
| `1`, `40` | accepted |
| `0`, `41` | rejected |
| `1.5` | rejected |
| `"3"` | rejected (a string is not a number, even if it looks like one) |
| `"abc"` | rejected with 422 (today: a 500 from the database) |
| omitted | accepted, stored as `null` |

## Acceptance criteria

1. `1` and `40` are accepted. `0`, `41`, `1.5`, `"3"` and `"abc"` are rejected with the message above.
2. `POST /api/tasks` answers 422 for a rejected estimate and 201 for an accepted one.
3. A task without `estimateHours` is still created with `estimateHours: null`.
4. Every case in (1) has a unit test in `lib/tasks.test.ts`.

## Test list (`lib/tasks.test.ts`)

1. accepts 1 and 40, and returns them as stored numbers
2. rejects 0 and 41
3. rejects 1.5
4. rejects `"3"`
5. rejects `"abc"`
6. a rejected estimate stores nothing (`listTasks` is empty)
7. omitted `estimateHours` gives `estimateHours: null`

The string cases need a cast in the test (`as unknown as number`), because the TypeScript type says `number`. Criterion 2 is checked by hand against `npm run dev` and recorded in the evidence file, because the route has no test setup and adding one is out of scope.

## Decisions the ticket leaves open

- **An explicit `null`** (`{"estimateHours": null}`) is rejected, not treated as omitted. Today it is already rejected (by the old range check), so this keeps current behaviour and only changes the message. The ticket says "omitting", and `null` is not omitting.
- **One message for every rejection**, including `0` and `41`. The old message `estimateHours must be 1..40` is replaced, as the ticket asks.
- **Other non-numbers** (booleans, arrays, objects) are rejected by the same rule.

## Non-goals

- No database migration. The column check stays as it is.
- No UI change.
- No change to titles or status transitions.
- No route test and no change to the route handler.

## Approval

Approved by @oshamoiev on 2026-12-01, in the Claude Code session, including the two decisions above: an explicit `null` is rejected, and criterion 2 is checked by hand.
