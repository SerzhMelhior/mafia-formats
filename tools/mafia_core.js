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
      const fd = web.diff.diffRoots(refDetected.root, detected.root);
      const bd = web.diff.byteDiff(refBuf, buf);
      const maxChanges = opts.maxChanges > 0 ? opts.maxChanges : 50;
      const listed = fd.changes.slice(0, maxChanges).map((ch) => changeToJson(ch, web.diff));
      const reference = {
        file: opts.ref,
        format: refDetected.format.id,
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
  verifyOne,
  fieldEntries,
};
