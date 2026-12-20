# Changelog

All notable changes to this knowledge base are documented here.

## v0.3.0 — 2026-12-20

### npm package, MCP Registry and expanded MCP tools

- New MCP tools in `tools/mcp.js`:
  - `diff_files` — semantic field diff of two builds (`a`, `b`, optional
    `format` and `limit`) with byte offsets, raw byte diff, counts and
    warnings; differences are returned as data.
  - `get_code_cards` — search `Game.exe` class/function/vtable cards by name,
    field, address, symbol, note or evidence; filter by `kind` or by a
    format's `marvis-re` sources (same link as the inspector Code tab).
  - `scan_folder` — recursive folder audit by file-name pattern: per-file
    status/format/parsed %/coverage and per-format summary, with `status`,
    `filter`, `max_files` (default 5000) and `limit` (default 200); skips
    files over 128 MiB and symlinks.
- Shared core `tools/mafia_core.js` now also provides `diffFiles`,
  `scanFolder` and `searchCodeCards`; `verifyOne` reuses the shared diff
  builder.
- Published as npm package `mafia-formats-mcp` (MIT, bin `mafia-formats-mcp`,
  `mafia-formats`, `mafia`; allowlisted runtime files; `prepack` bundle check
  and `prepublishOnly` full check). Added `tools/test_package.js`
  (`npm run test-package`): packs the tarball, verifies its contents, installs
  production dependencies in a temp directory and runs the packaged CLI and
  all 8 MCP tools from outside the repo.
- Added `server.json` and `"mcpName": "io.github.SerzhMelhior/mafia-formats"`
  for the official MCP Registry; README/MCP docs use `npx -y
  mafia-formats-mcp` configuration examples.
- `tools/test_mcp.js` extended for the three new tools (28 checks total).
- README links and screenshots use absolute GitHub URLs so the same README
  renders correctly on npm; community/announcement drafts updated for the MCP
  release.

### AI-agent MVP

- Added AI-agent support (MVP):
  - `tools/mafia_core.js` — shared CLI/MCP core (web bundle loading, format
    detection, `verifyOne`, field flattening, fixture hashes); `tools/mafia.js`
    now reuses it.
  - `tools/mcp.js` (`npm run mcp`) — read-only stdio MCP server with
    `list_formats`, `get_format`, `search_fields`, `parse_file` and
    `verify_file` (including `ref` semantic diff and `allow_changes`).
  - `tools/test_mcp.js` (`npm run test-mcp`) — stdio smoke test for handshake,
    all tools, error paths, limits and semantic diff; included in `npm run check`.
  - `skills/mafia-formats/SKILL.md` with workflow references for inspecting /
    verifying files and extending formats.
  - `docs/ai-agents.md` (MkDocs nav, README section) with client configs for
    Claude Code/Desktop, OpenCode, Codex and Cursor, limits and safety notes.
- Added `tools/check_links.js` (`npm run check-links`) and wired it into
  `npm run check`: relative Markdown links, images, reference definitions and
  raw HTML `href`/`src` targets are checked across all 68 Markdown files.
  Fixed the inspector button link in `docs/web-inspector.md`.
- CI now builds docs with `mkdocs build --strict`.
- Added `tools/verify_samples.js` and `docs/verification.md`: `mafia verify`
  passes on **59 real samples across all 45 parsed formats** (59 OK, 0
  failed, 11,641,501 bytes, all consumed to EOF); `ls3d` is documented as a
  shared type library with no standalone file.  Each row includes SHA-256,
  format coverage and pinned-fixture status.
- `tools/test_samples.js` now requires every parsed file to consume 100% of
  its bytes (`stream.pos == size`), not just to avoid an exception.  The
  full 4612-file suite passes under this strict check.
- `effects_bin`: decode sibling top-level chunks after an empty `0x64` header
  and keep the trailing bytes of `MISE17-VEZENI` raw; all 114 shipped files
  now parse exactly to EOF.
- Added `tools/test_web_smoke.js` (`npm run test-web-smoke`) using
  `playwright-core` with a local Chrome/Chromium/Edge: covers file load,
  field selection, Code tab links, deep links, semantic diff copy/download,
  folder scan over all 45 synthetic fixtures and console error checks.  CI
  runs it after `npm run check`.  README, web docs and changelog updated.
- README: added the Folder scan screenshot (`docs/assets/inspector-scan.png`).
- Folder scan: the per-format summary table now scrolls with a sticky header,
  keeping the file list visible with many formats.

## v0.2.0 — 2026-12-19

### Deep links, diff export, folder scan

- Browser inspector: URL hash deep links (`format`, `field`, `tab`, `mode`)
  and a **Copy link** button in the field details panel; opening a link and
  dropping a matching file reveals/selects the field and opens the Code tab.
- Semantic diff export: copy/download Markdown report and JSON (up to 20k
  changes in JSON, 2k rows in Markdown) with format, sizes, byte/field counts,
  offsets and warnings.
- New **Folder scan** mode tab: choose or drop a game folder, local matching
  and parsing, per-format summary table, per-file status/format/parsed %/
  coverage, filters, lazy rows, Stop/Clear, JSON report download and
  click-to-inspect.
- README, web docs and changelog updated.

### README showcase, Node-only check, synthetic fixtures

- README: added live buttons/badges, screenshots of the Code tab and Semantic
  diff, a "What can I do here?" section and `npm run check` quick start.
- Added `docs/assets/social-preview.png` (1280x640) and inspector screenshots.
- Added `tools/validate.js` (Node-only schema/card/coverage validation),
  `tools/check.js` (`npm run check`) and `tools/make_synthetic.js`
  (`npm run build-synthetic`); CI now runs the single Node-only check.
- Added synthetic fixtures for **all 45 parsed formats** under
  `fixtures/synthetic/` with `fixtures/synthetic.yaml`; `test_synthetic.js`
  verifies hashes, full parsing, name detection and coverage through
  `mafia verify`.  No game installation is required for `npm run check`.
- Fixed complete-parse coverage for formats with lazy instances:
  `pe32` now parses the PE header and overlay as root fields,
  `klz` parses the level body and trailing bytes, and `textdb` includes the
  string heap.  `mafia verify` on real `IJoy.dll`/`LS3DF.dll`/`rw_data.dll`/
  `Setup.exe`, `tree.klz` and `textdb_*.def` now reports 100% parsed, and
  exact filename patterns take priority over wildcard patterns.

### Field Code tab, semantic diff, mafia verify

- Browser inspector: selecting a field now opens **Field** and **Code** tabs.
  Code shows the field's Kaitai definition, matching `Game.exe` cards from
  `binary/game_exe` (matched by format source/symbol, docs or field name) and
  linked `marvis-re` reader sources at the synced commit.  Cards are embedded
  into `web/formats.js` by `tools/build_web.js`.
- Browser inspector: added a **Semantic diff** tab for two files of the same
  format.  It reports changed/added/removed fields, offsets, raw byte changes,
  byte size delta, parse warnings, a path/value filter and lazy rendering of
  long change lists.
- Added `web/diff.js`: shared field flattening/diff and byte diff used by the
  inspector and the CLI.
- CLI: `mafia verify <file>...` checks third-party builds: format detection
  (or `--format`), complete Kaitai parse, SHA-256 against `fixtures/hashes.yaml`
  and documented format coverage.  `--ref <file>` runs the semantic diff
  against a reference build; `--allow-changes`, `--max-changes` and `--json`
  are supported.
- Extended `tools/test_synthetic.js` with semantic-diff and `mafia verify`
  checks (valid build, reference change, allowed changes, rejected bad file).

### marvis-re sync (319d5ef)

- Updated `marvis-re` from `c894500` to `319d5ef` (171 commits, mostly
  Game.exe/LS3DF reimplementation reaching 100% for loaders and many
  functions, plus names from H&D Deluxe/Insanity3D/3.76 for render states,
  callbacks and shadow helpers).  No file-format layout changed: the 4ds,
  5ds, 6ds, scene2, cache, CHG, DTA and table loaders still read the same
  bytes.
- Updated the sync anchors in `README.md`, `binary/game_exe/marvis-re.yaml`,
  `chg.bt`, `dta.bt`, `formats/dta/format.ksy`, `game_exe.bt`, `rep.bt` and
  `scene2.bt`.
- `ls3d.bt`: split the volume enum into the frame `VolumeType`
  (`I3D_VOLUMETYPE`: 0, 1, 4, 5, 6) and the collision-tree
  `CollisionVolumeType` (`VOLTYPE_*`: 0x00, 0x80..0x84).  Updated
  `formats/ls3d` sources and inventory.
- Browser inspector: `formats.js` now embeds each format's coverage
  percentage and gap from `docs/coverage.md`; it is shown in the format
  select, format card and summary badge.

### 4ds: 4DSExtender tail block

- `formats/4ds` now decodes the optional `4EXT` block that
  [4DSExtender](https://github.com/huckleberrypie/4DSExtender) appends after
  the animation flag: version 1, per-frame/LOD vertex rows of the painted
  influences the retail two-weight skin block cannot hold.  The block is
  ignored by the retail engine and read by `four_weights.asi`; no shipped
  model carries one.
- Documented the `RF1_EXTENDED_SKIN` marker (byte 0, bit 0 of the visual
  flags, not read by the engine) and the weight semantics (painted weights,
  not remainders; the retail parent blend must not be added).
- `4ds.bt` parses the block; stock files keep the old one-byte tail handling.
  A contributed `Tommy.4ds` (one frame, one LOD, 7011 vertices, 276 extended
  rows) parses exactly to EOF.  HD2/Chameleon remain out of scope.
- The browser inspector summarises a `4EXT` block (frames, LODs, extended
  vertex rows, strongest influence count) and shows its magic as text.
- Added `tools/test_synthetic.js` (`npm run test-synthetic`): a generated
  minimal 4ds with and without the block, the one-byte tail and a non-magic
  tail, since no shipped sample carries `4EXT`.
- Credited huckleberrypie and MafiaBlenderToolkit in `README.md`.

### Browser inspector

- Field lookup now maps Kaitai's camelCase JavaScript properties back to the
  snake_case spec ids, so type names, enums and `doc` text appear for every
  field; `switch-on` keys are resolved the same way.
- Added `web/`: a static page that identifies and parses a dropped file with
  the Kaitai specs compiled to JavaScript.  Shows every field with its offset,
  size, type, enum name and documentation, a linked hex view, a field search
  and JSON export; nothing is uploaded.
- Added `tools/build_web.js` (`npm run build-web`) and a CI check that the
  generated `web/parsers.js` and `web/formats.js` match the specs.
- `tools/test_samples.js` accepts `--web` so the sample suite can run through
  the exact bundle the page uses.
- The GitHub Pages workflow publishes the docs and the inspector at
  <https://serzhmelhior.github.io/mafia-formats/inspector/>.

### marvis-re sync (c894500)

- Updated `marvis-re` from `a43eac0` to `c894500` (379 commits, mostly
  LS3DF/Game.exe reconstruction, accessor/visibility refactors and progress
  annotations).  No documented file-format structure changed: no `// 0x`
  field offsets changed in the `game/` or `ls3df/` headers, and the
  loaders of the format pages are unchanged.
- Updated the sync anchors in `README.md`, `binary/game_exe/marvis-re.yaml`,
  `formats/dta/format.ksy`, `chg.bt`, `dta.bt`, `game_exe.bt`, `rep.bt`
  and `scene2.bt`.

### Format closure

- `patch_bin`: new format.  `PATCH\a1.bin` .. `a4.bin` are
  `CT_PROG_CHANGES` chunks with four length-prefixed strings per change
  (mission, empty program, frame, source), each byte XORed with
  `0x85 + index % 13`.  The four files hold 7 + 3 + 4 + 4 = 18 changes;
  `tools/patch.js` lists and extracts them.
- `predmety_def`: new format.  `tables\predmety.def` is a headerless array
  of 0xBC-byte `S_item_def`: name, flags, model, animation/sound/kind ids,
  ammo and range values and six 8-byte fire steps.  35 records.
- `voices_def`: new format.  `tables\voices.def` is a headerless array of
  0xA4-byte `S_voice_def` (priority + 40 wave numbers); 214 records.
- `sounds_dat`: new format.  `tables\sounds.dat` (version 2) holds 26 groups
  and 311 variable-length sounds with files, chances and 0x24-byte parameter
  sets.
- `tyres_bin`: new format.  `tables\tyres.bin` (version 1) holds 4 tyres of
  44 surfaces, each two 0x24-byte grip curves and four extra bytes.
- `vehicles_bin`: new format.  `tables\vehicles.bin` (version 1) holds 89
  cars with 1-2 levels; each level is a raw 0x1121-byte STCars structure.
- `playerpedia_def`: new format.  `tables\playerpedia.def` is an editor
  table of 56 records of 0xA68, four strings and zero fill; no game binary
  references it.
- `zidle_tbl`: new format.  `tables\zidle01.tbl` is the editor-table variant
  without `sizeMinus4`, with 4 records, an end marker and a 17-byte data
  block; no game binary references it.
- `version_txt`: new format.  `tables\version.txt` is the two-letter data
  language ("ru").
- `car_table`: the container is also documented for `tables\vehicles.dat`
  (version 10, 83 cars, 319 records, identical to car_table.dat) and
  `tables\tyres.dat` (version 11, 2 cars, 18 records).  The sample run now
  covers 105 files.
- `load_def`: new format.  `tables\load.def` / `load.ver` is a headerless
  array of 0x44-byte `S_load_def` (mission, loading screen, text id).  The
  game reads at most 8000 bytes and finds the current mission.  load.def
  (aa.dta) has 99 records, load.ver (a8.dta) 100; they differ in two values
  and one extra `mise06-autodrom_mirror` entry.  The loose root file is a
  112-record localisation.  3/3 files parse.
- `materials_def`: new format.  `tables\materials.def` is a headerless
  array of 0x170-byte `S_material_def`: Czech name, sounds, strike sounds,
  hole/particle ids, a zero 0xC4 block, friction/bounce/bump values, wheel
  and body particles, the grenade sound and 15 unread ids.  47 records.
- `particles_def`: new format.  `tables\particles.def` is a headerless
  array of 0xA4-byte `S_particle_def` with the I3D_emitor parameters of 23
  car particle effects; the 0x76 padding is zero, unknown_78/88 are 0/1.
- `playerindex_def`: new format.  `tables\playerindex.def` is a headerless
  array of 0x24-byte `S_player_index` (model + civil bit mask); 66 records,
  flags 0x1..0x20000.
- `parnik_def`: new format.  `tables\parnik.def` is two counts (4, 7) and
  4 x 7 fixed 0x18-byte route nodes (position + direction); the counts are
  read but the array is fixed.
- `menu_def`: documentation expanded.  `tables\menu.def` is the editor's
  36-byte header + 808 36-byte control table, not the runtime `.mnu`.
- `lang_def`: new format.  `tables\lang_<xx>.def` is one 568-byte
  `S_language`: `"Lang"`, language (two letters), name, font suffix,
  `num_chars` (0x100), a zero dword and `chars[256]` mapping each text byte
  to a GMF glyph slot.  0 means no glyph; above 0xFF is an accent composite
  (high byte accent & 0x7f, bit 15 lowers it, low byte base glyph).  English
  and German share an identical Windows-1252 table, Czech has 34 different
  Windows-1250 bytes and Russian is Windows-1251 without composites.  The
  Czech table also drives the credits.  All 4 files and the loose Russian
  copy parse (5/5).
- `circuits`: new format.  `tables\circuits.def` is a headerless array of
  0x88-byte `S_circuit_def`: title, mission folder, racer count, a zero
  dword and fast/slow reference times for eight car classes.  11 records,
  1496 bytes.
- `championship`: new format.  `tables\championship.def` is a headerless
  array of 0xB8-byte `S_champ_def`: name text id, opponent count,
  difficulty, class mask, bonus car, circuit count and four ten-element
  arrays (circuits, laps, opponent cars, opponent names).  7 records,
  1288 bytes.
- `credits`: new format.  `tables\credits.def` is a headerless array of
  0x8C-byte `G_CreditsStruct`: type letter, y (0 in the file), text id,
  and two 64-byte text columns.  The original Unpacked file has 234
  records in Windows-1250 (Czech names); the loose Russian table has 36
  ASCII records.
- `effects_tbl`: new format.  `tables\effects.tbl` is a recursive chunk
  tree: `CT_EFFECT` 0x64, part 0x65, subpart 0x66, name/model/frame
  0x67..0x69, params 0x6A (three layouts) and 0x6B..0x6E.  The shipped
  table holds 93 effects, 169 parts and 261 subparts, tiled exactly.
  `EFFECTS.TXT` is a text index of effects 0..91 (the table's last,
  `fire menu`, is missing) and is not read by the game.
- `gmf`: new format.  `tables\font<n><suffix>.gmf` is one fixed 4124-byte
  `G_Font`: `"GFnt"`, five floats (height, width, tex_height, spacing, top)
  and 256 16-byte glyphs (u, v, u1, width) addressing the 256x256
  `font<n><suffix>.tga` atlas.  Language files choose the suffix (`_lat` for
  en/cz/de, `_cyr` for ru); the base files are the older ASCII/CP1252 layout
  and no shipped language selects them.  All 12 shipped files (99/100/114/183
  used glyphs, `font0_lat` == `font3_lat`) and the loose Russian variants
  parse.  Verified: 24/24 files in the sample tree.
- `carindex`: new format.  `tables\carindex.def` is a headerless array of
  `S_car_index`; the Kaitai spec and `carindex.bt` decode both shipped
  layouts, 0xA4 bytes in `aa.dta` (no `segment_id`) and 0xA8 bytes in
  `a8.dta` (with `segment_id`).  Because `InitSystem` opens `a8.dta` first,
  the retail game reads the 0xA8 file; the Unpacked `.def` is the older 0xA4
  copy and `.ver` is the 0xA8 one.  Both files hold 83 records (dummy, 81
  cars, terminator); the only data value that differs is `lowgas`'s
  manufacturer (`0x1000` -> `0`).  The records match the embedded
  `S_car_index` of `carcyclopedia.def`/`.ver` at every index.  Verified: 2/2
  files, 83 records each.
- `carcyclopedia`: new format.  `tables\carcyclopedia.def` is a headerless
  array of `S_car_details`; the Kaitai spec and `carcyclopedia.bt` decode both
  shipped layouts, 0xC8 bytes in `aa.dta` (no `segment_id`) and 0xCC bytes in
  `a8.dta` (with `segment_id`).  Because `InitSystem` opens `a8.dta` first,
  the retail game reads the 0xCC file; the Unpacked `.def` is the older 0xC8
  copy and `.ver` is the 0xCC one.  Both files hold 83 records (dummy, 81
  cars, terminator); every record's `S_car_index` part matches
  `carindex.def`/`carindex.ver`.  Verified: 2/2 files, 83 records each.
- `chg`: the chunk tree is now fully decoded from `C_game::LoadDiffData`.
  Block 100 is `CT_DIFF_FRAME` with frame types 2/4/6/9 and their light,
  sound and model payloads; blocks 200/400 are `CT_DIFF_FRAME_ACTOR`/
  `CT_DIFF_ACTOR` with actor types 1/2/4/5/6/9/27/33 (`C_human`,
  `C_detector`, `C_door`, `C_dyn_object`, `C_entity`, COMP/STCars); block
  300 is an editor-only name the game skips; block 500 is the script source
  list.  All 92 shipped files validate: 5606 blocks, 971 scripts, no
  unconsumed payload.  `tools/chg.js` expands the 98 car COMP blocks.
- `dta`: documented from `rw_data.dll`: per-archive key pairs, encrypted
  `S_DTAHEADER`, `S_FILES_IN` table, `S_FILEHEADER` + name, block size
  dwords and types (0 stored, 1 LZ, 8..32 DPCM WAV), with the LZ and DPCM
  algorithms.  `tools/dta.js` extracts all 36594 files from the 12 shipped
  archives (107652 blocks) with no size mismatch.  Kaitai keeps the
  envelope because it cannot try keys or decompress.
- `rep`: Kaitai now decodes every actor record block (human/car/actor/actor_shot
  payloads), lists and tracks.  All 93 shipped files validate: 1245 blocks,
  33991 records, no trailing bytes.
- `clusters`: `check_seg.radius` named; V1.1 corner fields (`edges`, `across`,
  `angle`, `flags`, `use_time`, `user`) decoded.  All 34 shipped files are V1.1
  and parse exactly (7134 segments, data types 0/1/2/4, specials 1/2).
- `cache.bin`: `reserved_30` is 0xFFFFFFFF in all 156238 models; no extra
  model/block payload.  All 13 files parse exactly.
- `road.bin`: `0xD` and `0x12` are 0xCC fill; `priority` is the T-junction
  flag.  Checked on 3376 crossings and 13504 lanes.
- `check.bin`: `WEBF_PASSAGE` and `WEBF_CROSSING` confirmed from
  `LegalConnect` and the pedestrian AI; the full flag table is documented,
  including editor-only `0x8000` and the 14-mission sentinel node 0.
- `5ds`: the Kaitai spec no longer uses a per-instance `pos` (which Kaitai
  cannot repeat); it reads the contiguous records and their 4-byte alignment
  sequentially.  All 1980 Mafia v20 files validate: 37739 animations, exact
  EOF.  The 10 version-4/11 files are refused by the game.
- `car_table.dat`: documented as an unused tool artifact (a leftover copy of
  `tables\vehicles.dat`); neither Game.exe nor LS3DF opens it, so its fields
  have no game meaning.
- `klz`: `radius`/reserved fields named; all 112 shipped files parse exactly
  (231790 frames, 3667968 cells); face/frame flags and cell volume types
  documented.
- `scene2`: Kaitai now starts at the 0x4C53 root and decodes all shipped node
  tags, actor records and actor payloads; all 35 files parse (525568 nodes,
  6772 actors).  `0x4063`'s 8-byte form is handled; `0xAE50` is raw because
  one mission's script sizes are inconsistent.
- `pe32`: Kaitai now decodes the full resource directory tree (named/id
  entries, names, language levels, data entries and their bytes) and base
  relocation blocks/entries.  Resources and relocations use section-table
  RVA-to-offset mapping; checked on all five shipped binaries.
- `ls3d`: documented and marked verified as a shared 010 type library, not a
  standalone format; all types used by the nine including templates are
  listed with their sizes.
- `4ds`: Mafia 27/29 is now fully decoded.  The emitor frame reads only its
  mesh; an unknown frame type is kept raw.  All 3329 shipped files parse to
  EOF (129348 nodes); eight have one trailing zero byte and `zaclon01.4ds`
  uses the engine-refused type 39.  HD2/Chameleon remain out of scope.

### marvis-re sync (a43eac0)

- Class cards and templates re-checked against `marvis-re` a43eac0.
- `C_stone` renamed to `C_smoke_trail` (`ACTOR_SMOKE_TRAIL`, vtable 0x624C00).
- `C_actor`: 0x65 is `not_saved`; `SetUnknown65` is `SetNotSaved`.
- `C_car`: 0x217C is `main_lights_manual` (`SetMainLightsManual`).
- `scene2.bt`: `C_pumper`, `C_traffic_car`, `C_dog`, `C_airplane` and
  `C_dyn_object` `LoadData` layouts now come from the reconstruction.
  Human types use `HUMAN_TYPE_*`; 0x10 is mafia, 0x40 civilian armed and
  0x80 civilian.
- `rep.bt`: field names follow `S_cutscene_file_header`,
  `S_cutscene_file_actor` and the `S_cutscene_*` record structures.
- `chg.bt`: the COMP block is `S_compress_header`.
- `road.bin.bt`, `check.bin.bt`: `ROAD_*`, `LANE_*` and `WEBF_*` names.

## v0.1.0 — 2026-12-06

First public release of the machine-readable Mafia file-format and binary
knowledge base.

### Formats

- 24 registered formats.
- 23 Kaitai Struct specifications:
  - `4ds`, `5ds`, `6ds`
  - `cache_bin`, `car_table`, `check_bin`
  - `chg`, `clusters`
  - `dat`, `dta`
  - `effects_bin`
  - `ijoy_dll`, `ls3df_dll`, `rw_data_dll`, `setup_exe`
  - `klz`
  - `menu_def`, `mnu`
  - `pe32`
  - `rep`, `road_bin`
  - `scene2`
  - `textdb`
- All specifications compile with the reference Kaitai compiler.
- Full sample run: **4551 files parsed, 0 failures** against a Steam 1.2
  installation.

### Game.exe

- PE / resource / patch analysis in `game_exe.bt`.
- Class inventory and vtables.
- 51 class cards in `binary/game_exe/classes`.
- Script command table: 398 commands, 396 jump-table handlers.
- Handler call, branch and indirect-call profiles.
- Control-flow semantics for `Process`, `CALL`, `CALLPROCESS`,
  `S_EVENT`, `BLOCK` and `run_through`.

### Tooling

- `mafia-formats` CLI:
  - `list`, `info`, `parse`, `dump`, `validate`.
- `tools/test_samples.js` for real-game validation.
- `tools/compile_kaitai.js` for CI compilation.
- `tools/generate_bt.py` for 010 Editor templates.
- `tools/build_index.py` for the SQLite index.
- MkDocs documentation.
- GitHub Actions CI.

### Licensing

- Code and tools: MIT.
- Documentation and specifications: CC-BY-4.0.
- No game assets are distributed.

### Known limitations

- DTA: Kaitai exposes the encrypted envelope only.
- REP: records, lists and tracks are kept raw.
- PE32: resources and relocations are data directories only.
- `4ds`: HD2/Chameleon material and vertex variants are not modelled.
- `scene2`: `0xAE24` actor payloads are raw.
- Some `chg` block types are raw.
