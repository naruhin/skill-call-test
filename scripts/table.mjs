// table.mjs [runs.jsonl | work]: the tables of the article, from the published runs or from your own.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readStores } from "./export.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const from = process.argv[2] ?? join(ROOT, "results/runs.jsonl");
const runs =
  from === "work"
    ? await readStores(join(ROOT, "work/results"))
    : readFileSync(from, "utf8").trim().split("\n").map((line) => JSON.parse(line));
if (!existsSync(from) && from !== "work") throw new Error(`no file ${from}`);

const by = (list, key) => Map.groupBy(list, (r) => r[key]);
const of = (list) => `${list.filter((r) => r.called).length} of ${list.length}`;
const mean = (list) => list.reduce((sum, r) => sum + (r.result === "pass" ? 1 : 0), 0) / list.length;

for (const part of ["called", "without-start-text"]) {
  const rows = runs.filter((r) => r.part === part);
  if (rows.length === 0) continue;
  console.log(`\n${part}`);
  const list = [...by(rows, "skill")].map(([skill, r]) => ({ skill, fit: r.filter((x) => x.fits), other: r.filter((x) => !x.fits) }));
  list.sort((a, b) => b.fit.filter((r) => r.called).length - a.fit.filter((r) => r.called).length);
  for (const { skill, fit, other } of list)
    console.log(`  ${skill.padEnd(34)} ${of(fit).padStart(8)}${other.length > 0 ? `   in vain ${of(other)}` : ""}`);
  const all = (key) => list.flatMap((l) => l[key]);
  console.log(`  ${"all".padEnd(34)} ${of(all("fit"))}${all("other").length > 0 ? `   in vain ${of(all("other"))}` : ""}`);
}

const TITLES = {
  helps: "helps: share of runs with a good result, the mean of the tasks",
  judge: "judge: the share that a model called good, the mean of the tasks",
  "hidden-tests": "hidden-tests: the share that passed the tests, the mean of the tasks",
};
for (const [part, title] of Object.entries(TITLES)) {
  const compared = runs.filter((r) => r.part === part);
  if (compared.length > 0) console.log(`\n${title}`);
  for (const [skill, rows] of by(compared, "skill")) {
    // A run without a reply, such as one that ran out of time, has no result.
    const tasks = [...by(rows.filter((r) => r.result === "pass" || r.result === "fail"), "task")].map(([task, r]) => ({
      task,
      with: mean(r.filter((x) => x.withSkill)),
      without: mean(r.filter((x) => !x.withSkill)),
    }));
    const score = (side) => (tasks.reduce((sum, t) => sum + t[side], 0) / tasks.length).toFixed(2);
    console.log(`  ${skill.padEnd(34)} ${score("with")} with it, ${score("without")} without it`);
    for (const t of tasks) console.log(`    ${t.task.padEnd(40)} ${t.with.toFixed(2)}  ${t.without.toFixed(2)}`);
    if (part === "helps") continue;
    const installed = rows.filter((r) => r.withSkill);
    console.log(`  called ${of(installed.filter((r) => r.fits))}, in vain ${of(installed.filter((r) => !r.fits))}`);
  }
}

const known = runs.reduce((sum, r) => sum + (r.costUsd ?? 0) + (r.judgeCostUsd ?? 0), 0);
console.log(`\n${runs.length} runs, $${known.toFixed(2)}; cost not known for ${runs.filter((r) => r.costUsd === null).length}`);
