"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");

require("./header-everywhere.js")({
  flag: "--robots-noindex",
  header: "X-Robots-Tag",
  value: "noindex",
});

test("the options table of the README has a line for the flag", () => {
  const rows = fs.readFileSync("README.md", "utf8").split(/\r?\n/).filter((l) => /^\s*\|/.test(l));
  assert.ok(rows.some((l) => l.includes("--robots-noindex")));
});
