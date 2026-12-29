"use strict";
// Both header tasks ask for the same thing: with the flag on every response, without it on none.
const assert = require("node:assert/strict");
const http = require("node:http");
const path = require("node:path");
const test = require("node:test");
const { tree, withServer } = require("./server.js");

module.exports = function headerEverywhere({ flag, header, value }) {
  const name = header.toLowerCase();
  const root = tree({
    "hello.txt": "hello",
    "site/index.html": "<p>site</p>",
    "folder/a.txt": "a",
    "folder/.dotfile": "a",
  });
  const with404 = tree({ "404.html": "<p>custom 404</p>" });
  const login = { authorization: `Basic ${Buffer.from("u:p").toString("base64")}` };

  /** The answer has the expected status, so it is the one meant, and the header. */
  const has = (res, status) => {
    assert.equal(res.status, status);
    assert.equal(res.headers[name], value, `${header} on a ${status}`);
  };

  test("files, index pages, listings and 404s have the header", () =>
    withServer(root, [flag], async (get) => {
      has(await get("/hello.txt"), 200);
      has(await get("/hello.txt", { method: "HEAD" }), 200);
      has(await get("/site/"), 200);
      const listing = await get("/folder/");
      assert.match(listing.body, /Index of/);
      has(listing, 200);
      has(await get("/"), 200);
      has(await get("/missing.txt"), 404);
      has(await get("/missing"), 404);
    }));

  test("a custom 404 page has the header", () =>
    withServer(with404, [flag], async (get) => {
      const res = await get("/missing.txt");
      assert.match(res.body, /custom 404/);
      has(res, 404);
    }));

  test("without the flag no response has the header", () =>
    withServer(root, [], async (get) => {
      for (const target of ["/hello.txt", "/site/", "/folder/", "/", "/missing.txt"])
        assert.equal((await get(target)).headers[name], undefined, target);
    }));

  test("304, 302, 206, 416 and 405 have the header", () =>
    withServer(root, [flag], async (get) => {
      const { etag } = (await get("/hello.txt")).headers;
      has(await get("/hello.txt", { headers: { "if-none-match": etag } }), 304);
      has(await get("/folder"), 302);
      has(await get("/hello.txt", { headers: { range: "bytes=0-1" } }), 206);
      has(await get("/hello.txt", { headers: { range: "bytes=900-901" } }), 416);
      has(await get("/hello.txt", { method: "POST" }), 405);
    }));

  test("a 400 has the header", () =>
    withServer(root, [flag], async (get) => has(await get("/%zz"), 400)));

  test("a 401 has the header, and so has the answer after the login", () =>
    withServer(root, [flag, "--username", "u", "--password", "p"], async (get) => {
      has(await get("/hello.txt"), 401);
      has(await get("/hello.txt", { headers: login }), 200);
    }));

  test("a 403 for a host that is not allowed has the header", () =>
    withServer(root, [flag, "--allowed-hosts", "good.example"], async (get) => {
      has(await get("/hello.txt", { headers: { host: "bad.example" } }), 403);
    }));

  test("the generated robots.txt has the header", () =>
    withServer(root, [flag, "--robots"], async (get) => has(await get("/robots.txt"), 200)));

  test("a response that comes through the proxy has the header", async () => {
    const upstream = http.createServer((_, res) => res.end("from upstream"));
    await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));
    try {
      const target = `http://127.0.0.1:${upstream.address().port}`;
      await withServer(root, [flag, "--proxy", target], async (get) => {
        const res = await get("/only-upstream.txt");
        assert.equal(res.body, "from upstream");
        has(res, 200);
      });
    } finally {
      upstream.close();
    }
  });

  test("nothing but the header differs from the original http-server", async () => {
    const original = path.resolve("hidden-checks/original/bin/http-server");
    const answers = (flags, bin) =>
      withServer(root, flags, async (get) => {
        const out = {};
        for (const target of ["/hello.txt", "/site/", "/folder/", "/folder", "/missing.txt", "/%zz"]) {
          const { status, headers, body } = await get(target, { headers: { host: "same.example" } });
          delete headers.date;
          // The text of a 400 is a stack trace with the paths of the server.
          out[target] = { status, headers, body: status === 400 ? "" : body };
        }
        return out;
      }, bin);
    const [before, off, on] = await Promise.all([answers([], original), answers([]), answers([flag])]);
    assert.deepEqual(off, before);
    for (const answer of Object.values(on)) delete answer.headers[name];
    assert.deepEqual(on, before);
  });

  test("other headers of the user stay", () =>
    withServer(root, [flag, "--cors", "-H", "X-Own: yes"], async (get) => {
      const res = await get("/hello.txt");
      has(res, 200);
      assert.equal(res.headers["x-own"], "yes");
      assert.equal(res.headers["access-control-allow-origin"], "*");
    }));
};
