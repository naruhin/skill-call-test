// run.mjs <called|without-start-text|helps|judge|hidden-tests> [skill...] [--dry-run] [--max-cost <dollars>]
// dz shows the plan and the expected cost of every skill and waits for a yes before it runs anything.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DEFAULTS, SKILLS, TDD_TASKS } from "./skills.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DZ = join(dirname(createRequire(import.meta.url).resolve("@daedalyze/cli")), "bin.js");
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { "dry-run": { type: "boolean" }, "max-cost": { type: "string" } },
});
const [part, ...named] = positionals;
if (!DEFAULTS[part]) {
  console.error(`usage: node scripts/run.mjs <${Object.keys(DEFAULTS).join("|")}> [skill...] [--dry-run] [--max-cost <dollars>]`);
  process.exit(2);
}
const allowed = part === "called" || part === "helps" ? SKILLS.map((s) => s.name) : DEFAULTS[part];
const tdd = part === "judge" || part === "hidden-tests";
const folder = tdd ? "hidden-tests" : part === "without-start-text" ? part : "with";
const unknown = named.filter((n) => !allowed.includes(n));
if (unknown.length > 0) {
  console.error(`not a skill of this part: ${unknown.join(", ")}`);
  process.exit(2);
}

const fitting = (skill) => ["pos", "pos-2", "pos-3", "pos-4"].map((c) => `${skill}-${c}`);
const scenarios = (skill) =>
  part === "judge" ? Object.values(TDD_TASKS) : part === "hidden-tests" ? Object.keys(TDD_TASKS) : fitting(skill);
for (const skill of named.length > 0 ? named : DEFAULTS[part]) {
  const repo = join(ROOT, "work", folder, skill);
  if (!existsSync(repo)) {
    console.error("run `npm run setup` first");
    process.exit(2);
  }
  mkdirSync(join(ROOT, "work/results"), { recursive: true });
  const common = ["--parallel", "4", "--run-store", join(ROOT, "work/results", `${part}.sqlite`)];
  if (values["dry-run"]) common.push("--dry-run");
  const limit = values["max-cost"] ?? (tdd ? "7.5" : part === "helps" ? "6.5" : "2.5");
  const args =
    part === "helps" || tdd
      ? ["prove", skill, repo, "--runs", "5", "--max-cost", limit, "--card", join(ROOT, "work/results", `${tdd ? part : skill}.svg`), ...common]
      : ["run", repo, "--runs", "3", "--no-judge", "--max-cost", limit, ...common];
  // Without a list `dz run` takes all six. `helps` leaves out the tasks that do not fit: no skill was called on them.
  if (part !== "called") args.push("--scenario", ...scenarios(skill));
  console.log(`\n== ${skill}`);
  const { status, signal } = spawnSync(process.execPath, [DZ, ...args], { stdio: "inherit" });
  // `dz run` ends with 1 when a skill was not called in every run, which is a result and not an error.
  if (signal || (status ?? 2) > 1) process.exit(status ?? 2);
}
