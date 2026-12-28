// export.mjs <folder with called.sqlite, without-start-text.sqlite, helps.sqlite>: one line of JSON per run.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export async function readStores(folder) {
  const { DatabaseSync } = await import("node:sqlite");
  const runs = [];
  for (const part of ["called", "without-start-text", "helps"]) {
    const file = join(folder, `${part}.sqlite`);
    if (!existsSync(file)) continue;
    const db = new DatabaseSync(file, { readOnly: true });
    const rows = db
      .prepare("select r.*, b.root from runs r join batches b using (batch_id) order by b.started_at, r.scenario, r.ablated, r.idx")
      .all();
    for (const r of rows) {
      const graders = JSON.parse(r.results);
      const judge = graders.find((g) => g.type === "llm");
      const fits = !/-neg(-\d+)?$/.test(r.scenario);
      const asked = JSON.stringify(graders.filter((g) => JSON.stringify(g).includes("skill_invoked")));
      const passed = asked.includes('"verdict":"pass"');
      runs.push({
        part,
        skill: r.root.split(/[\\/]/).at(-1),
        task: r.scenario,
        fits,
        run: r.idx,
        withSkill: r.ablated === null,
        // The check of a task that does not fit passes when the skill was left alone.
        called: fits ? passed : !passed,
        ...(part === "helps" ? { result: judge?.verdict ?? "unknown", judge: judge?.detail ?? "" } : {}),
        status: r.status,
        seconds: Math.round(r.duration_ms / 1000),
        costUsd: r.cost_unknown ? null : r.cost_usd,
        ...(part === "helps" ? { judgeCostUsd: r.judge_cost_usd } : {}),
        model: r.model,
      });
    }
    db.close();
  }
  return runs;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  for (const run of await readStores(process.argv[2] ?? "work/results")) console.log(JSON.stringify(run));
