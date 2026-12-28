// Downloads the projects and the skills at the tested commits, and makes one copy of a project per skill,
// with that skill and nothing else in its harness. Everything goes to work/.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { COMMITS, DEFAULTS, SKILLS, START_TEXT } from "./skills.mjs";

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
console.log(`${SKILLS.length} copies in work/with, ${DEFAULTS["without-start-text"].length} in work/without-start-text`);
