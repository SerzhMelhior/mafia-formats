#!/usr/bin/env node
// Minimal stdio MCP server for the Mafia formats knowledge base.
// Protocol: newline-delimited JSON-RPC 2.0 over stdin/stdout (MCP stdio).
// Tools: list_formats, get_format, search_fields, parse_file, verify_file,
//        diff_files, get_code_cards, scan_folder.
const fs = require("fs");
const path = require("path");
const readline = require("readline");
const core = require("./mafia_core");

const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8"));
const SERVER_NAME = "mafia-formats";
const DEFAULT_PROTOCOL = "2024-11-05";
const SUPPORTED_PROTOCOLS = new Set(["2025-06-18", "2025-03-26", "2024-11-05"]);
const DEFAULT_MAX_ENTRIES = 3000;

const TOOLS = [
  {
    name: "list_formats",
    description: "List all registered Mafia: The City of Lost Heaven formats with id, directory, status, parser availability and documented coverage.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "get_format",
    description: "Get a format's metadata, coverage, sources, README and flattened field definitions (Kaitai spec). Accepts a format dir, id or name such as 4ds or mafia.pc.4ds.",
    inputSchema: {
      type: "object",
      properties: {
        format: { type: "string", description: "Format directory, id or name (e.g. 4ds, mafia.pc.4ds, 4DS model)." },
        include_readme: { type: "boolean", description: "Include formats/<dir>/README.md (default true)." },
        include_fields: { type: "boolean", description: "Include flattened field list (default true)." },
      },
      required: ["format"],
      additionalProperties: false,
    },
  },
  {
    name: "search_fields",
    description: "Search field definitions, docs, types and enums across all Mafia format specs. Optional format filter narrows the search.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Text to find in field ids, paths, docs, types or enums." },
        format: { type: "string", description: "Optional format directory, id or name." },
        limit: { type: "integer", minimum: 1, maximum: 200, description: "Maximum matches to return (default 50)." },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "parse_file",
    description: "Parse a local file using the repository's Kaitai parsers. Auto-detects the format or uses the optional format argument, reports consumed bytes and returns a bounded list of flattened field values (optional path prefix).",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "Local file path to parse." },
        format: { type: "string", description: "Optional format directory, id or name; auto-detect when omitted." },
        prefix: { type: "string", description: "Optional field path prefix to filter returned fields (e.g. nodes[0])." },
        limit: { type: "integer", minimum: 1, maximum: 1000, description: "Maximum fields to return (default 100)." },
      },
      required: ["path"],
      additionalProperties: false,
    },
  },
  {
    name: "verify_file",
    description: "Verify a local file like `mafia verify`: format detection, complete parse (consumed == size), SHA-256 and pinned fixture check, documented coverage, and optional semantic comparison against a reference file.",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "Local file path to verify." },
        ref: { type: "string", description: "Optional reference/before file for semantic diff." },
        format: { type: "string", description: "Optional format directory, id or name." },
        allow_changes: { type: "boolean", description: "Report semantic differences vs ref without failing (default false)." },
        max_changes: { type: "integer", minimum: 0, maximum: 1000, description: "Maximum listed reference changes (default 50)." },
      },
      required: ["path"],
      additionalProperties: false,
    },
  },
  {
    name: "diff_files",
    description: "Semantic diff of two local builds of the same Mafia format (the same comparison as the browser inspector Semantic diff tab): parsed field changes with before/after values and byte offsets, raw byte diff counts, and unchanged/changed status. Differences are returned as data, not as a tool error.",
    inputSchema: {
      type: "object",
      properties: {
        a: { type: "string", description: "Before/reference local file path (A)." },
        b: { type: "string", description: "After/modified local file path (B)." },
        format: { type: "string", description: "Optional format directory, id or name; forces both sides when auto-detection is ambiguous or differs." },
        limit: { type: "integer", minimum: 1, maximum: 1000, description: "Maximum semantic changes to list (default 100)." },
      },
      required: ["a", "b"],
      additionalProperties: false,
    },
  },
  {
    name: "get_code_cards",
    description: "Search Game.exe binary cards (classes, functions, vtables) from binary/game_exe: addresses, vtables, fields, methods, slots, evidence and marvis-re source links. Search by class/function/field name, address, symbol, note or evidence; optionally filter by kind or by a format's linked marvis-re sources (like the inspector Code tab).",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Optional case-insensitive text to find in card names, ids, symbols, sources, addresses, fields, methods, slots, notes or evidence." },
        kind: { type: "string", enum: ["class", "function", "vtable"], description: "Optional card kind filter." },
        format: { type: "string", description: "Optional format directory, id or name: keep cards linked to this format's marvis-re sources." },
        limit: { type: "integer", minimum: 1, maximum: 100, description: "Maximum cards to return (default 20)." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "scan_folder",
    description: "Recursively scan a local folder (for example a Mafia game directory) against file-name patterns: parse each recognized file, report ok/partial/error/unknown/skipped status, parsed %, documented coverage and per-format summary. Unrecognized files are not trial-parsed, so scanning is fast. Files larger than 128 MiB are skipped.",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "Local folder path to scan." },
        recursive: { type: "boolean", description: "Descend into subfolders (default true)." },
        max_files: { type: "integer", minimum: 1, maximum: 20000, description: "Maximum files to inspect (default 5000); truncated is true when the cap is reached." },
        status: { type: "string", enum: ["all", "ok", "partial", "error", "unknown", "skipped"], description: "Only list files with this status (default all)." },
        filter: { type: "string", description: "Optional case-insensitive substring filter on relative path, status, note or format." },
        limit: { type: "integer", minimum: 1, maximum: 2000, description: "Maximum files to list (default 200). The summary always covers every scanned file." },
      },
      required: ["path"],
      additionalProperties: false,
    },
  },
];

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(n)));
}

function requireString(args, key) {
  if (!args || typeof args[key] !== "string" || !args[key].trim()) {
    throw new Error("missing required string argument: " + key);
  }
  return args[key];
}

function resolveExisting(p, label) {
  const full = path.resolve(process.cwd(), String(p));
  if (!fs.existsSync(full)) throw new Error(label + " not found: " + full);
  if (!fs.statSync(full).isFile()) throw new Error(label + " is not a file: " + full);
  return full;
}

let fieldIndex = null;

function getFieldIndex() {
  if (fieldIndex) return fieldIndex;
  const web = core.loadWebBundle();
  const out = [];
  for (const format of web.formats) {
    if (!format.spec) continue;
    for (const field of core.fieldEntries(format, { maxEntries: DEFAULT_MAX_ENTRIES })) {
      out.push({
        format: format.dir,
        formatId: format.id,
        formatName: format.name,
        ...field,
      });
    }
  }
  fieldIndex = out;
  return out;
}

function formatCard(format) {
  return {
    id: format.id,
    dir: format.dir,
    name: format.name,
    title: format.title || null,
    status: format.status || null,
    confidence: format.confidence || null,
    files: format.files || [],
    patterns: format.patterns || [],
    extensions: format.extensions || [],
    coverage: format.coverage || null,
    parser: format.parser || null,
    sources: format.sources || [],
    notes: format.notes || null,
  };
}

function handleListFormats() {
  const web = core.loadWebBundle();
  return {
    data: {
      count: web.formats.length,
      formats: web.formats.map((format) => {
        const card = formatCard(format);
        return {
          id: card.id,
          dir: card.dir,
          name: card.name,
          status: card.status,
          coverage: card.coverage,
          parser: Boolean(card.parser),
          files: card.files,
        };
      }),
    },
  };
}

function handleGetFormat(args) {
  const web = core.loadWebBundle();
  const selector = requireString(args, "format");
  const format = core.findFormat(web, selector);
  if (!format) throw new Error("unknown format: " + selector);
  const data = formatCard(format);
  data.readme_path = "formats/" + format.dir + "/README.md";
  if (format.spec) data.spec_path = "formats/" + format.dir + "/format.ksy";
  if (args.include_readme !== false) {
    const readmePath = path.join(core.ROOT, "formats", format.dir, "README.md");
    if (fs.existsSync(readmePath)) data.readme = fs.readFileSync(readmePath, "utf8");
  }
  if (args.include_fields !== false && format.spec) {
    data.fields = core.fieldEntries(format, { maxEntries: DEFAULT_MAX_ENTRIES });
    data.fields_truncated = data.fields.length >= DEFAULT_MAX_ENTRIES;
  }
  return { data };
}

function handleSearchFields(args) {
  const query = requireString(args, "query").trim().toLowerCase();
  const limit = clampInt(args.limit, 1, 200, 50);
  const web = core.loadWebBundle();
  let formatDir = null;
  if (args.format) {
    const format = core.findFormat(web, String(args.format));
    if (!format) throw new Error("unknown format: " + args.format);
    formatDir = format.dir;
  }
  const index = getFieldIndex();
  const matches = [];
  for (const entry of index) {
    if (formatDir && entry.format !== formatDir) continue;
    const haystack = [
      entry.path, entry.id || "", entry.type || "", entry.doc || "",
      entry.enum ? JSON.stringify(entry.enum) : "",
    ].join(" ").toLowerCase();
    if (!haystack.includes(query)) continue;
    let score = 0;
    if ((entry.id || "").toLowerCase() === query) score += 100;
    if ((entry.id || "").toLowerCase().includes(query)) score += 40;
    if ((entry.path || "").toLowerCase().includes(query)) score += 20;
    if ((entry.doc || "").toLowerCase().includes(query)) score += 10;
    matches.push({ score, entry });
  }
  matches.sort((a, b) =>
    (b.score - a.score) ||
    a.entry.format.localeCompare(b.entry.format) ||
    a.entry.path.localeCompare(b.entry.path));
  const total = matches.length;
  const listed = matches.slice(0, limit).map((m) => ({
    format: m.entry.format,
    formatId: m.entry.formatId,
    path: m.entry.path,
    id: m.entry.id,
    type: m.entry.type,
    doc: m.entry.doc,
    enum: m.entry.enum,
    if: m.entry.if,
    repeat: m.entry.repeat,
    repeatExpr: m.entry["repeat-expr"],
    size: m.entry.size,
  }));
  return { data: { query: args.query, total, returned: listed.length, truncated: total > listed.length, matches: listed } };
}

function handleParseFile(args) {
  const web = core.loadWebBundle();
  const filePath = resolveExisting(requireString(args, "path"), "file");
  let forced = null;
  if (args.format) {
    const format = core.findFormat(web, String(args.format));
    if (!format) throw new Error("unknown format: " + args.format);
    forced = format.dir;
  }
  const buf = fs.readFileSync(filePath);
  const detected = core.detectWebFormat(web, buf, filePath, forced);
  const format = detected.format || null;
  const result = {
    ok: Boolean(detected.ok),
    complete: Boolean(detected.ok && detected.consumed === buf.length),
    file: filePath,
    size: buf.length,
    format: format ? {
      id: format.id,
      dir: format.dir,
      name: format.name,
      coverage: format.coverage || null,
    } : null,
    detection: detected.method || null,
    consumed: detected.ok ? detected.consumed : 0,
    parsedPercent: buf.length && detected.ok ? (detected.consumed / buf.length) * 100 : 0,
    unparsedBytes: detected.ok ? buf.length - detected.consumed : buf.length,
    error: detected.ok ? null : (detected.error || "parse failed"),
    fieldsTotal: 0,
    fieldsReturned: 0,
    fieldsTruncated: false,
    fields: [],
  };
  if (detected.ok) {
    const flat = web.diff.flatten(detected.root, { maxEntries: 500000 });
    let entries = flat.entries;
    if (args.prefix) {
      const prefix = String(args.prefix);
      entries = entries.filter((e) =>
        e.path === prefix || e.path.startsWith(prefix + ".") || e.path.startsWith(prefix + "["));
    }
    const limit = clampInt(args.limit, 1, 1000, 100);
    result.fieldsTotal = entries.length;
    result.fields = entries.slice(0, limit).map((e) => ({
      path: e.path,
      value: web.diff.formatValue(e),
      kind: e.kind,
      offset: e.start !== undefined ? e.start : null,
      size: e.start !== undefined && e.end !== undefined ? e.end - e.start + 1 : null,
    }));
    result.fieldsReturned = result.fields.length;
    result.fieldsTruncated = entries.length > result.fields.length || flat.truncated;
  }
  return { data: result, isError: !detected.ok };
}

function handleVerifyFile(args) {
  const web = core.loadWebBundle();
  const filePath = resolveExisting(requireString(args, "path"), "file");
  let format = null;
  if (args.format) {
    const found = core.findFormat(web, String(args.format));
    if (!found) throw new Error("unknown format: " + args.format);
    format = found.dir;
  }
  let ref = null;
  if (args.ref) ref = resolveExisting(requireString(args, "ref"), "reference file");
  const opts = {
    format,
    ref,
    allowChanges: Boolean(args.allow_changes),
    maxChanges: clampInt(args.max_changes, 0, 1000, 50),
  };
  const fixtures = core.loadFixtureHashes();
  const result = core.verifyOne(web, filePath, opts, fixtures);
  return { data: result, isError: !result.ok };
}

function handleDiffFiles(args) {
  const web = core.loadWebBundle();
  const a = resolveExisting(requireString(args, "a"), "file A");
  const b = resolveExisting(requireString(args, "b"), "file B");
  let format = null;
  if (args.format) {
    const found = core.findFormat(web, String(args.format));
    if (!found) throw new Error("unknown format: " + args.format);
    if (!found.parser) throw new Error("format has no parser: " + found.id);
    format = found.dir;
  }
  const limit = clampInt(args.limit, 1, 1000, 100);
  const result = core.diffFiles(web, a, b, { format, limit });
  return { data: result, isError: !result.ok };
}

function handleGetCodeCards(args) {
  const web = core.loadWebBundle();
  let format = null;
  if (args.format) {
    const found = core.findFormat(web, String(args.format));
    if (!found) throw new Error("unknown format: " + args.format);
    format = found.dir;
  }
  let kind = null;
  if (args.kind) {
    kind = String(args.kind).toLowerCase();
    if (!["class", "function", "vtable"].includes(kind)) {
      throw new Error("unknown card kind: " + args.kind);
    }
  }
  const limit = clampInt(args.limit, 1, 100, 20);
  const result = core.searchCodeCards(web, {
    query: args.query || "",
    kind,
    format,
    limit,
  });
  return { data: result };
}

function handleScanFolder(args) {
  const web = core.loadWebBundle();
  const dir = path.resolve(process.cwd(), requireString(args, "path"));
  if (!fs.existsSync(dir)) throw new Error("folder not found: " + dir);
  if (!fs.statSync(dir).isDirectory()) throw new Error("not a directory: " + dir);
  const status = args.status === undefined ? "all" : String(args.status);
  if (!core.SCAN_STATUSES.has(status)) throw new Error("unknown status filter: " + status);
  const result = core.scanFolder(web, dir, {
    recursive: args.recursive !== false,
    maxFiles: clampInt(args.max_files, 1, 20000, 5000),
    status,
    filter: args.filter ? String(args.filter) : "",
    limit: clampInt(args.limit, 1, 2000, 200),
  });
  return { data: result };
}

const HANDLERS = {
  list_formats: handleListFormats,
  get_format: handleGetFormat,
  search_fields: handleSearchFields,
  parse_file: handleParseFile,
  verify_file: handleVerifyFile,
  diff_files: handleDiffFiles,
  get_code_cards: handleGetCodeCards,
  scan_folder: handleScanFolder,
};

function send(message) {
  process.stdout.write(JSON.stringify(message) + "\n");
}

function sendResult(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function sendError(id, code, message, data) {
  const error = { code, message };
  if (data !== undefined) error.data = data;
  send({ jsonrpc: "2.0", id, error });
}

function toolText(value, isError) {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  const result = { content: [{ type: "text", text }] };
  if (isError) result.isError = true;
  return result;
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") {
    sendError(msg && msg.id !== undefined ? msg.id : null, -32600, "Invalid Request");
    return;
  }
  const isNotification = msg.id === undefined || msg.id === null;
  const method = msg.method;
  const params = msg.params || {};

  if (isNotification) {
    // notifications/initialized, notifications/cancelled, ... need no reply.
    return;
  }

  if (method === "initialize") {
    const requested = params && typeof params.protocolVersion === "string"
      ? params.protocolVersion
      : DEFAULT_PROTOCOL;
    const protocolVersion = SUPPORTED_PROTOCOLS.has(requested) ? requested : DEFAULT_PROTOCOL;
    sendResult(msg.id, {
      protocolVersion,
      capabilities: {
        tools: { listChanged: false },
      },
      serverInfo: {
        name: SERVER_NAME,
        version: pkg.version,
      },
      instructions:
        "Mafia: The City of Lost Heaven format knowledge base. Read-only tools: " +
        "use list_formats/get_format/search_fields to inspect specifications, " +
        "get_code_cards to look up Game.exe binary cards, parse_file to decode " +
        "a local file, diff_files to compare two builds field-by-field, " +
        "scan_folder to audit a game directory, and verify_file to validate a " +
        "build or compare it with a reference. No game files are uploaded.",
    });
    return;
  }
  if (method === "ping") {
    sendResult(msg.id, {});
    return;
  }
  if (method === "tools/list") {
    sendResult(msg.id, { tools: TOOLS });
    return;
  }
  if (method === "tools/call") {
    const name = params && params.name;
    if (typeof name !== "string" || !HANDLERS[name]) {
      sendError(msg.id, -32602, "Unknown tool: " + String(name));
      return;
    }
    const args = params.arguments && typeof params.arguments === "object" ? params.arguments : {};
    try {
      const outcome = await HANDLERS[name](args);
      if (outcome && outcome.data !== undefined) {
        sendResult(msg.id, toolText(outcome.data, Boolean(outcome.isError)));
      } else {
        sendResult(msg.id, toolText(outcome, false));
      }
    } catch (err) {
      sendResult(msg.id, toolText("Error: " + String((err && err.message) || err), true));
    }
    return;
  }
  sendError(msg.id, -32601, "Method not found: " + String(method));
}

function main() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const text = line.trim();
    if (!text) return;
    let msg;
    try {
      msg = JSON.parse(text);
    } catch (err) {
      sendError(null, -32700, "Parse error");
      return;
    }
    if (Array.isArray(msg)) {
      Promise.all(msg.map((item) => handleMessage(item))).catch(() => {});
    } else {
      handleMessage(msg).catch((err) => {
        if (msg && msg.id !== undefined) {
          sendError(msg.id, -32603, "Internal error: " + String((err && err.message) || err));
        }
      });
    }
  });
  // On stdin EOF let pending tool calls finish; the process exits when idle.
  rl.on("close", () => {});
}

main();
