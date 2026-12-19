#!/usr/bin/env node
// mafia-formats CLI: list, inspect and parse Mafia file formats.
const fs = require("fs");
const os = require("os");
const path = require("path");
const util = require("util");
const vm = require("vm");
const crypto = require("crypto");
const YAML = require("yaml");
const compiler = require("kaitai-struct-compiler");
const KaitaiStream = require("kaitai-struct/KaitaiStream");

const ROOT = path.resolve(__dirname, "..");
const FORMATS = path.join(ROOT, "formats");
const FIXTURES = path.join(ROOT, "fixtures", "hashes.yaml");

function usage() {
  console.log(`mafia-formats <command> [options]

Commands:
  list                         list all registered formats
  info <format>                show format metadata and layout
  parse <format> <file>        parse a file
  dump <format> <file>         parse and print a readable dump
  validate <format> <file>     parse and report OK/FAIL
  verify <file>...             verify third-party builds against specs

Options:
  --json                       JSON output for parse/dump/verify
  --depth <n>                  maximum output depth (default 6)
  --format <format>            verify: force a format instead of detecting
  --ref <file>                 verify: compare parsed fields with a reference
  --allow-changes              verify: report reference differences as OK
  --max-changes <n>            verify: limit listed changes (default 50)
  --help                       show this help

verify checks format detection, a complete parse, known fixture hashes and
the documented format coverage.  With --ref it also runs the semantic field
diff used by the browser inspector.
`);
}

function loadRegistry() {
  const out = [];
  for (const entry of fs.readdirSync(FORMATS, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(FORMATS, entry.name);
    const formatPath = path.join(dir, "format.yaml");
    if (!fs.existsSync(formatPath)) continue;
    const meta = YAML.parse(fs.readFileSync(formatPath, "utf8"));
    const ksyPath = path.join(dir, "format.ksy");
    let ksy = null;
    if (fs.existsSync(ksyPath)) ksy = YAML.parse(fs.readFileSync(ksyPath, "utf8"));
    out.push({ dir: entry.name, meta, ksy, ksyPath, formatPath });
  }
  return out.sort((a, b) => a.dir.localeCompare(b.dir));
}

function findFormat(registry, name) {
  const found = registry.find(
    (f) => f.dir === name || f.meta.id === name || f.meta.name === name
  );
  if (!found) throw new Error(`unknown format: ${name}`);
  return found;
}

function buildImportIndex(registry) {
  const byId = new Map();
  for (const f of registry) {
    if (f.ksy && f.ksy.meta && f.ksy.meta.id) byId.set(f.ksy.meta.id, f.ksyPath);
  }
  return byId;
}

async function compileFormat(entry, byId) {
  if (!entry.ksyPath) throw new Error(`format ${entry.dir} has no format.ksy`);
  const ksy = YAML.parse(fs.readFileSync(entry.ksyPath, "utf8"));
  const importer = {
    importYaml(name) {
      const file = byId.get(name);
      if (!file) return Promise.reject(new Error(`unknown import: ${name}`));
      return Promise.resolve(YAML.parse(fs.readFileSync(file, "utf8")));
    },
  };
  const generated = await compiler.compile("javascript", ksy, importer, false);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mafia-cli-"));
  for (const [name, content] of Object.entries(generated)) {
    fs.writeFileSync(path.join(tmp, name), content);
  }
  const mainName =
    Object.keys(generated).find((n) => n !== "Pe32.js") || "Pe32.js";
  const mod = require(path.join(tmp, mainName));
  return { Type: mod[mainName.replace(/\.js$/, "")], mainName };
}

function clean(value, depth, seen = new WeakSet()) {
  if (value === null || value === undefined) return value;
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "function") return undefined;
  if (Buffer.isBuffer(value)) return value.toString("hex");
  if (typeof value !== "object") return value;
  if (seen.has(value)) return "[cycle]";
  if (depth <= 0) return "[...]";
  seen.add(value);
  if (Array.isArray(value)) {
    return value.slice(0, 100).map((v) => clean(v, depth - 1, seen));
  }
  const out = {};
  for (const [key, val] of Object.entries(value)) {
    if (key.startsWith("_")) continue;
    if (key === "parent" || key === "root") continue;
    const cleaned = clean(val, depth - 1, seen);
    if (cleaned !== undefined) out[key] = cleaned;
  }
  return out;
}

function showList(registry) {
  console.log("ID".padEnd(30), "DIR".padEnd(16), "STATUS".padEnd(20), "SPEC");
  for (const f of registry) {
    const spec = f.ksyPath ? "yes" : "-";
    console.log(
      f.meta.id.padEnd(30),
      f.dir.padEnd(16),
      String(f.meta.status || "").padEnd(20),
      spec
    );
  }
}

function showInfo(registry, name) {
  const f = findFormat(registry, name);
  const m = f.meta;
  console.log(`id:          ${m.id}`);
  console.log(`name:        ${m.name}`);
  console.log(`dir:         formats/${f.dir}`);
  console.log(`status:      ${m.status || ""}`);
  console.log(`confidence:  ${m.confidence || ""}`);
  if (m.files) console.log(`files:       ${m.files.join(", ")}`);
  if (m.bt) console.log(`template:    ${m.bt}`);
  console.log(`spec:        ${f.ksyPath ? "format.ksy" : "-"}`);
  if (m.sources) {
    console.log("sources:");
    for (const s of m.sources) console.log(`  - ${s}`);
  }
  if (m.notes) {
    console.log("notes:");
    console.log(
      String(m.notes)
        .trim()
        .split(/\r?\n/)
        .map((l) => `  ${l}`)
        .join("\n")
    );
  }
  if (m.layout) {
    console.log("layout:");
    for (const field of m.layout) {
      const repeat = field.repeat ? `[${field.repeat}]` : "";
      console.log(`  ${field.name}: ${field.type}${repeat}`);
    }
  }
}

async function parseFile(entry, byId, file, opts) {
  const { Type } = await compileFormat(entry, byId);
  const buf = fs.readFileSync(file);
  const obj = new Type(new KaitaiStream(buf));
  const data = clean(obj, opts.depth);
  if (opts.json) console.log(JSON.stringify(data, null, 2));
  else console.log(util.inspect(data, { depth: null, colors: process.stdout.isTTY, maxArrayLength: 50, maxStringLength: 200 }));
}

// ---------------------------------------------------------------- verify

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
    const format = web.formats.find(
      (f) => f.dir === forcedSelector || f.id === forcedSelector || f.name === forcedSelector
    );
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

function printVerifyResult(result, opts) {
  const status = result.ok ? "OK  " : "FAIL";
  console.log(status + " " + result.file);
  const fmt = result.format;
  console.log("     format: " + (fmt ? fmt.id + " (" + fmt.name + ")" : "unknown") +
    " \u00b7 " + (result.detection || "?"));
  if (fmt && fmt.coverage && typeof fmt.coverage.percent === "number") {
    console.log("     coverage: " + fmt.coverage.percent + "%" +
      (fmt.coverage.gap ? " \u2014 " + fmt.coverage.gap : ""));
  }
  console.log("     size: " + result.size + " bytes \u00b7 parsed " +
    result.parsedPercent.toFixed(1) + "% (" + result.consumed + "/" + result.size + ")");
  console.log("     sha256: " + result.sha256);
  if (result.fixture) {
    console.log("     pinned fixture: " + result.fixture.path +
      " (" + result.fixture.format + ")");
  } else {
    console.log("     pinned fixture: no (third-party or unknown build)");
  }
  for (const problem of result.problems) {
    console.log("     problem: " + problem);
  }
  if (result.reference) {
    const ref = result.reference;
    console.log("     reference: " + ref.file + " \u00b7 byte changes " + ref.byteDiff.changes);
    if (ref.semanticIdentical) {
      console.log("     semantic diff: identical fields");
    } else {
      console.log("     semantic diff: " + ref.counts.changed + " changed, " +
        ref.counts.added + " added, " + ref.counts.removed + " removed");
      for (const change of ref.changes) {
        const mark = change.change === "changed" ? "~" : change.change === "added" ? "+" : "-";
        const before = change.before ? change.before.value : "\u2014";
        const after = change.after ? change.after.value : "\u2014";
        console.log("       " + mark + " " + change.path + ": " + before + " \u2192 " + after);
      }
      if (ref.changesTruncated) {
        console.log("       \u2026 " + (ref.changesTotal - ref.changes.length) + " more change(s)");
      }
    }
    if (ref.byteDiff.identical) console.log("     bytes: identical");
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const opts = {
    json: false,
    depth: 6,
    format: null,
    ref: null,
    allowChanges: false,
    maxChanges: 50,
  };
  const args = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--json") opts.json = true;
    else if (argv[i] === "--depth") opts.depth = Number(argv[++i]);
    else if (argv[i] === "--format") opts.format = argv[++i];
    else if (argv[i] === "--ref") opts.ref = argv[++i];
    else if (argv[i] === "--allow-changes") opts.allowChanges = true;
    else if (argv[i] === "--max-changes") opts.maxChanges = Number(argv[++i]);
    else if (argv[i] === "--help" || argv[i] === "-h") {
      usage();
      return;
    } else args.push(argv[i]);
  }
  if (!args.length) {
    usage();
    process.exit(1);
  }
  const cmd = args[0];
  const registry = loadRegistry();
  if (cmd === "list") {
    showList(registry);
    return;
  }
  if (cmd === "info") {
    if (!args[1]) throw new Error("info needs a format name");
    showInfo(registry, args[1]);
    return;
  }
  if (cmd === "verify") {
    const files = args.slice(1);
    if (!files.length) throw new Error("verify needs at least one file");
    if (opts.ref && files.length !== 1) throw new Error("verify --ref needs exactly one input file");
    if (!(opts.maxChanges >= 0)) throw new Error("--max-changes needs a non-negative number");
    const web = loadWebBundle();
    const fixtures = loadFixtureHashes();
    const results = files.map((file) => verifyOne(web, file, opts, fixtures));
    const allOk = results.every((r) => r.ok);
    if (opts.json) {
      console.log(JSON.stringify({ ok: allOk, files: results }, null, 2));
    } else {
      results.forEach((result) => printVerifyResult(result, opts));
      if (results.length > 1) {
        const passed = results.filter((r) => r.ok).length;
        console.log("verified " + results.length + " file(s): " + passed + " OK, " +
          (results.length - passed) + " failed");
      }
    }
    if (!allOk) process.exitCode = 1;
    return;
  }
  if (cmd === "parse" || cmd === "dump" || cmd === "validate") {
    const name = args[1];
    const file = args[2];
    if (!name || !file) throw new Error(`${cmd} needs <format> <file>`);
    const entry = findFormat(registry, name);
    if (cmd === "validate") {
      const { Type } = await compileFormat(entry, buildImportIndex(registry));
      const buf = fs.readFileSync(file);
      new Type(new KaitaiStream(buf));
      console.log(`OK ${entry.meta.id} ${file} ${buf.length} bytes`);
      return;
    }
    await parseFile(entry, buildImportIndex(registry), file, opts);
    return;
  }
  throw new Error(`unknown command: ${cmd}`);
}

main().catch((err) => {
  console.error(`error: ${err.message || err}`);
  process.exit(1);
});
