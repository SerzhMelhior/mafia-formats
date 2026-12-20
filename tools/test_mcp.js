#!/usr/bin/env node
// MCP stdio smoke test for tools/mcp.js.
// Spawns the server, performs the MCP handshake and calls every tool.
// Uses only synthetic fixtures; no game installation needed.
const cp = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const readline = require("readline");

const ROOT = path.resolve(__dirname, "..");
const FIXTURE = path.join(ROOT, "fixtures", "synthetic", "4ds", "sample.4ds");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const EXPECTED_TOOLS = ["list_formats", "get_format", "search_fields", "parse_file", "verify_file"];

function startServer() {
  const child = cp.spawn(process.execPath, [path.join(ROOT, "tools", "mcp.js")], {
    cwd: ROOT,
    stdio: ["pipe", "pipe", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
  let stdout = "";
  child.stdout.on("data", (chunk) => { stdout += chunk.toString(); });
  child.on("error", (err) => { stderr += String(err); });

  const pending = new Map();
  const unhandled = [];
  const unhandledWaiters = [];
  let nextId = 1;

  function dispatch(msg) {
    if (msg && msg.id !== undefined && msg.id !== null && pending.has(msg.id)) {
      const waiter = pending.get(msg.id);
      pending.delete(msg.id);
      clearTimeout(waiter.timer);
      waiter.resolve(msg);
      return;
    }
    unhandled.push(msg);
    while (unhandledWaiters.length) {
      const waiter = unhandledWaiters.shift();
      const index = unhandled.findIndex(waiter.predicate);
      if (index !== -1) {
        const found = unhandled.splice(index, 1)[0];
        clearTimeout(waiter.timer);
        waiter.resolve(found);
      } else {
        unhandledWaiters.unshift(waiter);
        break;
      }
    }
  }

  const rl = readline.createInterface({ input: child.stdout });
  rl.on("line", (line) => {
    const text = line.trim();
    if (!text) return;
    let msg;
    try {
      msg = JSON.parse(text);
    } catch (err) {
      dispatch({ id: null, error: { code: -32700, message: "client could not parse server output: " + text.slice(0, 120) } });
      return;
    }
    dispatch(msg);
  });

  function request(method, params, timeoutMs) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error("timeout waiting for " + method));
      }, timeoutMs || 20000);
      pending.set(id, { resolve, timer });
      const message = { jsonrpc: "2.0", id, method };
      if (params !== undefined) message.params = params;
      child.stdin.write(JSON.stringify(message) + "\n");
    });
  }

  function notify(method, params) {
    const message = { jsonrpc: "2.0", method };
    if (params !== undefined) message.params = params;
    child.stdin.write(JSON.stringify(message) + "\n");
  }

  function writeRaw(line) {
    child.stdin.write(line + "\n");
  }

  function waitUnhandled(predicate, timeoutMs) {
    const existing = unhandled.findIndex(predicate);
    if (existing !== -1) return Promise.resolve(unhandled.splice(existing, 1)[0]);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const index = unhandledWaiters.indexOf(waiter);
        if (index !== -1) unhandledWaiters.splice(index, 1);
        reject(new Error("timeout waiting for unmatched message"));
      }, timeoutMs || 5000);
      const waiter = {
        predicate,
        resolve,
        timer,
      };
      unhandledWaiters.push(waiter);
    });
  }

  function close() {
    return new Promise((resolve) => {
      if (child.exitCode !== null) return resolve(child.exitCode);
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

  return {
    request,
    notify,
    writeRaw,
    waitUnhandled,
    close,
    getStderr: () => stderr,
    getStdout: () => stdout,
  };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function toolText(response, name) {
  assert(!response.error, name + ": JSON-RPC error " + JSON.stringify(response.error));
  assert(response.result && Array.isArray(response.result.content), name + ": missing content");
  return { text: response.result.content[0].text, isError: Boolean(response.result.isError) };
}

function toolJson(response, name, allowError) {
  const { text, isError } = toolText(response, name);
  if (isError && !allowError) throw new Error(name + ": unexpected tool error: " + text.slice(0, 120));
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(name + ": tool content is not JSON: " + text.slice(0, 120));
  }
  return { data, isError };
}

async function main() {
  const server = startServer();
  let failed = 0;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "mafia-mcp-"));

  async function check(name, fn) {
    try {
      await fn();
      console.log("ok   " + name);
    } catch (err) {
      failed += 1;
      console.log("FAIL " + name + ": " + (err && err.message ? err.message : err));
    }
  }

  try {
    await check("initialize handshake", async () => {
      const res = await server.request("initialize", {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "mafia-formats-smoke", version: "1.0.0" },
      });
      assert(!res.error, "initialize returned an error");
      assert(res.result.serverInfo.name === "mafia-formats", "unexpected server name");
      assert(res.result.serverInfo.version === pkg.version, "server version mismatch");
      assert(res.result.protocolVersion === "2025-06-18", "protocol version not negotiated");
      assert(res.result.capabilities && res.result.capabilities.tools, "tools capability missing");
      server.notify("notifications/initialized");
    });

    await check("ping", async () => {
      const res = await server.request("ping");
      assert(!res.error && res.result && Object.keys(res.result).length === 0, "unexpected ping response");
    });

    await check("unknown method returns -32601", async () => {
      const res = await server.request("no/such/method");
      assert(res.error && res.error.code === -32601, "expected method-not-found error");
    });

    await check("invalid JSON returns -32700", async () => {
      server.writeRaw("{not json");
      const msg = await server.waitUnhandled((m) => m && m.error && m.error.code === -32700);
      assert(msg.id === null, "parse error id should be null");
    });

    await check("tools/list exposes the five MVP tools", async () => {
      const res = await server.request("tools/list");
      assert(!res.error, "tools/list error");
      const tools = res.result.tools;
      assert(Array.isArray(tools), "tools is not an array");
      const names = tools.map((t) => t.name);
      assert(names.length === EXPECTED_TOOLS.length, "unexpected tool count: " + names.join(", "));
      for (const name of EXPECTED_TOOLS) assert(names.includes(name), "missing tool " + name);
      for (const tool of tools) {
        assert(typeof tool.description === "string" && tool.description.length > 10, tool.name + ": missing description");
        assert(tool.inputSchema && tool.inputSchema.type === "object", tool.name + ": missing inputSchema");
      }
      const parse = tools.find((t) => t.name === "parse_file");
      assert(Array.isArray(parse.inputSchema.required) && parse.inputSchema.required.includes("path"), "parse_file must require path");
    });

    await check("tools/call rejects unknown tool", async () => {
      const res = await server.request("tools/call", { name: "nope", arguments: {} });
      assert(res.error && res.error.code === -32602, "expected unknown-tool error");
    });

    await check("list_formats returns all formats with coverage and parser flags", async () => {
      const res = await server.request("tools/call", { name: "list_formats", arguments: {} });
      const { data, isError } = toolJson(res, "list_formats");
      assert(!isError, "list_formats reported isError");
      assert(data.count === data.formats.length && data.count >= 45, "unexpected format count " + data.count);
      const f4 = data.formats.find((f) => f.dir === "4ds");
      assert(f4, "4ds missing from list_formats");
      assert(f4.id === "mafia.pc.4ds", "unexpected 4ds id");
      assert(f4.parser === true, "4ds should have a parser");
      assert(f4.coverage && typeof f4.coverage.percent === "number", "4ds coverage missing");
      const ls3d = data.formats.find((f) => f.dir === "ls3d");
      assert(ls3d && ls3d.parser === false, "ls3d should be listed without a standalone parser");
      for (const f of data.formats) {
        assert(typeof f.id === "string" && typeof f.dir === "string" && typeof f.name === "string", "incomplete format entry");
      }
    });

    await check("get_format returns metadata, README and fields", async () => {
      const res = await server.request("tools/call", { name: "get_format", arguments: { format: "4ds" } });
      const { data, isError } = toolJson(res, "get_format");
      assert(!isError, "get_format reported isError");
      assert(data.dir === "4ds" && data.id === "mafia.pc.4ds", "unexpected format card");
      assert(typeof data.readme === "string" && data.readme.length > 20, "README not returned");
      assert(data.readme_path === "formats/4ds/README.md", "unexpected readme path");
      assert(data.spec_path === "formats/4ds/format.ksy", "unexpected spec path");
      assert(Array.isArray(data.fields) && data.fields.length > 10, "fields not returned");
      assert(data.fields.some((f) => f.path === "nodes" || f.path.startsWith("nodes")), "nodes field missing");
      assert(Array.isArray(data.sources) && data.sources.length > 0, "sources missing");
    });

    await check("get_format accepts id and rejects unknown formats", async () => {
      const byId = await server.request("tools/call", { name: "get_format", arguments: { format: "mafia.pc.4ds", include_readme: false, include_fields: false } });
      const byIdData = toolJson(byId, "get_format by id");
      assert(byIdData.data.dir === "4ds", "selector by id failed");
      assert(byIdData.data.readme === undefined && byIdData.data.fields === undefined, "include flags ignored");
      const missing = await server.request("tools/call", { name: "get_format", arguments: { format: "no-such-format" } });
      const missingData = toolText(missing, "get_format unknown");
      assert(missingData.isError && /unknown format/.test(missingData.text), "unknown format not reported as tool error");
    });

    await check("search_fields finds fields and respects format and limit", async () => {
      const res = await server.request("tools/call", { name: "search_fields", arguments: { query: "node", format: "4ds", limit: 2 } });
      const { data, isError } = toolJson(res, "search_fields");
      assert(!isError, "search_fields reported isError");
      assert(data.total > 2, "expected more than two matches for 'node' in 4ds");
      assert(data.returned === 2 && data.truncated === true, "limit/truncated not applied");
      for (const match of data.matches) {
        assert(match.format === "4ds", "format filter leaked: " + match.format);
        assert(match.formatId === "mafia.pc.4ds", "formatId missing");
        assert(typeof match.path === "string" && match.path.toLowerCase().includes("node"), "unexpected match path " + match.path);
      }
      const ext = await server.request("tools/call", { name: "search_fields", arguments: { query: "extended", limit: 10 } });
      const extData = toolJson(ext, "search_fields extended");
      assert(extData.data.total > 0, "expected matches for 'extended'");
    });

    await check("parse_file decodes the synthetic 4ds fixture", async () => {
      const res = await server.request("tools/call", { name: "parse_file", arguments: { path: FIXTURE, limit: 12 } });
      const { data, isError } = toolJson(res, "parse_file");
      assert(!isError, "parse_file reported isError: " + JSON.stringify(data));
      assert(data.ok === true && data.complete === true, "fixture was not parsed completely");
      assert(data.format && data.format.dir === "4ds", "unexpected format");
      assert(data.consumed === data.size && data.unparsedBytes === 0, "byte accounting mismatch");
      assert(data.parsedPercent === 100, "parsedPercent should be 100");
      assert(data.fieldsReturned === 12 && data.fieldsTruncated === true, "field limit/truncation not applied");
      assert(data.fieldsTotal > 12, "fieldsTotal should exceed the returned limit");
      for (const field of data.fields) {
        assert(typeof field.path === "string" && field.path.length > 0, "field without path");
        assert(typeof field.kind === "string", "field without kind");
      }
    });

    await check("parse_file supports prefix, forced format and reports tool errors", async () => {
      const prefix = await server.request("tools/call", {
        name: "parse_file",
        arguments: { path: FIXTURE, format: "4ds", prefix: "nodes", limit: 50 },
      });
      const prefixed = toolJson(prefix, "parse_file prefix");
      assert(!prefixed.isError && prefixed.data.fieldsTotal > 0, "prefix returned no fields");
      for (const field of prefixed.data.fields) {
        assert(field.path === "nodes" || field.path.startsWith("nodes.") || field.path.startsWith("nodes["), "prefix leak: " + field.path);
      }
      assert(prefixed.data.fields.some((f) => f.path.startsWith("nodes[0]")), "node 0 fields missing");
      const missing = await server.request("tools/call", {
        name: "parse_file",
        arguments: { path: path.join(tempDir, "does-not-exist.4ds") },
      });
      const missingData = toolText(missing, "parse_file missing");
      assert(missingData.isError && /not found/.test(missingData.text), "missing file not reported as tool error");
    });

    await check("verify_file verifies the fixture and accepts a self reference", async () => {
      const res = await server.request("tools/call", {
        name: "verify_file",
        arguments: { path: FIXTURE, ref: FIXTURE },
      });
      const { data, isError } = toolJson(res, "verify_file");
      assert(!isError && data.ok === true, "verify_file failed: " + JSON.stringify(data.problems));
      assert(Array.isArray(data.problems) && data.problems.length === 0, "unexpected problems");
      assert(data.consumed === data.size && data.parsedPercent === 100, "incomplete verification");
      assert(typeof data.sha256 === "string" && data.sha256.length === 64, "sha256 missing");
      assert(data.reference && data.reference.identical === true, "self reference should be identical");
      assert(data.reference.semanticIdentical === true && data.reference.counts.total === 0, "self reference should have no changes");
    });

    await check("verify_file detects semantic changes vs a reference", async () => {
      const original = fs.readFileSync(FIXTURE);
      const modified = Buffer.from(original);
      // 4DS header: magic (4 bytes), then u16 version (29). Change 29 -> 30.
      modified.writeUInt16LE(30, 4);
      const changedPath = path.join(tempDir, "changed.4ds");
      fs.writeFileSync(changedPath, modified);

      const failedRes = await server.request("tools/call", {
        name: "verify_file",
        arguments: { path: changedPath, ref: FIXTURE },
      });
      const failedData = toolJson(failedRes, "verify_file changed", true);
      assert(failedData.isError === true && failedData.data.ok === false, "semantic change should fail verification");
      assert(failedData.data.reference && failedData.data.reference.semanticIdentical === false, "reference diff missing");
      assert(failedData.data.reference.counts.total >= 1, "reference diff should list at least one change");
      assert(failedData.data.reference.changes.some((c) => /version/.test(c.path)), "version change not listed");
      assert(failedData.data.problems.some((p) => /semantic field change/.test(p)), "semantic diff problem not reported");

      const allowedRes = await server.request("tools/call", {
        name: "verify_file",
        arguments: { path: changedPath, ref: FIXTURE, allow_changes: true, max_changes: 1 },
      });
      const allowed = toolJson(allowedRes, "verify_file allow_changes");
      assert(allowed.isError === false && allowed.data.ok === true, "allow_changes should pass");
      assert(allowed.data.reference.semanticIdentical === false, "reference diff should still be reported");
      assert(allowed.data.reference.changes.length <= 1, "max_changes not applied");
    });

    await check("server exits cleanly on stdin EOF without stderr noise", async () => {
      const code = await server.close();
      assert(code === 0 || code === null, "server exit code " + code);
      assert(server.getStderr().trim() === "", "unexpected stderr: " + server.getStderr());
    });
  } finally {
    try { await server.close(); } catch (err) { /* ignore */ }
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  if (failed) {
    console.log("\n" + failed + " MCP check(s) failed.");
    process.exit(1);
  }
  console.log("\nAll MCP checks passed.");
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
