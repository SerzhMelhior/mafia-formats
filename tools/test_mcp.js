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
const FIXTURE_5DS = path.join(ROOT, "fixtures", "synthetic", "5ds", "sample.5ds");
const SYNTHETIC_DIR = path.join(ROOT, "fixtures", "synthetic");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const EXPECTED_TOOLS = [
  "list_formats", "get_format", "search_fields", "parse_file", "verify_file",
  "diff_files", "get_code_cards", "scan_folder",
];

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

    await check("tools/list exposes all eight tools", async () => {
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
      const diff = tools.find((t) => t.name === "diff_files");
      assert(["a", "b"].every((k) => diff.inputSchema.required.includes(k)), "diff_files must require a and b");
      const scan = tools.find((t) => t.name === "scan_folder");
      assert(scan.inputSchema.required.includes("path"), "scan_folder must require path");
      const cards = tools.find((t) => t.name === "get_code_cards");
      assert(cards.inputSchema.properties && cards.inputSchema.properties.kind && cards.inputSchema.properties.kind.enum.length === 3, "get_code_cards kind enum missing");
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

    await check("diff_files compares identical files", async () => {
      const res = await server.request("tools/call", {
        name: "diff_files",
        arguments: { a: FIXTURE, b: FIXTURE },
      });
      const { data } = toolJson(res, "diff_files identical");
      assert(data.ok === true && data.error === null, "identical diff failed: " + data.error);
      assert(data.format && data.format.dir === "4ds", "unexpected format");
      assert(data.semanticIdentical === true && data.identical === true, "identical files reported as different");
      assert(data.counts.total === 0 && data.changesTotal === 0, "unexpected changes");
      assert(Array.isArray(data.changes) && data.changes.length === 0, "changes list should be empty");
      assert(data.byteDiff && data.byteDiff.identical === true, "byte diff missing");
      assert(data.a.parsedPercent === 100 && data.b.parsedPercent === 100, "parse percent should be 100");
      assert(data.a.size === data.b.size && data.a.size > 0, "sizes missing");
      assert(Array.isArray(data.warnings) && data.warnings.length === 0, "unexpected warnings");
    });

    await check("diff_files lists semantic changes and applies the limit", async () => {
      const original = fs.readFileSync(FIXTURE);
      const modified = Buffer.from(original);
      modified.writeUInt16LE(30, 4); // header version 29 -> 30
      modified.write("rooT", 63, "latin1"); // node name "root" -> "rooT" (same length)
      const changedPath = path.join(tempDir, "changed-diff.4ds");
      fs.writeFileSync(changedPath, modified);

      const res = await server.request("tools/call", {
        name: "diff_files",
        arguments: { a: FIXTURE, b: changedPath },
      });
      const { data, isError } = toolJson(res, "diff_files changed");
      assert(isError === false && data.ok === true, "diff_files should return differences as data");
      assert(data.semanticIdentical === false && data.identical === false, "changes not detected");
      assert(data.counts.changed >= 2 && data.counts.total === data.changesTotal, "unexpected change counts");
      assert(data.changesTotal >= 2 && data.changes.length === data.changesTotal, "all changes should be listed by default");
      assert(data.changes.some((c) => c.path === "version" && c.change === "changed"), "version change missing");
      assert(data.changes.some((c) => c.path === "nodes[0].name" && c.change === "changed"), "node name change missing");
      assert(data.byteDiff.changes === 2, "expected exactly two changed bytes, got " + data.byteDiff.changes);
      for (const change of data.changes) {
        assert(change.before && change.after, "change missing before/after");
      }

      const limitedRes = await server.request("tools/call", {
        name: "diff_files",
        arguments: { a: FIXTURE, b: changedPath, format: "4ds", limit: 1 },
      });
      const limited = toolJson(limitedRes, "diff_files limited");
      assert(limited.data.ok === true, "forced format diff failed");
      assert(limited.data.changes.length === 1, "limit not applied");
      assert(limited.data.changesTruncated === true, "expected truncation flag");
      assert(limited.data.changesTotal >= 2, "changesTotal should still report all changes");
    });

    await check("diff_files reports mismatched formats and bad inputs", async () => {
      const res = await server.request("tools/call", {
        name: "diff_files",
        arguments: { a: FIXTURE, b: FIXTURE_5DS },
      });
      const { data, isError } = toolJson(res, "diff_files mismatch", true);
      assert(isError === true && data.ok === false, "format mismatch should be an error result");
      assert(/different formats/.test(data.error), "unexpected mismatch message: " + data.error);
      assert(data.a.format.dir === "4ds" && data.b.format.dir === "5ds", "side formats missing");

      const unknown = await server.request("tools/call", {
        name: "diff_files",
        arguments: { a: FIXTURE, b: FIXTURE, format: "no-such-format" },
      });
      const unknownData = toolText(unknown, "diff_files unknown format");
      assert(unknownData.isError && /unknown format/.test(unknownData.text), "unknown format not reported");

      const missing = await server.request("tools/call", {
        name: "diff_files",
        arguments: { a: FIXTURE, b: path.join(tempDir, "missing.4ds") },
      });
      const missingData = toolText(missing, "diff_files missing");
      assert(missingData.isError && /not found/.test(missingData.text), "missing file not reported");

      const badPath = path.join(tempDir, "broken.4ds");
      fs.writeFileSync(badPath, Buffer.from([1, 2, 3, 4, 5, 6]));
      const broken = await server.request("tools/call", {
        name: "diff_files",
        arguments: { a: FIXTURE, b: badPath, format: "4ds" },
      });
      const brokenData = toolJson(broken, "diff_files broken", true);
      assert(brokenData.isError === true && brokenData.data.ok === false, "parse error should fail diff");
      assert(/B parse error/.test(brokenData.data.error), "parse error message missing");
    });

    await check("get_code_cards searches cards, kinds and fields", async () => {
      const res = await server.request("tools/call", {
        name: "get_code_cards",
        arguments: { query: "Process", limit: 5 },
      });
      const { data, isError } = toolJson(res, "get_code_cards Process");
      assert(!isError && data.total >= 3, "expected at least three Process matches");
      assert(data.cards.some((c) => c.name === "C_program::Process" && c.kind === "function"), "C_program::Process function card missing");
      assert(data.cards.some((c) => c.name === "C_program" && c.kind === "class"), "C_program class card missing");
      assert(data.returned <= 5 && data.meta && data.meta.marvisRepo, "limit/meta missing");

      const address = await server.request("tools/call", {
        name: "get_code_cards",
        arguments: { query: "0x443A30" },
      });
      const addrData = toolJson(address, "get_code_cards address");
      assert(addrData.data.total >= 1 && addrData.data.cards.some((c) => c.name === "C_DropOut"), "address search did not find C_DropOut");

      const fieldQuery = await server.request("tools/call", {
        name: "get_code_cards",
        arguments: { query: "parking_time", limit: 10 },
      });
      const fieldData = toolJson(fieldQuery, "get_code_cards field");
      assert(fieldData.data.cards.some((c) => c.name === "C_car"), "field search did not find C_car");

      const vtable = await server.request("tools/call", {
        name: "get_code_cards",
        arguments: { kind: "vtable", limit: 10 },
      });
      const vtableData = toolJson(vtable, "get_code_cards vtable");
      assert(vtableData.data.total >= 1 && vtableData.data.cards.every((c) => c.kind === "vtable"), "vtable filter failed");

      const truncated = await server.request("tools/call", {
        name: "get_code_cards",
        arguments: { query: "C_", limit: 2 },
      });
      const truncData = toolJson(truncated, "get_code_cards truncated");
      assert(truncData.data.returned === 2 && truncData.data.truncated === true && truncData.data.total > 2, "card limit not applied");
    });

    await check("get_code_cards filters by format sources and validates inputs", async () => {
      const vehicles = await server.request("tools/call", {
        name: "get_code_cards",
        arguments: { format: "vehicles_bin", limit: 20 },
      });
      const vData = toolJson(vehicles, "get_code_cards vehicles_bin");
      assert(vData.data.total >= 1, "vehicles_bin should link at least one card");
      assert(vData.data.cards.some((c) => c.name === "C_car"), "C_car missing from vehicles_bin cards");
      assert(vData.data.format === "vehicles_bin", "format filter not echoed");

      const noCards = await server.request("tools/call", {
        name: "get_code_cards",
        arguments: { format: "4ds" },
      });
      const noData = toolJson(noCards, "get_code_cards 4ds");
      assert(noData.data.total === 0 && noData.data.cards.length === 0, "4ds should not match code cards");

      const none = await server.request("tools/call", {
        name: "get_code_cards",
        arguments: { query: "definitely_not_a_symbol_xyz" },
      });
      const noneData = toolJson(none, "get_code_cards none");
      assert(noneData.data.total === 0 && noneData.data.returned === 0, "unexpected match");

      const badKind = await server.request("tools/call", {
        name: "get_code_cards",
        arguments: { kind: "nonsense" },
      });
      const badKindData = toolText(badKind, "get_code_cards bad kind");
      assert(badKindData.isError && /unknown card kind/.test(badKindData.text), "bad kind not rejected");

      const badFormat = await server.request("tools/call", {
        name: "get_code_cards",
        arguments: { format: "no-such-format" },
      });
      const badFormatData = toolText(badFormat, "get_code_cards bad format");
      assert(badFormatData.isError && /unknown format/.test(badFormatData.text), "bad format not rejected");
    });

    await check("scan_folder summarizes all synthetic fixtures", async () => {
      const res = await server.request("tools/call", {
        name: "scan_folder",
        arguments: { path: SYNTHETIC_DIR },
      });
      const { data, isError } = toolJson(res, "scan_folder synthetic");
      assert(!isError, "scan_folder failed");
      assert(data.summary.files === 45 && data.summary.ok === 45, "unexpected summary " + JSON.stringify(data.summary.counts || data.summary));
      assert(data.summary.error === 0 && data.summary.unknown === 0 && data.summary.skipped === 0, "unexpected non-ok files");
      assert(data.summary.parsedBytes === data.summary.totalBytes && data.summary.totalBytes > 0, "byte totals mismatch");
      assert(data.summary.formats.length === 45, "expected 45 formats in summary");
      assert(data.filesTotal === 45 && data.filesReturned === 45 && data.filesTruncated === false, "file list totals mismatch");
      assert(data.truncated === false && data.recursive === true, "unexpected flags");
      for (const file of data.files) {
        assert(file.status === "ok" && file.parsedPercent === 100, "fixture not fully parsed: " + file.path);
        assert(file.format && file.format.dir && typeof file.coverage.percent === "number", "file metadata missing");
        assert(!path.isAbsolute(file.path) && !file.path.includes("\\"), "path should be relative with forward slashes: " + file.path);
      }
      const totalSum = data.summary.formats.reduce((sum, f) => sum + f.files, 0);
      assert(totalSum === 45, "per-format counts do not add up");
    });

    await check("scan_folder applies limits, filters and recursion", async () => {
      const limited = await server.request("tools/call", {
        name: "scan_folder",
        arguments: { path: SYNTHETIC_DIR, limit: 5, max_files: 10 },
      });
      const lim = toolJson(limited, "scan_folder limited");
      assert(lim.data.summary.files === 10 && lim.data.truncated === true, "max_files cap not applied");
      assert(lim.data.filesTotal === 10 && lim.data.filesReturned === 5 && lim.data.filesTruncated === true, "list limit not applied");

      const only4ds = await server.request("tools/call", {
        name: "scan_folder",
        arguments: { path: SYNTHETIC_DIR, filter: "4ds", status: "ok" },
      });
      const f4 = toolJson(only4ds, "scan_folder filter");
      assert(f4.data.filesTotal >= 1, "filter returned nothing");
      for (const file of f4.data.files) {
        assert(file.path.includes("4ds") || file.format.dir === "4ds", "filter leak: " + file.path);
      }
      assert(f4.data.summary.files === 45, "summary should cover all scanned files regardless of filter");

      const noErrors = await server.request("tools/call", {
        name: "scan_folder",
        arguments: { path: SYNTHETIC_DIR, status: "error" },
      });
      const errs = toolJson(noErrors, "scan_folder status error");
      assert(errs.data.filesTotal === 0 && errs.data.filesReturned === 0, "unexpected error files");

      const flat = await server.request("tools/call", {
        name: "scan_folder",
        arguments: { path: SYNTHETIC_DIR, recursive: false },
      });
      const flatData = toolJson(flat, "scan_folder non-recursive");
      assert(flatData.data.recursive === false && flatData.data.summary.files === 0, "non-recursive scan should find no top-level files");
    });

    await check("scan_folder reports unknown files and rejects bad paths", async () => {
      const dir = path.join(tempDir, "scan");
      fs.mkdirSync(path.join(dir, "nested"), { recursive: true });
      fs.copyFileSync(FIXTURE, path.join(dir, "copy.4ds"));
      fs.writeFileSync(path.join(dir, "notes.txt"), "not a game format");
      fs.writeFileSync(path.join(dir, "nested", "nested.5ds"), fs.readFileSync(FIXTURE_5DS));

      const res = await server.request("tools/call", {
        name: "scan_folder",
        arguments: { path: dir },
      });
      const { data } = toolJson(res, "scan_folder mixed");
      assert(data.summary.files === 3, "expected 3 files, got " + data.summary.files);
      assert(data.summary.ok === 2 && data.summary.unknown === 1, "unexpected mixed summary");
      const unknown = data.files.find((f) => f.path === "notes.txt");
      assert(unknown && unknown.status === "unknown" && /no format pattern/.test(unknown.note), "unknown file not reported: " + JSON.stringify(unknown));
      assert(data.files.some((f) => f.path === "nested/nested.5ds" && f.status === "ok"), "nested fixture missing");

      const flat = await server.request("tools/call", {
        name: "scan_folder",
        arguments: { path: dir, recursive: false },
      });
      const flatData = toolJson(flat, "scan_folder mixed flat");
      assert(flatData.data.summary.files === 2, "non-recursive scan should see 2 top-level files");
      assert(!flatData.data.files.some((f) => f.path.includes("/")), "non-recursive scan leaked nested file");

      const badStatus = await server.request("tools/call", {
        name: "scan_folder",
        arguments: { path: dir, status: "nonsense" },
      });
      const badStatusData = toolText(badStatus, "scan_folder bad status");
      assert(badStatusData.isError && /unknown status/.test(badStatusData.text), "bad status not rejected");

      const missing = await server.request("tools/call", {
        name: "scan_folder",
        arguments: { path: path.join(tempDir, "no-such-dir") },
      });
      const missingData = toolText(missing, "scan_folder missing");
      assert(missingData.isError && /folder not found/.test(missingData.text), "missing folder not reported");

      const notDir = await server.request("tools/call", {
        name: "scan_folder",
        arguments: { path: FIXTURE },
      });
      const notDirData = toolText(notDir, "scan_folder file");
      assert(notDirData.isError && /not a directory/.test(notDirData.text), "file passed as folder not rejected");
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
