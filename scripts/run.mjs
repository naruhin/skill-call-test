// run.mjs <called|without-start-text|helps> [skill...] [--dry-run] [--max-cost <dollars>]
// dz shows the plan and the expected cost of every skill and waits for a yes before it runs anything.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { DEFAULTS, SKILLS } from "./skills.mjs";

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
const allowed = part === "without-start-text" ? DEFAULTS[part] : SKILLS.map((s) => s.name);
const unknown = named.filter((n) => !allowed.includes(n));
if (unknown.length > 0) {
  console.error(`not a skill of this part: ${unknown.join(", ")}`);
  process.exit(2);
}

const fitting = (skill) => ["pos", "pos-2", "pos-3", "pos-4"].map((c) => `${skill}-${c}`);
for (const skill of named.length > 0 ? named : DEFAULTS[part]) {
  const repo = join(ROOT, "work", part === "without-start-text" ? part : "with", skill);
  if (!existsSync(repo)) {
    console.error("run `npm run setup` first");
    process.exit(2);
  }
  mkdirSync(join(ROOT, "work/results"), { recursive: true });
  const common = ["--parallel", "4", "--run-store", join(ROOT, "work/results", `${part}.sqlite`)];
  if (values["dry-run"]) common.push("--dry-run");
  const limit = values["max-cost"] ?? (part === "helps" ? "6.5" : "2.5");
  const args =
    part === "helps"
      ? ["prove", skill, repo, "--runs", "5", "--max-cost", limit, "--card", join(ROOT, "work/results", `${skill}.svg`), ...common]
      : ["run", repo, "--runs", "3", "--no-judge", "--max-cost", limit, ...common];
  // Only the tasks that fit the skill: on the others no skill was called, so there is nothing to compare.
  if (part !== "called") args.push("--scenario", ...fitting(skill));
  console.log(`\n== ${skill}`);
  const { status, signal } = spawnSync(process.execPath, [DZ, ...args], { stdio: "inherit" });
  // `dz run` ends with 1 when a skill was not called in every run, which is a result and not an error.
  if (signal || (status ?? 2) > 1) process.exit(status ?? 2);
}
