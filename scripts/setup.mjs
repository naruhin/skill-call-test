// Downloads the projects and the skills at the tested commits, and makes one copy of a project per skill,
// with that skill and nothing else in its harness. Everything goes to work/.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { COMMITS, DEFAULTS, SKILLS, START_TEXT, TDD } from "./skills.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const work = (...p) => join(ROOT, "work", ...p);
const source = (repo) => work("source", repo.replace("/", "__"));

for (const [repo, commit] of Object.entries(COMMITS)) {
  const to = source(repo);
  const git = (...args) =>
    execFileSync("git", ["-c", "core.longpaths=true", "-c", "core.autocrlf=false", "-C", to, ...args], {
      stdio: ["ignore", "pipe", "inherit"],
      encoding: "utf8",
    });
  if (!existsSync(join(to, ".git"))) {
    mkdirSync(to, { recursive: true });
    git("init", "-q");
    git("remote", "add", "origin", `https://github.com/${repo}`);
  }
  let head = "";
  try {
    head = git("rev-parse", "-q", "--verify", "HEAD").trim();
  } catch {
    // Nothing checked out yet.
  }
  if (head !== commit) {
    console.log(`${repo} at ${commit.slice(0, 7)}`);
    git("fetch", "-q", "--depth", "1", "origin", commit);
    git("checkout", "-q", "FETCH_HEAD");
  }
}

function copy(skill, to, startText) {
  if (existsSync(to)) return;
  cpSync(source(skill.project), to, { recursive: true, filter: (p) => !/[\\/]\.git$/.test(p) });
  cpSync(join(source(skill.repo), skill.path), join(to, ".claude/skills", skill.name), { recursive: true });
  cpSync(join(ROOT, "tasks", skill.name), join(to, ".daedalyze/scenarios/generated"), { recursive: true });
  if (startText) {
    const text = readFileSync(join(source(START_TEXT.repo), START_TEXT.path), "utf8");
    const intro = "You have superpowers. The skill using-superpowers is below; for the others use the Skill tool.";
    writeFileSync(join(to, "CLAUDE.md"), `${intro}\n\n${text}`);
  }
}

for (const skill of SKILLS) copy(skill, work("with", skill.name), skill.repo === START_TEXT.repo);
for (const name of DEFAULTS["without-start-text"])
  copy(SKILLS.find((s) => s.name === name), work("without-start-text", name), false);

/** The files of http-server that a patch changes, as they are after it, in `to`. */
function patched(patch, to) {
  const files = [...readFileSync(patch, "utf8").matchAll(/^diff --git a\/(\S+) /gm)].map((m) => m[1]);
  for (const file of files) cpSync(join(source(TDD.project), file), join(to, file));
  // Without the ceiling git takes the paths of the patch from the root of this repository and skips them.
  const env = { ...process.env, GIT_CEILING_DIRECTORIES: dirname(to) };
  // On Windows git warns that a file is not executable. An error is thrown with what git said.
  execFileSync("git", ["-c", "core.autocrlf=false", "apply", patch], { cwd: to, env, stdio: ["ignore", "ignore", "pipe"] });
}

/** The hash of every file of the project but .dockerignore: one task may change nothing else. */
function manifest(root) {
  const out = {};
  const visit = (dir) => {
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const file = dir ? `${dir}/${e.name}` : e.name;
      if ([".git", ".dockerignore"].includes(file)) continue;
      if (e.isDirectory()) visit(file);
      else out[file] = createHash("sha256").update(readFileSync(join(root, file))).digest("hex");
    }
  };
  visit("");
  return out;
}

/** The comparison of hidden-tests/: one copy of http-server for the judge and for the hidden tests. */
function hiddenTests() {
  const from = join(ROOT, "hidden-tests");
  const to = work("hidden-tests", TDD.name);
  if (existsSync(to)) return;
  const project = source(TDD.project);
  cpSync(project, to, { recursive: true, filter: (p) => !/[\\/]\.git$/.test(p) });
  cpSync(join(source(TDD.repo), TDD.path), join(to, ".claude/skills", TDD.name), { recursive: true });
  cpSync(join(source(START_TEXT.repo), START_TEXT.path), join(to, "CLAUDE.md"));
  cpSync(join(from, "scenarios"), join(to, ".daedalyze/scenarios"), { recursive: true });
  // The tests compare with the original http-server and run its own tests too. The agent sees nothing of .daedalyze/.
  const checks = join(to, ".daedalyze/checks/files/hidden-checks");
  cpSync(join(from, "checks"), checks, { recursive: true, filter: (p) => basename(p) !== "Dockerfile" });
  for (const part of ["bin", "lib", "package.json"]) cpSync(join(project, part), join(checks, "original", part), { recursive: true });
  cpSync(join(project, "test"), join(checks, "project-tests"), { recursive: true });
  writeFileSync(join(checks, "manifest.json"), `${JSON.stringify(manifest(project), null, 1)}\n`);
  for (const f of readdirSync(join(from, "solutions")))
    patched(join(from, "solutions", f), join(to, ".daedalyze/solutions", basename(f, ".patch")));
  for (const task of readdirSync(join(from, "variants")))
    for (const f of readdirSync(join(from, "variants", task)))
      patched(join(from, "variants", task, f), work("hidden-tests/variants", task, basename(f, ".patch")));
}
hiddenTests();
console.log(`${SKILLS.length} copies in work/with, ${DEFAULTS["without-start-text"].length} in work/without-start-text, 1 in work/hidden-tests`);
