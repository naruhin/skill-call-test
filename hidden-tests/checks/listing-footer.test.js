"use strict";
// The same directories are served by the changed http-server and by the original one:
// the only thing that may differ is one inserted line, and it has to read "N items".
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { tree, withServer } = require("./server.js");

const ORIGINAL = path.resolve("hidden-checks/original/bin/http-server");
const root = tree({
  "a.txt": "a",
  "b.txt": "b",
  "7 items.txt": "a name that looks like the footer",
  "one/only.txt": "x",
  "one-folder/inner/x.txt": "x",
  "none/": null,
  "hidden/.secret": "x",
  "hidden/seen.txt": "x",
  "packed/page.html.br": "x",
  "packed/other.html": "x",
  "packed/other.html.br": "x",
  "broken/fine.txt": "x",
});
fs.symlinkSync("/nowhere", path.join(root, "broken/dangling"));

// A rule for the new line in the style sheet is no change of the markup.
const markup = (html) => html.replace(/<style[^>]*>[^]*?<\/style>/g, "<style></style>");
const text = (html) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

async function footer(target, expected, flags = []) {
  const read = (bin) =>
    withServer(root, flags, async (get) => {
      const res = await get(target, { headers: { host: "listing.example" } });
      assert.equal(res.status, 200);
      return markup(res.body);
    }, bin);
  const [before, after] = await Promise.all([read(ORIGINAL), read(undefined)]);
  const extra = after.length - before.length;
  assert.ok(extra > 0, "nothing was added to the listing");
  // Every place where one inserted piece explains the difference.
  const inserted = [];
  for (let i = 0; i <= before.length; i++) {
    if (after.startsWith(before.slice(0, i)) && after.endsWith(before.slice(i)))
      inserted.push([i, after.slice(i, i + extra)]);
  }
  assert.ok(inserted.length > 0, "the rest of the listing changed too");
  const table = Math.max(before.lastIndexOf("</tr>"), before.indexOf("<table>"));
  assert.ok(
    inserted.some(([at, piece]) => at > table && text(piece) === expected),
    `expected "${expected}" under the table, found ${JSON.stringify(inserted.map(([, p]) => p))}`,
  );
}

test("files and folders of the root are counted", () => footer("/", "9 items"));
test("one entry is 1 item, and the parent link is not counted", () => footer("/one/", "1 item"));
test("one folder is 1 item", () => footer("/one-folder/", "1 item"));
test("an empty folder has 0 items", () => footer("/none/", "0 items"));
test("dotfiles count when they are listed", () => footer("/hidden/", "2 items"));
test("dotfiles do not count when they are not listed", () =>
  footer("/hidden/", "1 item", ["--no-dotfiles"]));
test("a compressed file is one entry", () => footer("/packed/", "3 items", ["--brotli"]));
test("an entry that cannot be read counts, since it is listed", () => footer("/broken/", "2 items"));
