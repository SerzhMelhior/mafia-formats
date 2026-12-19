#!/usr/bin/env node
// Synthetic checks for format paths that no shipped file exercises.
//
// The parsers come from the committed web bundle, so this also checks that
// the bundle exposes the current specs.  Run: node tools/test_synthetic.js
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const cp = require("child_process");
const crypto = require("crypto");
const YAML = require("yaml");

const ROOT = path.resolve(__dirname, "..");
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "formats.js"), "utf8"));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "parsers.js"), "utf8"));
const MafiaDiff = require(path.join(ROOT, "web", "diff.js"));

const Parser = globalThis.MafiaParsers.get("Mafia4ds").Mafia4ds;

function f32(values) {
  const b = Buffer.alloc(values.length * 4);
  values.forEach((v, i) => b.writeFloatLE(v, i * 4));
  return b;
}

function u16(v) {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(v);
  return b;
}

function u32(v) {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(v);
  return b;
}

function str(s) {
  return Buffer.concat([Buffer.from([s.length]), Buffer.from(s, "ascii")]);
}

// One dummy node: the smallest model the spec accepts, with no materials.
function model(tail, name) {
  const node = Buffer.concat([
    Buffer.from([6]), // frame type: dummy
    u16(0), // parent
    f32([0, 0, 0]), // position
    f32([1, 1, 1]), // scale
    f32([1, 0, 0, 0]), // rotation w, x, y, z
    Buffer.from([0]), // culling flags
    str(name || "root"),
    Buffer.from([0]), // no user properties
    f32([0, 0, 0, 0, 0, 0]), // dummy min/max
  ]);
  const header = Buffer.concat([
    Buffer.from("4DS\0", "latin1"),
    u16(29),
    u32(0),
    u32(0),
    u16(0), // no materials
    u16(1), // one node
    node,
    Buffer.from([0]), // animation flag
  ]);
  return Buffer.concat([header, tail || Buffer.alloc(0)]);
}

function extBlock() {
  return Buffer.concat([
    Buffer.from("4EXT", "latin1"),
    Buffer.from([1]), // version
    u16(1), // one frame
    u16(1), // frame index (1-based)
    Buffer.from([1]), // one LOD
    u32(1), // one vertex row
    Buffer.from([2]), // two influences
    Buffer.from([2]),
    f32([0.3]),
    Buffer.from([3]),
    f32([0.2]),
  ]);
}

function parse(data) {
  const r = new Parser(new KaitaiStream(data));
  r._read();
  return r;
}

let failed = 0;

function check(name, fn) {
  try {
    fn();
    console.log("ok   " + name);
  } catch (err) {
    failed += 1;
    console.log("FAIL " + name + ": " + (err.message || err));
  }
}

function eq(actual, expected, what) {
  if (actual !== expected) {
    throw new Error(`${what}: expected ${expected}, got ${actual}`);
  }
}

check("4EXT block is decoded", () => {
  const data = model(extBlock());
  const r = parse(data);
  eq(r.version, 29, "version");
  eq(r.numNodes, 1, "node count");
  eq(r.tailFirst, 0x34, "first tail byte");
  eq(Buffer.from(r.tailMagicRest).toString("latin1"), "EXT", "magic rest");
  eq(r.hasExtendedSkin, true, "magic flag");
  eq(r.trailing, undefined, "trailing");
  const ext = r.extendedSkin;
  eq(ext.version, 1, "block version");
  eq(ext.numFrames, 1, "frame count");
  eq(ext.frames[0].frameIndex, 1, "frame index");
  eq(ext.frames[0].numLods, 1, "lod count");
  eq(ext.frames[0].lods[0].numVertices, 1, "vertex count");
  const row = ext.frames[0].lods[0].vertices[0];
  eq(row.numInfluences, 2, "influence count");
  eq(row.influences[0].group, 2, "group 0");
  eq(row.influences[1].group, 3, "group 1");
  if (Math.abs(row.influences[0].weight - 0.3) > 1e-6) throw new Error("weight 0");
  if (Math.abs(row.influences[1].weight - 0.2) > 1e-6) throw new Error("weight 1");
  eq(r._io.pos, data.length, "end of file");
});

check("4EXT block after the one-byte pad is decoded", () => {
  const data = model(Buffer.concat([Buffer.from([0]), extBlock()]));
  const r = parse(data);
  eq(r.tailFirst, 0, "pad");
  eq(Buffer.from(r.tailAfterPad).toString("latin1"), "4EXT", "magic after pad");
  eq(r.hasExtendedSkin, true, "magic flag");
  eq(r.trailing, undefined, "trailing");
  eq(r.extendedSkin.frames[0].lods[0].numVertices, 1, "vertex count");
  eq(r._io.pos, data.length, "end of file");
});

check("a stock model has no block and no tail", () => {
  const r = parse(model());
  eq(r.extendedSkin, undefined, "block");
  eq(r.tailFirst, undefined, "first tail byte");
  eq(r.hasExtendedSkin, false, "magic flag");
  eq(r.trailing.length, 0, "trailing");
});

check("the one-byte pad is preserved", () => {
  const r = parse(model(Buffer.from([0])));
  eq(r.extendedSkin, undefined, "block");
  eq(r.tailFirst, 0, "pad");
  eq(r.tailAfterPad.length, 0, "pad probe");
  eq(r.hasExtendedSkin, false, "magic flag");
  eq(r.trailing.length, 0, "trailing");
});

check("non-magic tail bytes are preserved", () => {
  const data = Buffer.alloc(8, 0x5a);
  const r = parse(model(data));
  eq(r.extendedSkin, undefined, "block");
  eq(r.tailFirst, 0x5a, "first tail byte");
  eq(r.hasExtendedSkin, false, "magic flag");
  eq(r.trailing.length, 7, "trailing");
  eq(r._io.pos, model(data).length, "end of file");
});

check("semantic diff finds a changed field", () => {
  const a = model(null, "root");
  const b = model(null, "toot");
  const ra = parse(a);
  const rb = parse(b);
  const diff = MafiaDiff.diffRoots(ra, rb);
  eq(diff.counts.total, 1, "change count");
  eq(diff.counts.changed, 1, "changed count");
  eq(diff.changes[0].path, "nodes[0].name", "changed path");
  eq(MafiaDiff.formatValue(diff.changes[0].a), '"root"', "old value");
  eq(MafiaDiff.formatValue(diff.changes[0].b), '"toot"', "new value");
  const bytes = MafiaDiff.byteDiff(a, b);
  eq(bytes.changes, 1, "byte changes");
  eq(bytes.identical, false, "byte identical");
  const same = MafiaDiff.diffRoots(ra, parse(a));
  eq(same.counts.total, 0, "identical field count");
  eq(MafiaDiff.byteDiff(a, a).identical, true, "identical bytes");
});

check("mafia verify checks builds and semantic references", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mafia-verify-"));
  const fileA = path.join(dir, "a.4ds");
  const fileB = path.join(dir, "b.4ds");
  const bad = path.join(dir, "bad.4ds");
  fs.writeFileSync(fileA, model(null, "root"));
  fs.writeFileSync(fileB, model(null, "toot"));
  fs.writeFileSync(bad, Buffer.from("not a 4ds file", "ascii"));
  const tool = path.join(ROOT, "tools", "mafia.js");
  function run(args) {
    return cp.spawnSync(process.execPath, [tool, ...args], { encoding: "utf8" });
  }
  try {
    const r1 = run(["verify", fileA, "--json"]);
    eq(r1.status, 0, "verify exit");
    const j1 = JSON.parse(r1.stdout);
    eq(j1.ok, true, "verify ok");
    eq(j1.files[0].format.id, "mafia.pc.4ds", "detected format");
    eq(j1.files[0].detection, "extension", "detection method");
    eq(j1.files[0].parsedPercent, 100, "parsed percent");
    eq(j1.files[0].fixture, null, "third-party not pinned");

    const r2 = run(["verify", fileB, "--ref", fileA, "--json"]);
    eq(r2.status, 1, "reference mismatch exit");
    const j2 = JSON.parse(r2.stdout);
    eq(j2.ok, false, "reference mismatch ok");
    eq(j2.files[0].reference.counts.total, 1, "reference change count");
    eq(j2.files[0].reference.changes[0].path, "nodes[0].name", "reference path");
    eq(j2.files[0].reference.semanticIdentical, false, "reference semantic");

    const r3 = run(["verify", fileB, "--ref", fileA, "--allow-changes", "--json"]);
    eq(r3.status, 0, "allowed changes exit");
    const j3 = JSON.parse(r3.stdout);
    eq(j3.ok, true, "allowed changes ok");
    eq(j3.files[0].reference.semanticIdentical, false, "allowed reference diff");

    const r4 = run(["verify", bad, "--json"]);
    eq(r4.status, 1, "bad file exit");
    const j4 = JSON.parse(r4.stdout);
    eq(j4.ok, false, "bad file ok");
    if (!j4.files[0].problems.some((p) => p.indexOf("parse error") === 0)) {
      throw new Error("bad file lacks a parse error problem");
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

check("all synthetic fixtures parse completely", () => {
  const manifest = YAML.parse(fs.readFileSync(path.join(ROOT, "fixtures", "synthetic.yaml"), "utf8"));
  const fixtures = manifest.fixtures || [];
  const formats = globalThis.MAFIA_FORMATS || [];
  const parsedFormats = formats.filter((f) => f.parser).map((f) => f.id).sort();
  const fixtureFormats = fixtures.map((f) => f.format).sort();
  eq(fixtureFormats.join(","), parsedFormats.join(","), "fixture coverage");
  for (const item of fixtures) {
    const buf = fs.readFileSync(path.join(ROOT, item.path));
    eq(buf.length, item.size, item.path + " size");
    eq(crypto.createHash("sha256").update(buf).digest("hex"), item.sha256, item.path + " sha256");
    const format = formats.find((f) => f.id === item.format);
    if (!format) throw new Error("unknown fixture format: " + item.format);
    const base = path.basename(item.path).toLowerCase();
    const named = (format.patterns || []).some((p) => new RegExp(p, "i").test(base));
    if ((format.patterns || []).length && !named) {
      throw new Error(item.path + ": file name does not match format patterns");
    }
    const mod = globalThis.MafiaParsers.get(format.parser);
    const Type = mod[format.parser];
    const stream = new KaitaiStream(buf);
    const root = new Type(stream);
    root._read();
    eq(stream.pos, buf.length, item.path + " consumed");
  }

  const tool = path.join(ROOT, "tools", "mafia.js");
  const paths = fixtures.map((f) => path.join(ROOT, f.path));
  const result = cp.spawnSync(process.execPath, [tool, "verify", ...paths, "--json"], {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
  eq(result.status, 0, "verify all fixtures exit");
  const report = JSON.parse(result.stdout);
  eq(report.ok, true, "verify all fixtures ok");
  eq(report.files.length, fixtures.length, "verify file count");
  for (let i = 0; i < fixtures.length; i++) {
    const file = report.files[i];
    eq(file.ok, true, fixtures[i].path + " verify ok");
    eq(file.format.id, fixtures[i].format, fixtures[i].path + " format");
    eq(file.detection, "extension", fixtures[i].path + " detection");
    eq(file.parsedPercent, 100, fixtures[i].path + " parsed percent");
    if (!file.format.coverage) throw new Error(fixtures[i].path + ": missing coverage");
  }
});

process.exit(failed ? 1 : 0);
