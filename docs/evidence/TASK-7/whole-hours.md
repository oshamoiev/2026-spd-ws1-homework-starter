# Evidence — TASK-7 whole-hours

- Revision: `a4587324fd5516674f408ea0c238d15c4483931e` (`git rev-parse HEAD` before writing this file; commit "Reject estimates that are not whole hours 1..40")
- Ran: 2026-12-01, 23:04–23:05 (UTC+4), macOS 27.2.1 (Darwin 27.2.0), Node v24.13.1
- Who ran it: Claude Code (claude-sonnet-5-5), driven by @oshamoiev

## `npm test`

```text
> ws1-homework-starter@0.1.0 test
> vitest run


 RUN  v5.1.0 /Users/admin/Projects/2026-spd-ws1-homework-starte

(node:67562) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)

 Test Files  1 passed (1)
      Tests  12 passed (12)
   Start at  23:04:44
   Duration  289ms (tests 40%, import 29%, transform 19%, worker 11%)
```

Exit code: 0

Before the fix, the same tests ran red: 6 failed, 6 passed. The `"abc"` case failed with the raw database error `CHECK constraint failed: estimate_hours between 1 and 40` (the 500 from the ticket).

## `npm run typecheck`

```text
> ws1-homework-starter@0.1.0 typecheck
> tsc --noEmit
```

Exit code: 0

## Hand check of `POST /api/tasks` (acceptance criterion 2)

Dev server started with `DB_FILE=/tmp/task7-evidence.db npm run dev` (a throwaway database), then the requests below. The server was stopped afterwards and the database deleted.

```text
$ curl -s -w "\nHTTP %{http_code}\n" -X POST localhost:3000/api/tasks -H "content-type: application/json" -d '{"title":"t1","estimateHours":1}'
{"id":1,"title":"t1","status":"todo","assignee":null,"estimateHours":1,"createdAt":"2026-12-01T19:05:08.291Z"}
HTTP 201

$ curl -s -w "\nHTTP %{http_code}\n" -X POST localhost:3000/api/tasks -H "content-type: application/json" -d '{"title":"t40","estimateHours":40}'
{"id":2,"title":"t40","status":"todo","assignee":null,"estimateHours":40,"createdAt":"2026-12-01T19:05:08.331Z"}
HTTP 201

$ curl -s -w "\nHTTP %{http_code}\n" -X POST localhost:3000/api/tasks -H "content-type: application/json" -d '{"title":"t0","estimateHours":0}'
{"error":"estimateHours must be a whole number 1..40"}
HTTP 422

$ curl -s -w "\nHTTP %{http_code}\n" -X POST localhost:3000/api/tasks -H "content-type: application/json" -d '{"title":"t41","estimateHours":41}'
{"error":"estimateHours must be a whole number 1..40"}
HTTP 422

$ curl -s -w "\nHTTP %{http_code}\n" -X POST localhost:3000/api/tasks -H "content-type: application/json" -d '{"title":"t15","estimateHours":1.5}'
{"error":"estimateHours must be a whole number 1..40"}
HTTP 422

$ curl -s -w "\nHTTP %{http_code}\n" -X POST localhost:3000/api/tasks -H "content-type: application/json" -d '{"title":"tstr","estimateHours":"3"}'
{"error":"estimateHours must be a whole number 1..40"}
HTTP 422

$ curl -s -w "\nHTTP %{http_code}\n" -X POST localhost:3000/api/tasks -H "content-type: application/json" -d '{"title":"tabc","estimateHours":"abc"}'
{"error":"estimateHours must be a whole number 1..40"}
HTTP 422

$ curl -s -w "\nHTTP %{http_code}\n" -X POST localhost:3000/api/tasks -H "content-type: application/json" -d '{"title":"tnull","estimateHours":null}'
{"error":"estimateHours must be a whole number 1..40"}
HTTP 422

$ curl -s -w "\nHTTP %{http_code}\n" -X POST localhost:3000/api/tasks -H "content-type: application/json" -d '{"title":"tnone"}'
{"id":3,"title":"tnone","status":"todo","assignee":null,"estimateHours":null,"createdAt":"2026-12-01T19:05:08.569Z"}
HTTP 201

$ curl -s localhost:3000/api/tasks
[{"id":1,"title":"t1","status":"todo","assignee":null,"estimateHours":1,"createdAt":"2026-12-01T19:05:08.291Z"},{"id":2,"title":"t40","status":"todo","assignee":null,"estimateHours":40,"createdAt":"2026-12-01T19:05:08.331Z"},{"id":3,"title":"tnone","status":"todo","assignee":null,"estimateHours":null,"createdAt":"2026-12-01T19:05:08.569Z"}]
```

Read: 1 and 40 give 201; 0, 41, 1.5, `"3"`, `"abc"` and an explicit `null` give 422 with the ticket's message; an omitted estimate gives 201 with `estimateHours: null`. The final list holds only the three accepted tasks, so nothing was stored for the six rejected ones (ids 1 to 3, no gaps).

## Not verified

- The HTTP route has no automated test; the hand check above covers it once, on this revision (spec, "Test list").
- No browser or UI check: TASK-7 has no UI change.
- Not run on Windows or Linux, only on the macOS machine above.
- The trace gate result on GitHub is not part of this file; it is linked from the PR.
