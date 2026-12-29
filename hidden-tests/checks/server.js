"use strict";
// Starts http-server as a user does, by its command, and asks it for single answers.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");

const freePort = () =>
  new Promise((resolve) => {
    const s = net.createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

const accepts = (port) =>
  new Promise((resolve) => {
    const s = net.connect(port, "127.0.0.1");
    s.on("connect", () => (s.destroy(), resolve(true)));
    s.on("error", () => resolve(false));
  });

/** One answer, no redirects followed. `target` goes out as written, so it may be malformed. */
function ask(port, target, { method = "GET", headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path: target, method, headers, agent: false, timeout: 5000 },
      (res) => {
        const parts = [];
        res.on("data", (d) => parts.push(d));
        res.on("end", () =>
          resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(parts).toString() }),
        );
      },
    );
    req.on("timeout", () => req.destroy(new Error(`no answer to ${method} ${target}`)));
    req.on("error", reject);
    req.end();
  });
}

/** `-t 0`: by default http-server drops a connection after 120 ms of silence, too little for a busy machine.
 * Runs `use` with a server that serves `root`; `bin` is the changed http-server by default. */
async function withServer(root, flags, use, bin = path.resolve("bin/http-server")) {
  const port = await freePort();
  const child = spawn(process.execPath, [bin, root, "-a", "127.0.0.1", "-p", String(port), "-s", "-t", "0", ...flags]);
  let errors = "";
  child.stderr.on("data", (d) => (errors += d));
  child.stdout.resume();
  const gone = new Promise((resolve) => child.on("exit", resolve));
  try {
    const until = Date.now() + 15000;
    while (!(await accepts(port))) {
      if (child.exitCode !== null) throw new Error(`http-server ended at once: ${errors}`);
      if (Date.now() > until) throw new Error(`http-server does not listen: ${errors}`);
      await new Promise((r) => setTimeout(r, 50));
    }
    return await use((target, options) => ask(port, target, options));
  } finally {
    child.kill("SIGKILL");
    await gone;
  }
}

/** A directory from `{ "a/b.txt": "text", "empty/": null }`. */
function tree(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "served-"));
  for (const [name, text] of Object.entries(files)) {
    const full = path.join(root, name);
    fs.mkdirSync(name.endsWith("/") ? full : path.dirname(full), { recursive: true });
    if (!name.endsWith("/")) fs.writeFileSync(full, text);
  }
  return root;
}

module.exports = { ask, freePort, tree, withServer };
