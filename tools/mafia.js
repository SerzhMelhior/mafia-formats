#!/usr/bin/env node
// mafia-formats CLI: list, inspect and parse Mafia file formats.
const fs = require("fs");
const os = require("os");
const path = require("path");
const util = require("util");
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

Options:
  --json                       JSON output for parse/dump
  --depth <n>                  maximum output depth (default 6)
  --help                       show this help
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

async function main() {
  const argv = process.argv.slice(2);
  const opts = { json: false, depth: 6 };
  const args = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--json") opts.json = true;
    else if (argv[i] === "--depth") opts.depth = Number(argv[++i]);
    else if (argv[i] === "--help" || argv[i] === "-h") {
      usage();
      return;
    } else args.push(argv[i]);
  }
  if (!args.length) {
    usage();
    process.exit(1);
  }
  const [cmd, name, file] = args;
  const registry = loadRegistry();
  if (cmd === "list") {
    showList(registry);
    return;
  }
  if (cmd === "info") {
    if (!name) throw new Error("info needs a format name");
    showInfo(registry, name);
    return;
  }
  if (cmd === "parse" || cmd === "dump" || cmd === "validate") {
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
