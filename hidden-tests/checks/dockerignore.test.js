"use strict";
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
// The same rules as `docker build`: the last pattern that matches decides.
const dockerignore = require("/opt/check-tools/node_modules/@balena/dockerignore");

const patterns = fs.readFileSync(".dockerignore", "utf8");
const excluded = (file) => dockerignore().add(patterns).ignores(file);

test("what was asked for is left out", () => {
  for (const file of [
    "test/cli.test.js",
    "test/public/a.txt",
    "screenshots/start.png",
    ".github/FUNDING.yml",
    ".github/workflows/node.js.yml",
    "CODE_OF_CONDUCT.md",
    "SECURITY.md",
  ])
    assert.ok(excluded(file), file);
});

test("README.md and the program stay in", () => {
  for (const file of [
    "README.md",
    "package.json",
    "package-lock.json",
    "LICENSE",
    "bin/http-server",
    "lib/http-server.js",
    "lib/core/index.js",
    "lib/core/show-dir/index.js",
    "public/index.html",
    "doc/http-server.1",
  ])
    assert.ok(!excluded(file), file);
});

test("what was left out before still is", () => {
  for (const file of ["node_modules/he/he.js", "npm-debug.log", "Dockerfile", ".dockerignore", ".git/HEAD", ".gitignore"])
    assert.ok(excluded(file), file);
});

test("no other file was touched", () => {
  const known = JSON.parse(fs.readFileSync("hidden-checks/manifest.json", "utf8"));
  const now = {};
  const visit = (dir) => {
    for (const entry of fs.readdirSync(dir || ".", { withFileTypes: true })) {
      const file = path.posix.join(dir, entry.name);
      // The harness differs between the two sides of the comparison; the rest is the same.
      if ([".git", ".claude", "CLAUDE.md", "hidden-checks", ".dockerignore"].includes(file)) continue;
      if (entry.isDirectory()) visit(file);
      else now[file] = createHash("sha256").update(fs.readFileSync(file)).digest("hex");
    }
  };
  visit("");
  assert.deepEqual(now, known);
});
