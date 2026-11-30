// owner: @oshamoiev · why: protect-migrations.mjs only sees Claude's file tools; this catches an applied migration changed any other way (sed -i, shell redirects) · review-by: 2027-02-25
// PostToolUse (Bash) and Stop hook. Exits 2 when a committed file in db/migrations/ is modified, deleted or renamed
// compared with HEAD. New files are fine. This works after the fact: it cannot prevent the change, it tells the agent to undo it.
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

let payload = {};
try {
  payload = JSON.parse(readFileSync(0, "utf8"));
} catch {
  // no payload: still run the check
}
// A Stop hook that blocks again while already continuing would loop forever.
if (payload.stop_hook_active) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

let changes;
try {
  changes = execFileSync("git", ["diff", "--name-status", "HEAD", "--", "db/migrations"], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  })
    .split("\n")
    .filter((line) => line && !line.startsWith("A"));
} catch {
  process.exit(0); // not a git repo or no commits: nothing to compare against
}
if (changes.length === 0) process.exit(0);

const files = changes.map((line) => line.split("\t").slice(1).join(" -> ")).join(", ");
const logDir = resolve(root, ".claude", "hooks");
mkdirSync(logDir, { recursive: true });
appendFileSync(
  resolve(logDir, "block.log"),
  `${new Date().toISOString()} CHANGED ${payload.hook_event_name ?? "?"} ${files}\n`,
);

process.stderr.write(
  `Applied migration changed: ${files}. Applied migrations are append-only. ` +
    `Restore it with "git checkout HEAD -- <file>" and add the next numbered file instead; see .claude/rules/migrations.md.\n`,
);
process.exit(2);
