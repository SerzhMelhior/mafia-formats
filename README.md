# Mafia: The City of Lost Heaven — formats and binary knowledge base

<div align="center">

[![Open inspector](https://img.shields.io/badge/Open-inspector-2ea043?style=for-the-badge)](https://serzhmelhior.github.io/mafia-formats/inspector/)
[![Read docs](https://img.shields.io/badge/Read-docs-1f6feb?style=for-the-badge)](https://serzhmelhior.github.io/mafia-formats/)
[![CLI verify](https://img.shields.io/badge/CLI-verify-8957e5?style=for-the-badge)](#cli-and-verify)

[![knowledge-base CI](https://github.com/SerzhMelhior/mafia-formats/actions/workflows/ci.yml/badge.svg)](https://github.com/SerzhMelhior/mafia-formats/actions/workflows/ci.yml)
[![Pages](https://github.com/SerzhMelhior/mafia-formats/actions/workflows/pages.yml/badge.svg)](https://github.com/SerzhMelhior/mafia-formats/actions/workflows/pages.yml)
![license](https://img.shields.io/github/license/SerzhMelhior/mafia-formats)
![Kaitai Struct](https://img.shields.io/badge/Kaitai-Struct-4b8bbe)
![formats](https://img.shields.io/badge/formats-46%20%C2%B7%2045%20parsers-1f6feb)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-serzhmelhior-mafia-formats-c1282cb7/badge.svg)](https://www.tensorblock.co/mcp/servers/github-serzhmelhior-mafia-formats-c1282cb7)

</div>

**Current release: [v0.3.0](https://github.com/SerzhMelhior/mafia-formats/releases/tag/v0.3.0).** See [CHANGELOG.md](https://github.com/SerzhMelhior/mafia-formats/blob/main/CHANGELOG.md).

**Browser inspector:** <https://serzhmelhior.github.io/mafia-formats/inspector/> —
drop a game file and inspect every field, offset and enum value.

<p align="center">
  <img src="https://raw.githubusercontent.com/SerzhMelhior/mafia-formats/main/docs/assets/inspector-code.png" alt="Field Code tab in the browser inspector" width="49%">
  <img src="https://raw.githubusercontent.com/SerzhMelhior/mafia-formats/main/docs/assets/inspector-diff.png" alt="Semantic diff tab in the browser inspector" width="49%">
</p>
<p align="center">
  <img src="https://raw.githubusercontent.com/SerzhMelhior/mafia-formats/main/docs/assets/inspector-scan.png" alt="Folder scan tab in the browser inspector" width="82%">
</p>

This repository is the machine-readable and human-readable knowledge base for
Mafia: The City of Lost Heaven file formats and `Game.exe` (46 formats, 45
Kaitai parsers).  It is not just a collection of 010 Editor templates: the
templates remain the interactive view, while the canonical data lives in
`formats/`, `binary/` and the JSON schemas in `schema/`.

## What can I do here?

- **Inspect a game file** — open the [live inspector](https://serzhmelhior.github.io/mafia-formats/inspector/)
  in any browser, drop a `.4ds`, `.5ds`, `.6ds`, `.dta`, `.chg`, `.mnu` or
  table, and see every field with its offset, type, enum and byte range.
  Nothing leaves your machine.
- **Understand a field** — select it and open the **Code** tab: Kaitai
  definition, matching `Game.exe` cards from `binary/game_exe` and linked
  `marvis-re` reader sources.
- **Compare two builds** — switch to **Semantic diff**, load before/after
  files, see changed, added and removed fields plus raw byte changes, and
  export the report as Markdown or JSON.
- **Scan a folder** — use the **Folder scan** tab to check every file in a
  game folder locally: decoded format, parse status, parsed % and documented
  coverage, with filters, JSON export and click-to-inspect.
- **Share a field** — select any field and copy its deep link
  (`#format=4ds&field=nodes[0].name&tab=code`); the recipient drops the same
  format and lands on the field and Code tab.
- **Verify a custom build** — `node tools/mafia.js verify build.4ds --ref original.4ds`
  checks format detection, a complete parse, fixture hashes, format coverage
  and semantic differences (`--json` for CI).
- **Contribute without the game** — `npm install && npm run check` runs all
  checks with Node only; synthetic fixtures cover all 45 parsers.
- **Check the evidence** — the [verification report](https://github.com/SerzhMelhior/mafia-formats/blob/main/docs/verification.md)
  lists `mafia verify` results for real samples of every parsed format;
  [coverage.md](https://github.com/SerzhMelhior/mafia-formats/blob/main/docs/coverage.md) shows what remains unverified.
- **Connect an AI agent** — run the read-only MCP server
  (`npx -y mafia-formats-mcp` or `npm run mcp`) and use the
  [`mafia-formats` skill](https://github.com/SerzhMelhior/mafia-formats/blob/main/skills/mafia-formats/SKILL.md):
  format lookup, field search, local parsing, semantic diff, folder scan,
  `Game.exe` cards and build verification as agent tools.  See
  [AI agents](https://github.com/SerzhMelhior/mafia-formats/blob/main/docs/ai-agents.md).

## Layout

```text
schema/                 JSON Schemas for every metadata file
formats/<name>/         file-format specs (YAML + Kaitai Struct + notes)
binary/game_exe/        classes, functions, vtables, builds, evidence
bt/                     generated 010 Editor templates (legacy .bt stay at root)
tools/                  validation, .bt generation, SQLite index, docs
web/                    browser inspector (generated parsers + static page)
skills/                 agent skill (mafia-formats) with workflow references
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

Requirements: **Node.js 20+** for the core checks, parsers, inspector and CLI.
Python is only needed for the optional docs/SQLite/demo-template helpers.

```bash
npm install
npm run check             # schemas, links, fixtures, Kaitai compile, web bundle, tests, MCP smoke
npm run build-synthetic   # regenerate fixtures/synthetic.yaml + fixtures/synthetic/
npm run build-web         # regenerate web/parsers.js and web/formats.js
npm run test-web-smoke    # browser smoke test (uses local Chrome/Chromium/Edge)
npm run test-mcp          # MCP stdio smoke test (synthetic fixtures only)
```

Optional Python helpers:

```bash
python tools/generate_bt.py formats/dat/format.yaml
python tools/build_index.py
mkdocs serve
```

Test every matching file in a game installation:

```bash
MAFIA_DIR="D:/Program/Steam/steamapps/common/Mafia/Mafia" \
  node tools/test_samples.js --all
```

### CLI and verify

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

## For AI agents

The repository ships a small read-only **MCP server** (`tools/mcp.js`, stdio,
no network, no shell) and an agent **skill** (`skills/mafia-formats/`).  The
server shares its parsing and verification logic with the CLI through
`tools/mafia_core.js`.

MCP tools: `list_formats`, `get_format`, `search_fields`, `parse_file`,
`verify_file`, `diff_files`, `get_code_cards` and `scan_folder`.  The package
is published on npm as [`mafia-formats-mcp`](https://www.npmjs.com/package/mafia-formats-mcp)
and registered in the official MCP Registry as
`io.github.SerzhMelhior/mafia-formats` (`server.json`).  Example client
configuration:

```json
{
  "mcpServers": {
    "mafia-formats": {
      "command": "npx",
      "args": ["-y", "mafia-formats-mcp"]
    }
  }
}
```

Client snippets for Claude Code/Desktop, OpenCode, Codex and Cursor (including
local-checkout `node tools/mcp.js` setup), tool limits and safety notes are in
[docs/ai-agents.md](https://github.com/SerzhMelhior/mafia-formats/blob/main/docs/ai-agents.md).  The
skill tells an agent when to use the specs, the MCP tools or the CLI, and how
to verify builds without committing game files.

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
