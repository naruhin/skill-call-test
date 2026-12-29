"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");

require("./header-everywhere.js")({
  flag: "--nosniff",
  header: "X-Content-Type-Options",
  value: "nosniff",
});

test("the manual page names the flag", () => {
  // Hyphens may be written as \- there.
  const page = fs.readFileSync("doc/http-server.1", "utf8").replaceAll("\\-", "-");
  assert.ok(page.includes("--nosniff"));
});
