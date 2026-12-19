# Mafia: The City of Lost Heaven — formats and binary knowledge base

**Current release: v0.1.0.** See [CHANGELOG.md](CHANGELOG.md).

**Browser inspector:** <https://serzhmelhior.github.io/mafia-formats/inspector/> —
drop a game file and inspect every field, offset and enum value.

This repository is the machine-readable and human-readable knowledge base for
Mafia: The City of Lost Heaven file formats and `Game.exe`.

It is not just a collection of 010 Editor templates. The templates remain the
interactive view; the canonical data lives in `formats/`, `binary/` and the JSON
schemas in `schema/`.

## Layout

```text
schema/                 JSON Schemas for every metadata file
formats/<name>/         file-format specs (YAML + Kaitai Struct + notes)
binary/game_exe/        classes, functions, vtables, builds, evidence
bt/                     generated 010 Editor templates (legacy .bt stay at root)
tools/                  validation, .bt generation, SQLite index, docs
web/                    browser inspector (generated parsers + static page)
docs/                   MkDocs sources
fixtures/               hashes and synthetic fixtures (no game assets)
index/                  generated SQLite / JSON indexes
```

## Principles

1. **One source of truth per fact.**
   - file layout: `formats/<name>/format.ksy` and `format.yaml`;
   - runtime behaviour: `binary/` and `marvis-re`;
   - generated artifacts are never edited by hand.
2. **No game files in the repository.**
   - hashes, offsets and synthetic fixtures only.
3. **Every field has an evidence trail.**
   - observed, inferred or verified;
   - link to the `.bt`, the binary address or a `marvis-re` file.
4. **Stable IDs.**
   - `mafia.pc.dat`, `mafia.pc.steam1.2.game_exe.C_program.Process`.
5. **Templates are generated.**
   - `.bt` is a view, not the database.

## Quick start

```bash
# validate YAML/JSON and schema links
python tools/validate.py

# generate a 010 Editor template from a YAML layout
python tools/generate_bt.py formats/dat/format.yaml

# build the searchable SQLite index
python tools/build_index.py

# serve the docs
mkdocs serve
```

Test every matching file in a game installation:

```bash
MAFIA_DIR="D:/Program/Steam/steamapps/common/Mafia/Mafia" \
  node tools/test_samples.js --all
```

Use the CLI:

```bash
node tools/mafia.js list
node tools/mafia.js info 4ds
node tools/mafia.js parse dat file.dat --json
node tools/mafia.js dump 4ds scene.4ds --depth 3
node tools/mafia.js validate ijoy_dll IJoy.dll
node tools/mafia.js verify build.4ds
node tools/mafia.js verify build.4ds --ref original.4ds
```

`verify` is the CLI for third-party build results: it detects the format,
requires a complete parse, checks pinned fixture hashes, reports documented
format coverage and can compare the parsed fields with a reference file.
`--allow-changes` reports semantic differences without failing; `--json`
gives machine-readable output.

## Browser inspector

`web/` is a self-contained inspector: open `web/index.html` in any modern
browser (no server, no install, no network) and drop a file.  It identifies the
format by name and by trial parsing, then shows every field with its byte
range, type, enum name and documentation, a hex view with the selected field
highlighted, a field search and JSON export.  Selecting a field opens Field
and Code tabs: Code shows the Kaitai definition, matching `Game.exe` cards
(`binary/game_exe`) and linked `marvis-re` reader sources.  The second
inspector tab is a semantic diff: drop two builds of the same format and see
changed, added and removed fields plus raw byte changes.  Everything runs in
the tab; the files never leave the machine.

The parsers are generated from the Kaitai specs with debug information, so the
page always matches `formats/`:

```bash
npm run build-web        # regenerate web/parsers.js and web/formats.js
npm run build-web:check  # fail if the committed files are stale
npm run test-web -- --dir "D:/.../Mafia" --all   # run the page's parsers
```

The inspector is a static page; any static host can serve it.  CI checks that
the generated parsers are in sync with the specs.

## Relationship to marvis-re

[`marvis-re`](https://github.com/Marvisak/mafia-re) is the reconstruction of
the game's C++ code and behaviour. This repository does not duplicate it.
Binary entries link to `marvis-re` for behaviour; this repository owns file
formats, parsers, templates and tests.

```yaml
behavior:
  source: "marvis-re:game/mission/C_program.cpp"
  symbol: "C_program::Process"
```

## Status

- PE / resources / patches: documented in `game_exe.bt`;
- class inventory and vtables: `game_exe.bt` plus 51 cards in `binary/game_exe/classes`;
- script command table and handler profiles: documented in `game_exe.bt`;
- file formats: all 46 formats have registry cards; 45 have Kaitai specs;
- CI: active; it validates schemas, compiles all Kaitai specs, generates a demo
  template, builds the SQLite index and builds the MkDocs site.

## Sources and acknowledgements

This knowledge base was built from, and cross-checked against, the following
sources:

- **Mafia: The City of Lost Heaven** — game and file data. The game is
  © Illusion Softworks / 2K Games. No game assets are distributed here.
- **[marvis-re](https://github.com/Marvisak/mafia-re)** — reconstructed C++
  source, class layouts, function addresses, `docs/game-files.md` and
  `tools/reconstruct_game_exe.py`. Used as the behavioural source of truth for
  `Game.exe`; the cards and templates are synced to commit `319d5ef`.
- **Legacy 010 Editor templates** — `4ds.bt`, `5ds.bt`, `6ds.bt`, `cache.bin.bt`,
  `car_table.bt`, `carcyclopedia.bt`, `carindex.bt`, `championship.bt`, `check.bin.bt`, `chg.bt`, `circuits.bt`,
  `clusters.bt`, `credits.bt`, `dat.bt`, `dta.bt`, `effects.bin.bt`, `effects.tbl.bt`, `game_exe.bt`, `gmf.bt`,
  `ijoy_dll.bt`, `klz.bt`, `lang.def.bt`, `load.def.bt`, `ls3d.bt`,
  `ls3df_dll.bt`, `materials.bt`, `menu.def.bt`, `mnu.bt`, `parnik.bt`,
  `particles.bt`, `patch.bin.bt`, `pe32.bt`, `playerindex.bt`, `playerpedia.bt`,
  `predmety.bt`, `rep.bt`, `road.bin.bt`, `rw_data_dll.bt`, `scene2.bt`,
  `setup_exe.bt`, `sounds.dat.bt`, `textdb_xx.def.bt`, `tyres.bin.bt`,
  `vehicles.bin.bt`, `version.txt.bt`, `voices.bt` and `zidle01.tbl.bt`;
  originally written by hdmaster, RoadTrain, pudingus, rea and other
  contributors.
- **REA / Ghidra / objdump** — disassembly, decompilation, procedure and
  xref evidence for `Game.exe` and the shipped binaries.
- **Kaitai Struct** — declarative binary format specifications and generated
  parsers.
- **010 Editor** by SweetScape — interactive template validation.
- **Community format research** — YAMSE/hostar class names for `scene2`;
  MassaSnygga (kamalook.de) and the progamercity.net “Mafia DTA files format”
  tutorial for DTA; `CHG_structure.docx` and `CHG.hexpat` for CHG;
  `RepLoader.cs` and `rep.xlsx` for REP; MafiaEditor scenes for scene2.
- **[4DSExtender](https://github.com/huckleberrypie/4DSExtender)** and
  **[MafiaBlenderToolkit](https://github.com/huckleberrypie/MafiaBlenderToolkit)**
  — huckleberrypie's four-weight skinning extension (`4EXT` block, Unlicense)
  and the Blender exporter that writes it. Used to document the optional 4ds
  tail block; no code or assets are copied here.
- **Steam 1.2 installation** — sample files used for validation; only their
  SHA-256 hashes and sizes are recorded in `fixtures/hashes.yaml`.
