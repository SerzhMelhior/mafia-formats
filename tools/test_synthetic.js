#!/usr/bin/env node
// Synthetic checks for format paths that no shipped file exercises.
//
// The parsers come from the committed web bundle, so this also checks that
// the bundle exposes the current specs.  Run: node tools/test_synthetic.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "parsers.js"), "utf8"));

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
function model(tail) {
  const node = Buffer.concat([
    Buffer.from([6]), // frame type: dummy
    u16(0), // parent
    f32([0, 0, 0]), // position
    f32([1, 1, 1]), // scale
    f32([1, 0, 0, 0]), // rotation w, x, y, z
    Buffer.from([0]), // culling flags
    str("root"),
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

process.exit(failed ? 1 : 0);
