<!-- owner: @oshamoiev · why: a merged change must trace back to its requirement, to the agent that helped and to its proof; the CI trace gate checks Refs and Evidence, and the rest is only convention · review-by: 2027-02-25 -->

# Commits and trailers

This rule has no `paths:` on purpose: a commit is not a file, so it must load in every session.

Every commit of a traced change ends with trailers (the last paragraph, one per line):

- `Refs: <KEY>`: always, for example `Refs: TASK-7`. The branch is `<KEY>-<slug>` and the PR title starts with `<KEY>`. The CI trace gate fails the PR without it.
- `Assisted-by: <tool> (<model>)`: when an agent wrote or changed any part of the commit. Leave it out for human-only commits. Keep it in step with the "Agent involvement" section of the PR.
- `Evidence: docs/evidence/<KEY>/<slice>.md`: on the commit that adds the proof file: commands, outputs, exit codes and the SHA they ran on.

Example:

```text
Reject fractional estimates

estimateHours must be a whole number 1..40; the API answers 422 otherwise.

Refs: TASK-7
Assisted-by: Claude Code (claude-sonnet-5-5)
Evidence: docs/evidence/TASK-7/whole-hours.md
```

One-line form (git 2.32+): `git commit -m "Reject fractional estimates" --trailer "Refs: TASK-7" --trailer "Assisted-by: Claude Code (claude-sonnet-5-5)"`. Check what git parsed with `git log -1 --format="%(trailers)"`.

Order of work, so the proof stays true:

1. Commit the code.
2. Run `npm test` and `npm run typecheck` on that commit and note its SHA (`git rev-parse HEAD`).
3. Write the evidence file with that SHA and commit it. After that commit, only files under `docs/evidence/` may change.
4. Do not amend, reword or rebase a commit after its SHA is written into an evidence file, and do not merge `main` into the branch after the evidence commit. Either one makes the SHA stale and turns the gate red.
