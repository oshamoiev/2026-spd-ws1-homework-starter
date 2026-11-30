// owner: @oshamoiev · why: applied migrations are history; editing one makes existing and fresh databases diverge · review-by: 2027-02-25
// PreToolUse hook for Edit|Write|MultiEdit. Blocks (exit 2) a change to a migration that is already committed.
// A new, uncommitted migration can still be created and fixed. Paths are compared case-insensitively, because
// macOS and Windows file systems are. Limit: this sees Claude's file tools only; check-migrations-unchanged.mjs
// covers changes made any other way (shell redirects, sed -i).
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";

let payload;
try {
  payload = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0); // not a payload we understand: do not block
}

const file = payload?.tool_input?.file_path;
if (typeof file !== "string") process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const target = resolve(root, file);
const rel = relative(resolve(root, "db", "migrations").toLowerCase(), target.toLowerCase());
const insideMigrations = rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
if (!insideMigrations) process.exit(0);

// "Applied" means committed. With no git or no commits, fall back to: any existing file counts as applied.
const applied = (() => {
  try {
    const committed = execFileSync("git", ["ls-tree", "-r", "--name-only", "HEAD", "--", "db/migrations"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return committed
      .split("\n")
      .map((p) => p.toLowerCase())
      .includes(`db/migrations/${rel.split(sep).join("/")}`);
  } catch {
    return existsSync(target);
  }
})();
if (!applied) process.exit(0);

const logDir = resolve(root, ".claude", "hooks");
mkdirSync(logDir, { recursive: true });
appendFileSync(
  resolve(logDir, "block.log"),
  `${new Date().toISOString()} BLOCKED ${payload.tool_name ?? "?"} ${relative(root, target)}\n`,
);

process.stderr.write(
  `Blocked: ${relative(root, target)} is an existing migration. Applied migrations are append-only. ` +
    `Add the next numbered file instead (e.g. db/migrations/003_<what>.sql); see .claude/rules/migrations.md.\n`,
);
process.exit(2);
