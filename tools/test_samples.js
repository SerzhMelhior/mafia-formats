#!/usr/bin/env node
// Compile the Kaitai specs and run them over the game files.
//
// Usage:
//   MAFIA_DIR="D:/.../Mafia" node tools/test_samples.js
//   node tools/test_samples.js --dir "D:/.../Mafia" --format 4ds --limit 10
//   node tools/test_samples.js --all
//
// Exit code is non-zero if any file fails to parse.
const fs = require("fs");
const os = require("os");
const path = require("path");
const YAML = require("yaml");
const compiler = require("kaitai-struct-compiler");
const KaitaiStream = require("kaitai-struct/KaitaiStream");

const ROOT = path.resolve(__dirname, "..");
const REPORT = path.join(ROOT, "index", "sample_report.json");

let USE_WEB = false;

function args() {
  const out = { limit: null, format: null, all: false, dir: null, web: false };
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === "--dir") out.dir = a[++i];
    else if (a[i] === "--format") out.format = a[++i];
    else if (a[i] === "--limit") out.limit = Number(a[++i]);
    else if (a[i] === "--all") out.all = true;
    else if (a[i] === "--web") out.web = true;
  }
  return out;
}

function globToRegex(glob) {
  let re = "^";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        re += ".*";
        i++;
      } else {
        re += "[^/]*";
      }
    } else if (c === "?") {
      re += "[^/]";
    } else if ("\\^$+()[]{}|.".includes(c)) {
      re += "\\" + c;
    } else {
      re += c;
    }
  }
  return new RegExp(re + "$", "i");
}

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      walk(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
}

function formatId(id) {
  return id.split("_").map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join("");
}

async function compileOne(id, byId, byDir, tempRoot) {
  const specPath = byDir.get(id);
  if (!specPath) throw new Error("unknown format " + id);
  if (USE_WEB) {
    const entry = global.MAFIA_FORMATS.find((f) => f.dir === id);
    if (!entry || !entry.parser) throw new Error("no web parser for " + id);
    const mod = global.MafiaParsers.get(entry.parser);
    return mod[entry.parser];
  }
  const ksy = YAML.parse(fs.readFileSync(specPath, "utf8"));
  const importer = {
    importYaml(name) {
      const file = byId.get(name);
      if (!file) return Promise.reject(new Error("unknown import " + name));
      return Promise.resolve(YAML.parse(fs.readFileSync(file, "utf8")));
    },
  };
  const files = await compiler.compile("javascript", ksy, importer, false);
  const dir = path.join(tempRoot, id);
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content);
  }
  const mainName = Object.keys(files).find((n) => n !== "Pe32.js") || "Pe32.js";
  const mod = require(path.join(dir, mainName));
  return mod[mainName.replace(/\.js$/, "")];
}

(async () => {
  const opt = args();
  const gameDir = opt.dir || process.env.MAFIA_DIR;
  if (!gameDir || !fs.existsSync(gameDir)) {
    console.error("set MAFIA_DIR or pass --dir <Mafia installation>");
    process.exit(2);
  }

  const config = YAML.parse(fs.readFileSync(path.join(ROOT, "samples.yaml"), "utf8"));
  USE_WEB = opt.web;
  let TestStream = KaitaiStream;
  if (USE_WEB) {
    global.window = global;
    global.self = global;
    require(path.join(ROOT, "web", "parsers.js"));
    require(path.join(ROOT, "web", "formats.js"));
    TestStream = global.KaitaiStream;
    console.log("using the browser bundle: web/parsers.js");
  }
  const specs = [];
  (function walkSpecs(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkSpecs(full);
      else if (entry.name.endsWith(".ksy")) specs.push(full);
    }
  })(path.join(ROOT, "formats"));
  const byId = new Map();
  const byDir = new Map();
  for (const spec of specs) {
    const ksy = YAML.parse(fs.readFileSync(spec, "utf8"));
    if (ksy.meta && ksy.meta.id) byId.set(ksy.meta.id, spec);
    byDir.set(path.basename(path.dirname(spec)), spec);
  }

  const allFiles = [];
  walk(gameDir, allFiles);
  const rel = allFiles.map((f) => ({ full: f, rel: path.relative(gameDir, f).replace(/\\/g, "/") }));

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "mafia-samples-"));
  const report = { dir: gameDir, generated: new Date().toISOString(), formats: {} };
  let totalBad = 0;

  for (const [id, cfg] of Object.entries(config.formats)) {
    if (opt.format && opt.format !== id) continue;
    const limit = opt.limit !== null && !opt.all ? opt.limit : (cfg.limit ?? config.defaults.limit ?? 0);
    const maxSize = cfg.max_size ?? config.defaults.max_size ?? 0;
    const patterns = (cfg.include || []).map(globToRegex);
    const selected = rel
      .filter((f) => patterns.some((r) => r.test(f.rel)))
      .filter((f) => !maxSize || fs.statSync(f.full).size <= maxSize)
      .slice(0, limit > 0 ? limit : undefined);

    if (!selected.length) {
      report.formats[id] = { total: 0, ok: 0, bad: 0, skipped: "no files" };
      continue;
    }

    let Type;
    try {
      Type = await compileOne(id, byId, byDir, tempRoot);
    } catch (err) {
      totalBad++;
      report.formats[id] = { total: selected.length, ok: 0, bad: selected.length, error: String(err.message || err) };
      console.log(`BAD ${id}: compile: ${err.message || err}`);
      continue;
    }

    let ok = 0;
    const errors = [];
    for (const file of selected) {
      try {
        const buf = fs.readFileSync(file.full);
        const stream = new TestStream(buf);
        const instance = new Type(stream);
        if (USE_WEB) instance._read();
        if (stream.pos !== buf.length) {
          throw new Error(
            "unparsed bytes: " + (buf.length - stream.pos) + " of " + buf.length +
            " (consumed " + stream.pos + ")"
          );
        }
        ok++;
      } catch (err) {
        errors.push({ file: file.rel, size: fs.statSync(file.full).size, error: String(err.message || err) });
      }
    }
    const bad = selected.length - ok;
    totalBad += bad;
    report.formats[id] = { total: selected.length, ok, bad, errors: errors.slice(0, 20) };
    console.log(`${bad ? "BAD" : "OK "} ${id}: ${ok}/${selected.length}`);
    for (const e of errors.slice(0, 5)) console.log(`    ${e.file}: ${e.error}`);
  }

  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
  console.log(`report: ${path.relative(ROOT, REPORT)}`);
  process.exit(totalBad ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(2);
});
