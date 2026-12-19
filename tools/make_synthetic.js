#!/usr/bin/env node
// Generate tiny synthetic fixtures for every parsed format.
//
// These files are built from bytes in this script, not copied from the game,
// so contributors can run the full check suite without a Mafia installation.
//
//   node tools/make_synthetic.js          write fixtures/synthetic.yaml + files
//   node tools/make_synthetic.js --check  fail when committed fixtures are stale
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const YAML = require("yaml");

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "fixtures", "synthetic");
const MANIFEST = path.join(ROOT, "fixtures", "synthetic.yaml");
const CHECK = process.argv.includes("--check");

function u8(v) {
  return Buffer.from([v & 0xff]);
}

function u16(v) {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(v & 0xffff);
  return b;
}

function u32(v) {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(v >>> 0);
  return b;
}

function s32(v) {
  const b = Buffer.alloc(4);
  b.writeInt32LE(v | 0);
  return b;
}

function f32(v) {
  const b = Buffer.alloc(4);
  b.writeFloatLE(v || 0);
  return b;
}

function f32s(values) {
  return Buffer.concat(values.map(f32));
}

function zeros(n) {
  return Buffer.alloc(n);
}

function fixedStr(text, size) {
  const b = Buffer.alloc(size);
  Buffer.from(String(text), "latin1").copy(b, 0, 0, size);
  return b;
}

function concat(...parts) {
  return Buffer.concat(parts.map((p) => (Buffer.isBuffer(p) ? p : Buffer.from(p))));
}

function minimalPe() {
  const dos = Buffer.alloc(64);
  dos.writeUInt16LE(0x5a4d, 0); // MZ
  dos.writeUInt32LE(64, 60); // e_lfanew
  const coff = concat(
    u16(0x014c), // i386
    u16(0), // no sections
    u32(0), // timestamp
    u32(0), // symbol table
    u32(0), // symbols
    u16(0x60), // optional header size
    u16(0x0102) // executable, 32-bit
  );
  const optional = Buffer.alloc(96);
  optional.writeUInt16LE(0x010b, 0); // PE32
  // number_of_rva_and_sizes at offset 92 is 0: no data directories.
  return concat(dos, u32(0x00004550), coff, optional);
}

function model4ds() {
  const node = concat(
    u8(6), // FRAME_DUMMY
    u16(0), // parent
    f32s([0, 0, 0]), // position
    f32s([1, 1, 1]), // scale
    f32s([1, 0, 0, 0]), // rotation w, x, y, z
    u8(0), // culling flags
    u8(4),
    Buffer.from("root", "ascii"),
    u8(0), // user props
    f32s([0, 0, 0, 0, 0, 0]) // dummy bounds
  );
  return concat(
    Buffer.from("4DS\0", "latin1"),
    u16(29),
    u32(0),
    u32(0),
    u16(0), // materials
    u16(1), // nodes
    node,
    u8(0) // animation flag
  );
}

function anim5ds() {
  const flags = u32(0);
  return concat(
    Buffer.from("5DS\0", "latin1"),
    u16(20),
    u32(0),
    u32(0),
    u32(16), // data_size (informational)
    u16(1), // one animation
    u16(0), // end_time
    u32(16), // link name_offset: 18 + 16 = 34
    u32(0), // link data_offset
    flags,
    Buffer.from("idle\0", "ascii")
  );
}

function klzLevel() {
  const out = [];
  out.push(f32(0), f32(0), f32(0), f32(0), f32(1), f32(1)); // bounds + cell size
  out.push(s32(0), s32(0)); // width, height
  out.push(f32(0)); // dyn cell size
  for (let i = 0; i < 17; i++) out.push(u32(0)); // pointers + zero counts
  out.push(f32(0)); // grid_x[1]
  out.push(f32(0)); // grid_z[1]
  out.push(u32(0)); // reserved after grid
  out.push(u32(0)); // reserved after vertices
  return concat(...out);
}

const FIXTURES = {
  "4ds": {
    name: "sample.4ds",
    note: "one dummy frame node",
    build: model4ds,
  },
  "5ds": {
    name: "sample.5ds",
    note: "v20 animation set with one empty animation",
    build: anim5ds,
  },
  "6ds": {
    name: "sample.6ds",
    note: "empty shadow mesh",
    build: () => concat(Buffer.from("6DS\0", "latin1"), u16(2), u32(0), u32(0), u16(0), u16(0), u16(0)),
  },
  cache_bin: {
    name: "cache.bin",
    note: "root cache chunk, version 1, no blocks",
    build: () => concat(u16(500), u32(10), u32(1)),
  },
  car_table: {
    name: "car_table.dat",
    note: "one record and the end marker",
    build: () => {
      const record = concat(u16(3), u16(100), u32(4), u16(1), u16(0));
      const after = concat(
        u32(0x14448408),
        u32(1),
        u16(10),
        u16(0xcccc),
        u32(2),
        u32(0),
        u32(0),
        u32(10),
        u16(0),
        u16(1),
        u16(0),
        record,
        u16(3)
      );
      return concat(u32(after.length), after);
    },
  },
  carcyclopedia: {
    name: "carcyclopedia.def",
    note: "one 0xCC record (with segment_id)",
    build: () => {
      const b = Buffer.alloc(204);
      fixedStr("dummy", 32).copy(b, 0);
      return b;
    },
  },
  carindex: {
    name: "carindex.def",
    note: "one 0xA8 record (with segment_id)",
    build: () => {
      const b = Buffer.alloc(168);
      fixedStr("dummy", 32).copy(b, 0);
      return b;
    },
  },
  championship: {
    name: "championship.def",
    note: "one 0xB8 championship record",
    build: () => {
      const b = Buffer.alloc(0xb8);
      b.writeUInt32LE(1, 0);
      return b;
    },
  },
  check_bin: {
    name: "check.bin",
    note: "one walking-path node, no connections",
    build: () =>
      concat(
        u32(0x01abcedf),
        u32(1),
        f32s([0, 0, 0]),
        u16(0),
        u16(1),
        u16(0),
        u16(0),
        u32(0),
        u32(0),
        u8(0),
        u8(0)
      ),
  },
  chg: {
    name: "sample.chg",
    note: "one empty CT_DIFF_PROGRAMS block",
    build: () => concat(u16(0x04d2), u32(12), u16(500), u32(6)),
  },
  circuits: {
    name: "circuits.def",
    note: "one 0x88 circuit record",
    build: () => {
      const b = Buffer.alloc(0x88);
      fixedStr("test_circuit", 32).copy(b, 0);
      fixedStr("test_mission", 32).copy(b, 32);
      b.writeInt32LE(7, 64);
      return b;
    },
  },
  clusters: {
    name: "clusters.seg",
    note: "V1.1 with one empty segment",
    build: () =>
      concat(
        fixedStr("AISEG-V1.1-JIPO", 16),
        u32(1),
        u32(0),
        f32(1),
        f32s([0, 0, 0]),
        u32(0)
      ),
  },
  credits: {
    name: "credits.def",
    note: "one 0x8C credit line",
    build: () => concat(u32(0x41), f32(0), u32(0), fixedStr("dummy", 64), zeros(64)),
  },
  dat: {
    name: "sample.dat",
    note: "one dialogue animation frame",
    build: () => concat(u32(1), u32(1), zeros(8)),
  },
  dta: {
    name: "sample.dta",
    note: "ISD0 header envelope, empty body",
    build: () => concat(Buffer.from("ISD0", "ascii"), zeros(16)),
  },
  effects_bin: {
    name: "effects.bin",
    note: "one empty CT_EFFECTS_FILE chunk",
    build: () => concat(u16(0x64), u32(6)),
  },
  effects_tbl: {
    name: "effects.tbl",
    note: "one empty CT_EFFECT chunk",
    build: () => concat(u16(0x64), u32(6)),
  },
  gmf: {
    name: "font00.gmf",
    note: "fixed 0x101C font metrics with 256 empty glyphs",
    build: () => {
      const b = Buffer.alloc(0x101c);
      Buffer.from("GFnt", "ascii").copy(b, 0);
      return b;
    },
  },
  ijoy_dll: { name: "IJoy.dll", note: "minimal PE32 image", build: minimalPe },
  klz: {
    name: "tree.klz",
    note: "header plus one empty 0x0 by 0x0 collision level",
    build: () => concat(Buffer.from("GifC", "ascii"), u32(5), u32(24), u32(0), u32(0), u32(0), klzLevel()),
  },
  lang_def: {
    name: "lang_00.def",
    note: "one 568-byte language record",
    build: () => {
      const b = Buffer.alloc(568);
      Buffer.from("Lang", "ascii").copy(b, 0);
      b.writeUInt32LE(0x7572, 4); // "ru"
      fixedStr("Russian", 32).copy(b, 8);
      fixedStr("_cyr", 8).copy(b, 40);
      b.writeUInt32LE(256, 48);
      return b;
    },
  },
  load_def: {
    name: "load.def",
    note: "one 0x44 loading-screen record",
    build: () => concat(fixedStr("mission", 32), fixedStr("picture", 32), u32(0)),
  },
  ls3df_dll: { name: "LS3DF.dll", note: "minimal PE32 image", build: minimalPe },
  materials_def: {
    name: "materials.def",
    note: "one 0x170 surface material record",
    build: () => {
      const b = Buffer.alloc(0x170);
      fixedStr("dummy", 32).copy(b, 0);
      return b;
    },
  },
  menu_def: {
    name: "menu.def",
    note: "header and one 36-byte control",
    build: () =>
      concat(
        u32(4),
        Buffer.from("srev", "ascii"),
        zeros(28),
        u32(1),
        Buffer.from("xxxx", "ascii"),
        f32s([0, 0, 0, 0]),
        u32(0),
        u32(0),
        u32(0)
      ),
  },
  mnu: {
    name: "sample.mnu",
    note: "Menu v1 with one 32-byte item",
    build: () =>
      concat(
        Buffer.from("Menu", "ascii"),
        u32(1),
        u32(1),
        u32(0),
        u32(1),
        u32(0),
        f32s([0, 0, 0, 0]),
        u32(0),
        u32(0)
      ),
  },
  parnik_def: {
    name: "parnik.def",
    note: "four routes of seven empty nodes",
    build: () => concat(u32(4), u32(7), zeros(4 * 7 * 24)),
  },
  particles_def: {
    name: "particles.def",
    note: "one 0xA4 particle definition",
    build: () => {
      const b = Buffer.alloc(0xa4);
      fixedStr("dummy", 32).copy(b, 0);
      return b;
    },
  },
  patch_bin: {
    name: "a1.bin",
    note: "one change record with four empty encrypted strings",
    build: () => concat(u16(0x64), u32(22), u32(0), u32(0), u32(0), u32(0)),
  },
  pe32: { name: "sample.exe", note: "minimal PE32 image", build: minimalPe },
  playerindex_def: {
    name: "playerindex.def",
    note: "one 0x24 player model record",
    build: () => concat(fixedStr("civil02.i3d", 32), u32(1)),
  },
  playerpedia_def: {
    name: "playerpedia.def",
    note: "one 0xA68 editor record",
    build: () => {
      const b = Buffer.alloc(0xa68);
      fixedStr("Alice1.I3D", 32).copy(b, 4);
      fixedStr("Alice1.I3D", 32).copy(b, 40);
      fixedStr("bleble", 32).copy(b, 72);
      fixedStr("Alice1.I3D", 32).copy(b, 616);
      return b;
    },
  },
  predmety_def: {
    name: "predmety.def",
    note: "one 0xBC item record",
    build: () => {
      const b = Buffer.alloc(0xbc);
      fixedStr("Prazdne ruce", 32).copy(b, 0);
      fixedStr("test.i3d", 40).copy(b, 36);
      return b;
    },
  },
  rep: {
    name: "sample.rep",
    note: "empty recording header with an 8-byte animation name table",
    build: () => {
      const parts = [
        u32(0x1631),
        s32(8), // anim_names_size
        u32(0), // records_data_size
        u32(0), // num_actors
        s32(0), // unknown_10
        u32(0), // camera keys
        u32(0), // camera targets
        u32(0), // lists_size
        u32(0), // tracks_size
      ];
      for (let i = 0; i < 15; i++) parts.push(s32(0));
      parts.push(s32(0), s32(0)); // anim_names count, last_id
      return concat(...parts);
    },
  },
  road_bin: {
    name: "road.bin",
    note: "version 2 with no crossings or nodes",
    build: () => concat(u32(2), u32(0), u32(0)),
  },
  rw_data_dll: { name: "rw_data.dll", note: "minimal PE32 image", build: minimalPe },
  scene2: {
    name: "scene2.bin",
    note: "empty 0x4C53 root container",
    build: () => concat(u16(0x4c53), u32(6)),
  },
  setup_exe: { name: "Setup.exe", note: "minimal PE32 image", build: minimalPe },
  sounds_dat: {
    name: "sounds.dat",
    note: "version 2 with no groups or sounds",
    build: () => concat(u32(2), u32(1), u32(1), u32(0), u32(0)),
  },
  textdb_xx_def: {
    name: "textdb_00.def",
    note: "one string entry pointing into the heap",
    build: () => concat(u32(1), u32(0), u32(1), u32(16), Buffer.from("hi\0", "ascii")),
  },
  tyres_bin: {
    name: "tyres.bin",
    note: "version 1 with one tyre and one surface",
    build: () =>
      concat(
        u32(1),
        u32(1),
        u32(0),
        fixedStr("Normal", 32),
        u32(1),
        u32(1),
        u32(1),
        u32(72),
        zeros(72)
      ),
  },
  vehicles_bin: {
    name: "vehicles.bin",
    note: "version 1 with one car and one empty level",
    build: () => concat(u32(1), u32(1), u32(44), fixedStr("test", 32), u32(1), u32(4), zeros(4)),
  },
  version_txt: {
    name: "version.txt",
    note: "language code ru",
    build: () => Buffer.from("ru", "ascii"),
  },
  voices_def: {
    name: "voices.def",
    note: "one 0xA4 voice record",
    build: () => concat(u32(1), zeros(40 * 4)),
  },
  zidle_tbl: {
    name: "zidle01.tbl",
    note: "header, no records, empty data block",
    build: () =>
      concat(
        u32(0x14448408),
        u32(1),
        u16(17),
        u16(0xcccc),
        u32(1),
        u32(0),
        u32(0),
        u32(0),
        u16(0),
        u16(0),
        u16(0),
        u16(3)
      ),
  },
};

function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function expectedFormats() {
  const out = [];
  for (const entry of fs.readdirSync(path.join(ROOT, "formats"), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(ROOT, "formats", entry.name);
    if (!fs.existsSync(path.join(dir, "format.ksy"))) continue;
    const meta = YAML.parse(fs.readFileSync(path.join(dir, "format.yaml"), "utf8"));
    out.push({ dir: entry.name, id: meta.id, name: meta.name });
  }
  return out.sort((a, b) => a.dir.localeCompare(b.dir));
}

function generate() {
  const entries = [];
  const errors = [];
  const expected = expectedFormats();
  for (const fmt of expected) {
    const spec = FIXTURES[fmt.dir];
    if (!spec) {
      errors.push("missing synthetic generator for format " + fmt.dir);
      continue;
    }
    const buf = spec.build();
    entries.push({
      format: fmt.id,
      dir: fmt.dir,
      path: "fixtures/synthetic/" + fmt.dir + "/" + spec.name,
      size: buf.length,
      sha256: sha256(buf),
      note: spec.note || "",
      buf,
    });
  }
  for (const dir of Object.keys(FIXTURES)) {
    if (!expected.some((f) => f.dir === dir)) {
      errors.push("synthetic generator for unknown format " + dir);
    }
  }
  if (errors.length) {
    for (const e of errors) console.error("error: " + e);
    process.exit(1);
  }
  return entries;
}

function manifestText(entries) {
  const lines = [
    "# Synthetic fixtures generated by tools/make_synthetic.js.  Do not edit.",
    "# Every byte is produced by the script; no game data is stored here.",
    "",
    "fixtures:",
  ];
  for (const e of entries) {
    lines.push("  - format: " + e.format);
    lines.push("    dir: " + e.dir);
    lines.push("    path: \"" + e.path + "\"");
    lines.push("    size: " + e.size);
    lines.push("    sha256: \"" + e.sha256 + "\"");
    if (e.note) lines.push("    note: " + JSON.stringify(e.note));
  }
  lines.push("");
  return lines.join("\n");
}

function main() {
  const entries = generate();
  if (CHECK) {
    let bad = 0;
    for (const e of entries) {
      const file = path.join(ROOT, e.path);
      if (!fs.existsSync(file)) {
        console.error("missing synthetic fixture: " + e.path);
        bad++;
        continue;
      }
      const current = fs.readFileSync(file);
      if (current.length !== e.size || sha256(current) !== e.sha256) {
        console.error("stale synthetic fixture: " + e.path);
        bad++;
      }
    }
    const manifestNow = fs.existsSync(MANIFEST) ? fs.readFileSync(MANIFEST, "utf8") : "";
    const expectedManifest = manifestText(entries);
    if (manifestNow.replace(/\r\n/g, "\n") !== expectedManifest.replace(/\r\n/g, "\n")) {
      console.error("stale fixtures/synthetic.yaml; run npm run build-synthetic");
      bad++;
    }
    if (bad) process.exit(1);
    console.log("ok: " + entries.length + " synthetic fixtures up to date");
    return;
  }

  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  for (const e of entries) {
    const file = path.join(ROOT, e.path);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, e.buf);
  }
  fs.writeFileSync(MANIFEST, manifestText(entries));
  console.log("wrote " + entries.length + " synthetic fixtures and fixtures/synthetic.yaml");
}

main();
