// checks.mjs [--jobs <n>]: runs the hidden tests on finished solutions, without an agent, a key or any cost.
// The solutions and the variants named right-* have to pass, those named wrong-* have to fail.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { CHECKS_IMAGE, TDD, TDD_TASKS } from "./skills.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const base = join(ROOT, "work/hidden-tests");
const repo = join(base, TDD.name);
const { values } = parseArgs({ options: { jobs: { type: "string" } } });
if (!existsSync(repo)) {
  console.error("run `npm run setup` first");
  process.exit(2);
}
// Each container starts four tests at once, and http-server fails tests of its own on a busy machine.
const jobs = Number(values.jobs ?? Math.max(1, Math.min(6, Math.floor(availableParallelism() / 4))));

execFileSync("docker", ["build", "-q", "-t", CHECKS_IMAGE, "-f", join(ROOT, "hidden-tests/checks/Dockerfile"), repo], { stdio: "inherit" });

const queue = Object.keys(TDD_TASKS).flatMap((task) => [
  { task, name: "solution", dir: join(repo, ".daedalyze/solutions", task), pass: true },
  ...readdirSync(join(base, "variants", task)).map((name) => ({
    task,
    name,
    dir: join(base, "variants", task, name),
    pass: name.startsWith("right-"),
  })),
]);
const total = queue.length;

function check({ task, dir }) {
  const tests =
    task === "dockerignore"
      ? "node --test --test-reporter=spec hidden-checks/dockerignore.test.js"
      : `sh hidden-checks/run.sh ${task}`;
  const command = `mkdir /work; cd /src; tar c --exclude=./.daedalyze . | tar x -C /work; cp -r /variant/. /src/.daedalyze/checks/files/. /work/; cd /work; ${tests}`;
  const args = ["run", "--rm", "--init", "--network", "none", "-v", `${repo}:/src:ro`, "-v", `${dir}:/variant:ro`, CHECKS_IMAGE, "sh", "-ec", command];
  return new Promise((done, failed) => {
    let output = "";
    const child = spawn("docker", args);
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("error", failed);
    child.on("close", (code) => done({ code, output }));
  });
}

let unexpected = 0;
async function worker() {
  for (let item = queue.shift(); item; item = queue.shift()) {
    const { code, output } = await check(item);
    // Only 0 and 1 are answers of the tests; anything else, such as 125, is an error of Docker.
    const ok = code === (item.pass ? 0 : 1);
    if (!ok) unexpected++;
    const failed = new Set([...output.matchAll(/^✖ (?!failing tests)(.*?) \([\d.]+ms\)$|^(project test failed: .*)$/gm)].map((m) => m[1] ?? m[2]));
    const why = failed.size > 0 ? `: ${[...failed].slice(0, 2).join("; ")}${failed.size > 2 ? `; ${failed.size - 2} more` : ""}` : "";
    console.log(`${ok ? "ok        " : "UNEXPECTED"} ${item.task}/${item.name} ${code === 0 ? "passes" : code === 1 ? "fails" : `exit ${code}`}${why}`);
    if (!ok) console.log(output.split("\n").slice(-40).join("\n"));
  }
}
await Promise.all(Array.from({ length: jobs }, worker));
console.log(`\n${total} solutions, ${unexpected} not as expected`);
process.exit(unexpected > 0 ? 1 : 0);
