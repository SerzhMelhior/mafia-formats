#!/usr/bin/env node
// Package smoke test: packs the npm package, installs its production
// dependencies in a temp directory and runs the packaged MCP server and CLI
// from outside the repository.  Uses only synthetic fixtures.
//
// Run: npm run test-package
const cp = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const readline = require("readline");

const ROOT = path.resolve(__dirname, "..");
const FIXTURE = path.join(ROOT, "fixtures", "synthetic", "4ds", "sample.4ds");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

function run(command, args, options) {
  const result = cp.spawnSync(command, args, Object.assign({
    cwd: ROOT,
    encoding: "utf8",
    env: process.env,
    shell: false,
  }, options || {}));
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const out = [result.stdout, result.stderr].filter(Boolean).join("\n").trim();
    throw new Error(`${command} ${args.join(" ")} failed (${result.status}):\n${out}`);
  }
  return result;
}

function npmRun(args, options) {
  const npmCli = process.env.npm_execpath;
  if (npmCli && /\.c?js$/.test(npmCli) && fs.existsSync(npmCli)) {
    return run(process.execPath, [npmCli, ...args], options);
  }
  return run(process.platform === "win32" ? "npm.cmd" : "npm", args, Object.assign({ shell: process.platform === "win32" }, options || {}));
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function startMcp(script, cwd) {
  const child = cp.spawn(process.execPath, [script], {
    cwd,
    stdio: ["pipe", "pipe", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
  const pending = new Map();
  const rl = readline.createInterface({ input: child.stdout });
  rl.on("line", (line) => {
    const text = line.trim();
    if (!text) return;
    let msg;
    try { msg = JSON.parse(text); } catch (err) { return; }
    if (msg && msg.id !== undefined && msg.id !== null && pending.has(msg.id)) {
      const waiter = pending.get(msg.id);
      pending.delete(msg.id);
      clearTimeout(waiter.timer);
      waiter.resolve(msg);
    }
  });
  let nextId = 1;
  function request(method, params) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error("timeout waiting for " + method));
      }, 30000);
      pending.set(id, { resolve, timer });
      const msg = { jsonrpc: "2.0", id, method };
      if (params !== undefined) msg.params = params;
      child.stdin.write(JSON.stringify(msg) + "\n");
    });
  }
  function notify(method, params) {
    const msg = { jsonrpc: "2.0", method };
    if (params !== undefined) msg.params = params;
    child.stdin.write(JSON.stringify(msg) + "\n");
  }
  function callTool(name, args) {
    return request("tools/call", { name, arguments: args || {} }).then((res) => {
      assert(!res.error, name + ": JSON-RPC error " + JSON.stringify(res.error));
      assert(res.result && Array.isArray(res.result.content), name + ": missing content");
      const text = res.result.content[0].text;
      let data = null;
      try { data = JSON.parse(text); } catch (err) { /* text error */ }
      return { text, data, isError: Boolean(res.result.isError) };
    });
  }
  function close() {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        try { child.kill(); } catch (err) { /* ignore */ }
        resolve(null);
      }, 5000);
      child.once("exit", (code) => {
        clearTimeout(timer);
        resolve(code);
      });
      child.stdin.end();
    });
  }
  return { request, notify, callTool, close, getStderr: () => stderr };
}

async function main() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mafia-pkg-"));
  let failed = 0;
  async function check(name, fn) {
    try {
      await fn();
      console.log("ok   " + name);
    } catch (err) {
      failed += 1;
      console.log("FAIL " + name + ": " + (err && err.message ? err.message : err));
    }
  }

  const inputDir = path.join(tempDir, "input");
  fs.mkdirSync(inputDir, { recursive: true });
  fs.copyFileSync(FIXTURE, path.join(inputDir, "sample.4ds"));
  const modified = Buffer.from(fs.readFileSync(FIXTURE));
  modified.writeUInt16LE(30, 4);
  fs.writeFileSync(path.join(inputDir, "modified.4ds"), modified);

  let tarball = null;
  let packageDir = null;
  let server = null;

  try {
    await check("npm pack includes the runtime files and no repository-only assets", () => {
      const res = npmRun(["pack", "--json", "--pack-destination", tempDir], { cwd: ROOT });
      const start = res.stdout.indexOf("[");
      assert(start !== -1, "npm pack did not return JSON: " + res.stdout.slice(0, 200));
      const info = JSON.parse(res.stdout.slice(start))[0];
      assert(info && info.filename, "npm pack returned no filename");
      tarball = path.join(tempDir, info.filename);
      assert(fs.existsSync(tarball), "tarball missing: " + tarball);
      const files = new Set(info.files.map((f) => f.path.replace(/\\/g, "/")));
      for (const required of [
        "package.json",
        "tools/mcp.js",
        "tools/mafia_core.js",
        "tools/mafia.js",
        "web/formats.js",
        "web/parsers.js",
        "web/diff.js",
        "fixtures/hashes.yaml",
        "formats/4ds/format.ksy",
        "formats/4ds/format.yaml",
        "formats/4ds/README.md",
        "skills/mafia-formats/SKILL.md",
      ]) {
        assert(files.has(required), "package is missing " + required);
      }
      for (const forbidden of ["node_modules/yaml/package.json", "docs/ai-agents.md", "tools/test_mcp.js", "formats/4ds/README.md.bak"]) {
        assert(!files.has(forbidden), "package should not include " + forbidden);
      }
      const parsed = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
      assert(parsed.name === "mafia-formats-mcp", "unexpected package name");
      assert(parsed.private !== true, "package must not be private");
      assert(parsed.mcpName === "io.github.SerzhMelhior/mafia-formats", "mcpName missing");
      assert(!parsed.files || !parsed.files.includes("node_modules"), "files allowlist invalid");
      const meta = JSON.parse(fs.readFileSync(path.join(ROOT, "server.json"), "utf8"));
      assert(meta.name === parsed.mcpName, "server.json name must match mcpName");
      assert(meta.version === parsed.version, "server.json version mismatch");
      assert(meta.packages[0].identifier === parsed.name, "server.json package identifier mismatch");
      assert(meta.description.length <= 100, "server.json description exceeds 100 characters");
    });

    await check("package extracts and installs production dependencies", () => {
      assert(tarball, "no tarball");
      const extractDir = path.join(tempDir, "extract");
      fs.mkdirSync(extractDir, { recursive: true });
      run("tar", ["-xzf", tarball, "-C", extractDir], { cwd: tempDir });
      packageDir = path.join(extractDir, "package");
      assert(fs.existsSync(path.join(packageDir, "tools", "mcp.js")), "extracted package missing tools/mcp.js");
      npmRun(["install", "--omit=dev", "--ignore-scripts", "--no-package-lock", "--no-audit", "--no-fund"], {
        cwd: packageDir,
      });
      assert(fs.existsSync(path.join(packageDir, "node_modules", "yaml")), "production dependency yaml was not installed");
      assert(!fs.existsSync(path.join(packageDir, "node_modules", "playwright-core")), "devDependency must not be installed");
    });

    await check("packaged CLI works outside the repository", () => {
      assert(packageDir, "package not extracted");
      const cli = path.join(packageDir, "tools", "mafia.js");
      const info = run(process.execPath, [cli, "info", "4ds"], { cwd: tempDir });
      assert(/mafia\.pc\.4ds/.test(info.stdout), "CLI info output missing format id: " + info.stdout.slice(0, 200));
      const verify = run(process.execPath, [cli, "verify", path.join(inputDir, "sample.4ds"), "--json"], { cwd: tempDir });
      const parsed = JSON.parse(verify.stdout);
      assert(parsed.ok === true && parsed.files[0].parsedPercent === 100, "CLI verify failed");
    });

    await check("packaged MCP server runs all tools from a clean install", async () => {
      assert(packageDir, "package not extracted");
      server = startMcp(path.join(packageDir, "tools", "mcp.js"), tempDir);
      const init = await server.request("initialize", {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "mafia-formats-package-smoke", version: "1.0.0" },
      });
      assert(init.result && init.result.serverInfo.name === "mafia-formats", "unexpected serverInfo");
      assert(init.result.serverInfo.version === pkg.version, "server version mismatch");
      server.notify("notifications/initialized");
      const list = await server.request("tools/list");
      assert(list.result.tools.length === 8, "expected 8 tools, got " + list.result.tools.length);

      const formats = await server.callTool("list_formats");
      assert(!formats.isError && formats.data.count === 46, "packaged list_formats failed");

      const format = await server.callTool("get_format", { format: "4ds" });
      assert(!format.isError && format.data.fields.length > 10 && format.data.readme.length > 20, "packaged get_format failed");

      const cards = await server.callTool("get_code_cards", { query: "Process", limit: 5 });
      assert(!cards.isError && cards.data.cards.some((c) => c.name === "C_program::Process"), "packaged get_code_cards failed");

      const parsed = await server.callTool("parse_file", { path: path.join(inputDir, "sample.4ds") });
      assert(!parsed.isError && parsed.data.complete === true && parsed.data.fieldsReturned > 0, "packaged parse_file failed");

      const verified = await server.callTool("verify_file", { path: path.join(inputDir, "sample.4ds") });
      assert(!verified.isError && verified.data.ok === true && verified.data.problems.length === 0, "packaged verify_file failed");

      const diff = await server.callTool("diff_files", {
        a: path.join(inputDir, "sample.4ds"),
        b: path.join(inputDir, "modified.4ds"),
      });
      assert(!diff.isError && diff.data.ok === true && diff.data.semanticIdentical === false, "packaged diff_files failed");

      const scan = await server.callTool("scan_folder", { path: inputDir });
      assert(!scan.isError && scan.data.summary.files === 2 && scan.data.summary.ok === 2, "packaged scan_folder failed");

      const code = await server.close();
      server = null;
      assert(code === 0 || code === null, "packaged server exit code " + code);
    });
  } finally {
    if (server) {
      try { await server.close(); } catch (err) { /* ignore */ }
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  if (failed) {
    console.log("\n" + failed + " package check(s) failed.");
    process.exit(1);
  }
  console.log("\nAll package checks passed.");
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
