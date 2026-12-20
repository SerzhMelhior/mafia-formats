// Shared Mafia formats core used by the CLI (mafia.js) and the MCP server.
// Loads the committed browser bundle (formats.js + parsers.js) and diff.js.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");
const YAML = require("yaml");

const ROOT = path.resolve(__dirname, "..");
const FIXTURES = path.join(ROOT, "fixtures", "hashes.yaml");

let webBundle = null;

function loadWebBundle() {
  if (webBundle) return webBundle;
  const formatsPath = path.join(ROOT, "web", "formats.js");
  const parsersPath = path.join(ROOT, "web", "parsers.js");
  if (!fs.existsSync(formatsPath) || !fs.existsSync(parsersPath)) {
    throw new Error("web bundle is missing; run npm run build-web");
  }
  vm.runInThisContext(fs.readFileSync(formatsPath, "utf8"), { filename: formatsPath });
  vm.runInThisContext(fs.readFileSync(parsersPath, "utf8"), { filename: parsersPath });
  const diff = require(path.join(ROOT, "web", "diff.js"));
  if (!globalThis.MafiaParsers || !globalThis.KaitaiStream || !globalThis.MAFIA_FORMATS) {
    throw new Error("web bundle did not initialize; run npm run build-web");
  }
  webBundle = {
    formats: globalThis.MAFIA_FORMATS,
    parsers: globalThis.MafiaParsers,
    KS: globalThis.KaitaiStream,
    diff,
    meta: globalThis.MAFIA_META || {},
    codeCards: globalThis.MAFIA_CODE_CARDS || [],
  };
  return webBundle;
}

function loadFixtureHashes() {
  const map = new Map();
  if (!fs.existsSync(FIXTURES)) return map;
  const data = YAML.parse(fs.readFileSync(FIXTURES, "utf8"));
  function add(hash, record) {
    if (hash) map.set(String(hash).toLowerCase(), record);
  }
  if (data.game_exe && data.game_exe.sha256) {
    add(data.game_exe.sha256, {
      path: data.game_exe.path,
      format: "mafia.pc.pe32",
      size: data.game_exe.size,
      note: "Game.exe",
    });
  }
  for (const sample of data.samples || []) {
    if (!sample.sha256) continue;
    add(sample.sha256, {
      path: sample.path,
      format: sample.format,
      size: sample.size,
      note: sample.note || "",
    });
  }
  return map;
}

function parseWebFormat(web, format, buf) {
  if (!format || !format.parser || !web.parsers.has(format.parser)) {
    throw new Error("no parser for " + (format && format.id ? format.id : "format"));
  }
  const mod = web.parsers.get(format.parser);
  const Type = mod && mod[format.parser];
  if (typeof Type !== "function") throw new Error("parser class missing: " + format.parser);
  const stream = new web.KS(buf);
  const root = new Type(stream);
  root._read();
  return { root, consumed: stream.pos };
}

function tryParseWeb(web, format, buf) {
  try {
    const parsed = parseWebFormat(web, format, buf);
    return { ok: true, format, root: parsed.root, consumed: parsed.consumed };
  } catch (err) {
    return {
      ok: false,
      format,
      consumed: 0,
      error: String((err && err.message) || err),
    };
  }
}

function rankCandidates(candidates, totalLength) {
  const full = candidates.filter((r) => r.ok && r.consumed === totalLength);
  if (full.length) {
    full.sort((a, b) => a.format.dir.localeCompare(b.format.dir));
    return full[0];
  }
  const partial = candidates.filter((r) => r.ok);
  if (partial.length) {
    partial.sort((a, b) => b.consumed - a.consumed);
    return partial[0];
  }
  return candidates[0] || { ok: false, error: "no parser accepted this file" };
}

function detectWebFormat(web, buf, fileName, forcedSelector) {
  if (forcedSelector) {
    const format = findFormat(web, forcedSelector);
    if (!format) throw new Error("unknown format: " + forcedSelector);
    const result = tryParseWeb(web, format, buf);
    result.method = "forced";
    return result;
  }
  const lower = path.basename(fileName).toLowerCase();
  const named = [];
  for (const format of web.formats) {
    if (!format.parser) continue;
    const matches = (format.patterns || []).filter((p) => {
      try { return new RegExp(p, "i").test(lower); } catch (err) { return false; }
    });
    if (!matches.length) continue;
    const exact = matches.some((p) => p.indexOf(".*") === -1);
    named.push({ format, specificity: exact ? 2 : 1, patternLength: Math.max(...matches.map((p) => p.length)) });
  }
  if (named.length) {
    const results = named.map((item) => {
      const result = tryParseWeb(web, item.format, buf);
      result.method = "extension";
      result.specificity = item.specificity;
      result.patternLength = item.patternLength;
      return result;
    });
    const full = results.filter((r) => r.ok && r.consumed === buf.length);
    if (full.length) {
      full.sort((a, b) =>
        (b.specificity - a.specificity) ||
        (b.patternLength - a.patternLength) ||
        a.format.dir.localeCompare(b.format.dir));
      return full[0];
    }
    return rankCandidates(results, buf.length);
  }
  const all = [];
  for (const format of web.formats) {
    if (!format.parser) continue;
    const result = tryParseWeb(web, format, buf);
    result.method = "trial parse";
    if (result.ok && result.consumed === buf.length) return result;
    all.push(result);
  }
  return rankCandidates(all, buf.length);
}

function findFormat(web, selector) {
  if (!selector) return null;
  const wanted = String(selector).trim().toLowerCase();
  return web.formats.find((f) =>
    String(f.dir).toLowerCase() === wanted ||
    String(f.id).toLowerCase() === wanted ||
    String(f.name).toLowerCase() === wanted) || null;
}

function changeToJson(change, diff) {
  return {
    path: change.path,
    change: change.change,
    before: diff.entryJSON(change.a),
    after: diff.entryJSON(change.b),
  };
}

function buildDiff(web, aBuf, aRoot, bBuf, bRoot, limit) {
  const fd = web.diff.diffRoots(aRoot, bRoot);
  const bd = web.diff.byteDiff(aBuf, bBuf);
  const maxChanges = limit > 0 ? limit : 100;
  const listed = fd.changes.slice(0, maxChanges).map((ch) => changeToJson(ch, web.diff));
  return {
    byteDiff: bd,
    counts: fd.counts,
    entriesA: fd.entriesA,
    entriesB: fd.entriesB,
    truncated: fd.truncated,
    semanticIdentical: fd.counts.total === 0,
    identical: bd.identical && fd.counts.total === 0,
    changes: listed,
    changesTruncated: fd.changes.length > listed.length,
    changesTotal: fd.changes.length,
  };
}

function formatSummary(format) {
  if (!format) return null;
  return {
    id: format.id,
    dir: format.dir,
    name: format.name,
    coverage: format.coverage || null,
  };
}

function analyzeFile(web, filePath, forcedSelector) {
  const buf = fs.readFileSync(filePath);
  const detected = detectWebFormat(web, buf, filePath, forcedSelector || null);
  return {
    file: filePath,
    name: path.basename(filePath),
    buf,
    detected,
    format: detected.format || null,
    ok: Boolean(detected.ok),
    complete: Boolean(detected.ok && detected.consumed === buf.length),
    consumed: detected.ok ? detected.consumed : 0,
    error: detected.ok ? null : (detected.error || "no parser accepted this file"),
  };
}

function sideSummary(side) {
  return {
    file: side.file,
    name: side.name,
    size: side.buf.length,
    format: formatSummary(side.format),
    detection: side.detected.method || null,
    consumed: side.consumed,
    parsedBytes: side.consumed,
    parsedPercent: side.buf.length && side.ok ? (side.consumed / side.buf.length) * 100 : 0,
    unparsedBytes: side.ok ? side.buf.length - side.consumed : side.buf.length,
    complete: side.complete,
    error: side.error,
  };
}

function diffFiles(web, fileA, fileB, opts) {
  opts = opts || {};
  const a = analyzeFile(web, fileA, opts.format || null);
  const b = analyzeFile(web, fileB, opts.format || null);
  const base = {
    ok: false,
    error: null,
    format: null,
    a: sideSummary(a),
    b: sideSummary(b),
    warnings: [],
  };
  if (!a.ok || !b.ok) {
    const parts = [];
    if (!a.ok) parts.push("A parse error: " + a.error);
    if (!b.ok) parts.push("B parse error: " + b.error);
    base.error = parts.join("; ");
    return base;
  }
  if (!a.format || !b.format || a.format.dir !== b.format.dir) {
    base.error = "different formats: A is " + (a.format ? a.format.id : "unknown") +
      ", B is " + (b.format ? b.format.id : "unknown") +
      " (use format to force one)";
    return base;
  }
  const diff = buildDiff(web, a.buf, a.detected.root, b.buf, b.detected.root, opts.limit || 100);
  if (diff.truncated) base.warnings.push("entry limit reached; comparison was truncated");
  if (!a.complete) base.warnings.push("partial parse: A consumed " + a.consumed + "/" + a.buf.length + " bytes");
  if (!b.complete) base.warnings.push("partial parse: B consumed " + b.consumed + "/" + b.buf.length + " bytes");
  return Object.assign(base, {
    ok: true,
    format: formatSummary(a.format),
    byteDiff: diff.byteDiff,
    counts: diff.counts,
    entriesA: diff.entriesA,
    entriesB: diff.entriesB,
    truncated: diff.truncated,
    semanticIdentical: diff.semanticIdentical,
    identical: diff.identical,
    changesTotal: diff.changesTotal,
    changesTruncated: diff.changesTruncated,
    changes: diff.changes,
  });
}

function verifyOne(web, filePath, opts, fixtureHashes) {
  const buf = fs.readFileSync(filePath);
  const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
  const fixture = fixtureHashes.get(sha256) || null;
  const detected = detectWebFormat(web, buf, filePath, opts.format);
  const format = detected.format || null;
  const problems = [];

  if (!detected.ok) {
    problems.push("parse error: " + (detected.error || "no parser accepted this file"));
  } else if (detected.consumed !== buf.length) {
    problems.push("unparsed bytes: " + (buf.length - detected.consumed) + " of " + buf.length);
  }

  const result = {
    file: filePath,
    size: buf.length,
    sha256,
    ok: true,
    format: format ? {
      id: format.id,
      dir: format.dir,
      name: format.name,
      status: format.status || null,
      coverage: format.coverage || null,
      parser: format.parser || null,
    } : null,
    detection: detected.method || null,
    consumed: detected.ok ? detected.consumed : 0,
    parsedPercent: buf.length && detected.ok ? (detected.consumed / buf.length) * 100 : 0,
    unparsedBytes: detected.ok ? buf.length - detected.consumed : buf.length,
    fixture: fixture ? {
      path: fixture.path,
      format: fixture.format,
      note: fixture.note || "",
    } : null,
    problems,
    reference: null,
  };

  if (opts.ref) {
    const refBuf = fs.readFileSync(opts.ref);
    let refDetected;
    if (opts.format) {
      if (!format) {
        problems.push("reference: target has no parsed format");
        refDetected = { ok: false, error: "no target format", format: null };
      } else {
        refDetected = tryParseWeb(web, format, refBuf);
        refDetected.method = "forced";
      }
    } else {
      refDetected = detectWebFormat(web, refBuf, opts.ref, null);
    }
    if (!refDetected.ok) {
      problems.push("reference parse error: " + (refDetected.error || "unknown"));
    } else if (refDetected.consumed !== refBuf.length) {
      problems.push("reference unparsed bytes: " + (refBuf.length - refDetected.consumed));
    }
    if (refDetected.ok && format && refDetected.format && refDetected.format.dir !== format.dir) {
      problems.push("reference format mismatch: " + refDetected.format.id + " != " + format.id);
    }
    if (detected.ok && refDetected.ok && format && refDetected.format &&
        refDetected.format.dir === format.dir) {
      // Reference is A (before), the verified file is B (after).
      const fd = buildDiff(web, refBuf, refDetected.root, buf, detected.root,
        opts.maxChanges > 0 ? opts.maxChanges : 50);
      const reference = Object.assign({
        file: opts.ref,
        format: refDetected.format.id,
      }, fd);
      result.reference = reference;
      if (fd.counts.total > 0 && !opts.allowChanges) {
        problems.push(
          fd.counts.total + " semantic field change(s) vs reference " +
          "(changed " + fd.counts.changed + ", added " + fd.counts.added +
          ", removed " + fd.counts.removed + ")"
        );
      }
    }
  }

  result.ok = problems.length === 0;
  return result;
}

// Flattened field suggestions for search/get_format.
function fieldEntries(format, options) {
  const out = [];
  const maxEntries = (options && options.maxEntries) || 3000;
  const spec = format && format.spec;
  if (!spec) return out;
  const stack = new Set();
  function emit(node, path) {
    if (out.length >= maxEntries) return;
    out.push({
      path,
      id: node.id || null,
      type: typeof node.type === "string" ? node.type : (node.type && typeof node.type === "object" ? "switch" : null),
      doc: node.doc || null,
      enum: node.enum || null,
      if: node.if || null,
      repeat: node.repeat || null,
      "repeat-expr": node["repeat-expr"] || null,
      size: node.size || null,
    });
  }
  function walkType(type, prefix, depth) {
    if (!type || depth > 10 || out.length >= maxEntries || stack.has(type)) return;
    stack.add(type);
    (type.seq || []).forEach((node) => {
      if (out.length >= maxEntries) return;
      const p = prefix ? prefix + "." + node.id : node.id;
      emit(node, p);
      const t = node.type;
      if (t && typeof t === "object" && t.cases) {
        Object.keys(t.cases).forEach((key) => {
          const target = t.cases[key];
          if (typeof target === "string" && spec.types && spec.types[target]) {
            walkType(spec.types[target], p + "[" + key + "]", depth + 1);
          }
        });
      } else if (typeof t === "string" && spec.types && spec.types[t]) {
        walkType(spec.types[t], p, depth + 1);
      }
    });
    stack.delete(type);
  }
  walkType(spec, "", 0);
  return out;
}

// ------------------------------------------------------------ folder scan

const MAX_SCAN_BYTES = 128 * 1024 * 1024;
const SCAN_STATUSES = new Set(["all", "ok", "partial", "error", "unknown", "skipped"]);

function scanFolder(web, dir, opts) {
  opts = opts || {};
  const rootDir = path.resolve(dir);
  if (!fs.existsSync(rootDir)) throw new Error("folder not found: " + rootDir);
  if (!fs.statSync(rootDir).isDirectory()) throw new Error("not a directory: " + rootDir);
  const recursive = opts.recursive !== false;
  const maxFiles = opts.maxFiles > 0 ? opts.maxFiles : 5000;
  const status = opts.status ? String(opts.status) : "all";
  if (!SCAN_STATUSES.has(status)) throw new Error("unknown status filter: " + status);

  const matchers = web.formats.map((format) => {
    const regexes = (format.patterns || []).map((p) => {
      try { return new RegExp(p, "i"); } catch (err) { return null; }
    }).filter(Boolean);
    return { format, regexes };
  });
  function detectByName(name) {
    const lower = name.toLowerCase();
    return matchers
      .filter((m) => m.regexes.some((re) => re.test(lower)))
      .map((m) => m.format);
  }

  const walked = [];
  let walkTruncated = false;
  let seenFiles = 0;
  function walk(absDir, relDir) {
    let entries;
    try {
      entries = fs.readdirSync(absDir, { withFileTypes: true });
    } catch (err) {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (walkTruncated) return;
      if (entry.isSymbolicLink()) continue;
      const abs = path.join(absDir, entry.name);
      const rel = relDir ? relDir + "/" + entry.name : entry.name;
      if (entry.isDirectory()) {
        if (recursive) walk(abs, rel);
      } else if (entry.isFile()) {
        seenFiles += 1;
        if (seenFiles > maxFiles) {
          walkTruncated = true;
          return;
        }
        walked.push({ full: abs, relPath: rel, name: entry.name });
      }
    }
  }
  walk(rootDir, "");

  function scanOne(info) {
    const item = {
      path: info.relPath,
      size: 0,
      status: "unknown",
      format: null,
      consumed: 0,
      parsedPercent: 0,
      coverage: null,
      note: "",
    };
    let size = 0;
    try {
      size = fs.statSync(info.full).size;
      item.size = size;
    } catch (err) {
      item.status = "error";
      item.note = "stat error: " + String((err && err.message) || err);
      return item;
    }
    const named = detectByName(info.name);
    if (!named.length) {
      item.note = "no format pattern matches";
      return item;
    }
    if (!named.some((format) => format.parser)) {
      item.note = "format has no parser";
      return item;
    }
    if (size > MAX_SCAN_BYTES) {
      item.status = "skipped";
      item.note = "larger than 128 MiB";
      return item;
    }
    let buf;
    try {
      buf = fs.readFileSync(info.full);
    } catch (err) {
      item.status = "error";
      item.note = "read error: " + String((err && err.message) || err);
      return item;
    }
    item.size = buf.length;
    const detected = detectWebFormat(web, buf, info.name, null);
    const format = detected.format || null;
    if (format) {
      item.format = { id: format.id, dir: format.dir, name: format.name };
      item.coverage = format.coverage || null;
    }
    if (detected.ok) {
      item.consumed = detected.consumed;
      item.parsedPercent = buf.length ? (detected.consumed / buf.length) * 100 : 100;
      if (detected.consumed === buf.length) {
        item.status = "ok";
      } else {
        item.status = "partial";
        item.note = "unparsed bytes: " + (buf.length - detected.consumed);
      }
    } else {
      item.status = "error";
      item.note = detected.error || "parse failed";
    }
    return item;
  }

  const entries = walked.map(scanOne);
  const counts = { total: entries.length, ok: 0, partial: 0, error: 0, unknown: 0, skipped: 0 };
  let totalBytes = 0;
  let parsedBytes = 0;
  const byFormat = new Map();
  for (const entry of entries) {
    counts[entry.status] = (counts[entry.status] || 0) + 1;
    totalBytes += entry.size || 0;
    parsedBytes += entry.consumed || 0;
    if (!entry.format) continue;
    let g = byFormat.get(entry.format.dir);
    if (!g) {
      g = {
        format: entry.format.id,
        dir: entry.format.dir,
        name: entry.format.name,
        coverage: entry.coverage || null,
        files: 0,
        ok: 0,
        partial: 0,
        error: 0,
      };
      byFormat.set(entry.format.dir, g);
    }
    g.files += 1;
    if (entry.status === "ok") g.ok += 1;
    else if (entry.status === "partial") g.partial += 1;
    else g.error += 1;
  }
  const formats = Array.from(byFormat.values()).sort((a, b) =>
    (b.files - a.files) || a.dir.localeCompare(b.dir));

  const text = opts.filter ? String(opts.filter).trim().toLowerCase() : "";
  const filtered = entries.filter((entry) => {
    if (status !== "all" && entry.status !== status) return false;
    if (!text) return true;
    const haystack = [
      entry.path, entry.status, entry.note || "",
      entry.format ? entry.format.dir : "",
      entry.format ? entry.format.id : "",
      entry.format ? entry.format.name : "",
    ].join(" ").toLowerCase();
    return haystack.includes(text);
  });
  const limit = opts.limit > 0 ? opts.limit : 200;
  const listed = filtered.slice(0, limit);
  return {
    folder: path.basename(rootDir),
    path: rootDir,
    recursive,
    maxFiles,
    truncated: walkTruncated,
    summary: {
      files: counts.total,
      ok: counts.ok,
      partial: counts.partial,
      error: counts.error,
      unknown: counts.unknown,
      skipped: counts.skipped,
      totalBytes,
      parsedBytes,
      formats,
    },
    filter: { status, text: text || null },
    filesTotal: filtered.length,
    filesReturned: listed.length,
    filesTruncated: filtered.length > listed.length,
    files: listed,
  };
}

// ------------------------------------------------------------ code cards

function parseFormatSources(format) {
  const paths = [];
  const symbols = [];
  for (const raw of (format && format.sources) || []) {
    const s = String(raw);
    if (!/^marvis-re:/i.test(s)) continue;
    const rest = s.replace(/^marvis-re:\s*/i, "").trim();
    let filePart = rest;
    const open = rest.indexOf("(");
    const close = rest.lastIndexOf(")");
    if (open !== -1 && close > open) {
      filePart = rest.slice(0, open).trim();
      const inside = rest.slice(open + 1, close);
      inside.split(",").forEach((part) => {
        const token = part.trim().split(/\s+/)[0];
        if (!token) return;
        symbols.push(token);
        const cls = token.split("::")[0];
        if (cls && cls !== token) symbols.push(cls);
      });
    }
    filePart.split(/\s+\/\s+/).forEach((p) => {
      p = p.trim().replace(/\\/g, "/");
      if (p) paths.push(p);
    });
  }
  return { paths, symbols };
}

function sourceStem(p) {
  return String(p).replace(/\\/g, "/").split("/").pop().replace(/\.[^.]+$/, "").toLowerCase();
}

function cardMatchesFormat(card, src) {
  const cardSource = card.source ? String(card.source).replace(/^marvis-re:\s*/i, "").trim() : "";
  if (cardSource) {
    const clean = cardSource.replace(/\\/g, "/");
    const cardStem = sourceStem(clean);
    for (const p of src.paths) {
      const sp = String(p).replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
      if (!sp) continue;
      if (clean === sp || clean.includes(sp) || sp.includes(clean) || cardStem === sourceStem(sp)) return true;
    }
  }
  for (const sym of src.symbols) {
    if (sym && (sym === card.name || sym === card.symbol)) return true;
  }
  return false;
}

function cardMembers(card) {
  const out = [];
  for (const f of card.fields || []) {
    if (typeof f === "string") out.push(f);
    else if (f && typeof f === "object" && f.name) out.push(String(f.name));
  }
  for (const m of card.methods || []) {
    if (typeof m === "string") out.push(m);
    else if (m && typeof m === "object" && m.name) out.push(String(m.name));
  }
  for (const s of card.slots || []) {
    if (s && typeof s === "object" && s.name) out.push(String(s.name));
  }
  return out;
}

function cardHaystack(card) {
  const parts = [
    card.id, card.name, card.kind, card.symbol, card.source,
    card.address, card.end, card.constructor, card.destructor, card.vtable,
    card.owner, card.signature, card.calling_convention, card.actor_type,
    card.notes, card.game, card.build, card.confidence,
  ];
  for (const key of ["bases", "evidence", "calls", "conditions", "side_effects", "locals", "vtables"]) {
    if (Array.isArray(card[key])) {
      for (const v of card[key]) parts.push(typeof v === "string" ? v : JSON.stringify(v));
    }
  }
  for (const f of card.fields || []) parts.push(typeof f === "string" ? f : JSON.stringify(f));
  for (const m of card.methods || []) parts.push(typeof m === "string" ? m : JSON.stringify(m));
  for (const s of card.slots || []) {
    parts.push(s && typeof s === "object" ? [s.name, s.address].filter(Boolean).join(" ") : String(s));
  }
  return parts.filter((v) => v !== undefined && v !== null && v !== "").join(" ").toLowerCase();
}

function searchCodeCards(web, opts) {
  opts = opts || {};
  const query = opts.query ? String(opts.query).trim().toLowerCase() : "";
  const kind = opts.kind ? String(opts.kind).toLowerCase() : null;
  let sourceIndex = null;
  if (opts.format) {
    const format = findFormat(web, opts.format);
    if (!format) throw new Error("unknown format: " + opts.format);
    sourceIndex = parseFormatSources(format);
  }
  const matched = [];
  for (const card of web.codeCards || []) {
    if (kind && String(card.kind || "").toLowerCase() !== kind) continue;
    if (sourceIndex && !cardMatchesFormat(card, sourceIndex)) continue;
    const name = String(card.name || "").toLowerCase();
    const id = String(card.id || "").toLowerCase();
    const members = cardMembers(card).map((m) => m.toLowerCase());
    const haystack = cardHaystack(card);
    let score = 0;
    if (query) {
      if (name === query) score += 100;
      else if (name.startsWith(query)) score += 60;
      else if (name.includes(query)) score += 40;
      if (id.includes(query)) score += 20;
      if (members.some((n) => n === query)) score += 35;
      else if (members.some((n) => n.includes(query))) score += 15;
      if (haystack.includes(query)) score += 5;
      if (score === 0) continue;
    }
    matched.push({ card, score });
  }
  matched.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const kindCmp = String(a.card.kind || "").localeCompare(String(b.card.kind || ""));
    if (kindCmp) return kindCmp;
    return String(a.card.name || "").localeCompare(String(b.card.name || ""));
  });
  const limit = opts.limit > 0 ? opts.limit : 20;
  const listed = matched.slice(0, limit).map((m) => m.card);
  return {
    query: opts.query || null,
    kind: kind || null,
    format: opts.format || null,
    total: matched.length,
    returned: listed.length,
    truncated: matched.length > listed.length,
    meta: web.meta || {},
    cards: listed,
  };
}

module.exports = {
  ROOT,
  loadWebBundle,
  loadFixtureHashes,
  parseWebFormat,
  tryParseWeb,
  rankCandidates,
  detectWebFormat,
  findFormat,
  changeToJson,
  buildDiff,
  formatSummary,
  analyzeFile,
  sideSummary,
  diffFiles,
  verifyOne,
  fieldEntries,
  scanFolder,
  SCAN_STATUSES,
  MAX_SCAN_BYTES,
  searchCodeCards,
};
