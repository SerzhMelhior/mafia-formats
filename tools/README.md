# Tools

The core checks, parsers and inspector tools run on Node.js 20+:

```bash
npm install
npm run check            # everything: schemas, fixtures, Kaitai, web bundle, tests
npm run validate         # schema + card + coverage validation
npm run build-synthetic  # regenerate fixtures/synthetic/ and fixtures/synthetic.yaml
```

The Python scripts (`validate.py`, `generate_bt.py`, `build_index.py`) are
optional helpers for docs, SQLite indexing and demo `.bt` generation.  They
assume Python 3.10+ with:

```bash
pip install pyyaml jsonschema mkdocs-material
```

## validate.js

Validates every `formats/*/format.yaml`, `binary/**/classes/*.yaml` and
`binary/**/functions/*.yaml` against `schema/`, checks unique IDs, referenced
`spec`/`bt` files and that each format has a row in `docs/coverage.md`.  It
implements the JSON Schema subset used by the repository, so it needs no
Python or extra dependencies.

## check_links.js

Scans all Markdown files under the repository for relative links, images,
reference definitions and raw HTML `href`/`src` targets; external URLs are
not fetched.  Part of `npm run check`.

## check.js

Runs the full Node-only gate: `validate.js`, `check_links.js`,
`make_synthetic.js --check`, `compile_kaitai.js`, `build_web.js --check`,
`test_synthetic.js` (including the 45 synthetic fixtures and `mafia verify`)
and `test_mcp.js`.  CI runs this plus `test_web_smoke.js`.

## make_synthetic.js

Builds tiny synthetic records for every parsed format from bytes defined in
the script and writes `fixtures/synthetic/<format>/...` plus
`fixtures/synthetic.yaml`.  `--check` fails when a fixture is missing, stale
or a parsed format has no generator.  No game files are used.

## validate.py

Optional Python equivalent of the schema validation step (kept for
compatibility).  It validates the same format, class and function cards and
checks unique IDs.

## generate_bt.py

Generates a 010 Editor `.bt` from the optional `layout:` block in
`formats/<name>/format.yaml`. It supports simple scalar fields, one level of
nested `struct`, and repeats.

```bash
python tools/generate_bt.py formats/dat/format.yaml
# writes bt/generated/dat.bt
```

Formats without a `layout:` block are Kaitai-only and are skipped.

## mafia.js

Command-line interface for the knowledge base:

```bash
node tools/mafia.js list
node tools/mafia.js info <format>
node tools/mafia.js parse <format> <file> [--json] [--depth N]
node tools/mafia.js dump <format> <file> [--depth N]
node tools/mafia.js validate <format> <file>
node tools/mafia.js verify <file>... [--format F] [--ref reference] [--allow-changes] [--json]
```

`mafia-formats` is also declared as an npm bin.

`verify` is for third-party or rebuilt files.  It identifies the format
(extension first, then trial parsing; `--format` forces it), requires the
Kaitai parser to consume the whole file, looks up the SHA-256 in
`fixtures/hashes.yaml`, and prints the documented format coverage.  With
`--ref` it runs the same semantic field diff as the browser inspector against
a reference build; differences fail the check unless `--allow-changes` is
given.  `--json` returns `{ok, files: [...]}` with the exact change counts and
the listed changes (limited by `--max-changes`, default 50).  Exit code is 0
only when every file verifies.

## mafia_core.js

Shared core for the CLI and MCP server: loads the committed web bundle and
`web/diff.js`, detects formats (forced, extension-first, then trial parse),
runs `verifyOne`, flattens Kaitai field definitions and maps fixture hashes.
Keep parsing/verification logic here so the CLI and MCP server cannot drift.

## mcp.js

Minimal stdio MCP server (newline-delimited JSON-RPC 2.0) for AI agents:

```bash
npm run mcp
```

Tools: `list_formats`, `get_format`, `search_fields`, `parse_file`,
`verify_file`, `diff_files`, `get_code_cards` and `scan_folder`.  Read-only:
no network, no shell, no file writes; responses are bounded (`limit`,
`max_changes`, `max_files`).  Client configuration and safety notes are in
`docs/ai-agents.md`.  The MCP smoke test is in `tools/test_mcp.js`:

```bash
npm run test-mcp
```

The package is published as `mafia-formats-mcp` (`npm run test-package`
packs it, installs production dependencies in a temp directory and runs the
packaged MCP server and CLI).  `server.json` is the official MCP Registry
metadata; `package.json` carries the matching `mcpName`.

## test_mcp.js

Spawns `tools/mcp.js` over stdio and checks the handshake, `ping`,
`tools/list`, JSON-RPC errors, every tool, error paths, response limits,
semantic diffs, code-card search, folder scan and clean EOF exit.  Uses only
synthetic fixtures and is part of `npm run check`.

## test_package.js

Runs `npm pack --json`, checks the allowlisted tarball contents, extracts the
package into a temp directory, installs production dependencies, runs the
packaged CLI and exercises all eight MCP tools over stdio from outside the
repository.  Uses only synthetic fixtures; run it before publishing:

```bash
npm run test-package
```

## chg.js

Reads a cutscene/difficulty `.chg`, lists its chunks and expands the
COMP/STCars payloads of car actors (Kaitai keeps those packed).

```bash
node tools/chg.js list  dif01a.chg
node tools/chg.js check dif01a.chg
node tools/chg.js cars  dif01a.chg out/
```

## dta.js

Implements the DTA reader: finds the per-archive key, decrypts the header,
file table and metadata, decompresses stored/LZ/DPCM WAV blocks and extracts
files.  `dta_wav_table.json` is the 7 x 128 step table from `rw_data.cpp`.

```bash
node tools/dta.js list  A0.dta
node tools/dta.js check A0.dta
node tools/dta.js extract A0.dta out/
```

## patch.js

Reads `PATCH\a1.bin` .. `a4.bin`, decodes the per-change XOR
(`0x85 + index % 13`) and lists or extracts the script sources.

```bash
node tools/patch.js list    Unpacked/PATCH/a1.bin
node tools/patch.js check   Unpacked/PATCH/a1.bin
node tools/patch.js extract Unpacked/PATCH/a1.bin out/
```

## compile_kaitai.js

Compiles every `formats/**/format.ksy` with the reference Kaitai compiler.
This catches syntax and type errors that YAML parsing cannot see.

```bash
npm install
npm run compile-kaitai
```

## build_web.js

Builds the browser inspector: compiles every spec to JavaScript **with debug
information** (so each field carries its byte range) and writes the page's
data files.

```bash
npm run build-web          # web/parsers.js, web/formats.js
npm run build-web:check    # exit 1 if the committed files are stale
```

Open `web/index.html` directly; it works from `file://` and needs no server.
The parsers are embedded, deduplicated and loaded lazily through a small
CommonJS shim, because the Kaitai output targets Node.

`test_samples.js` accepts `--web` to run the same sample suite through the
generated bundle instead of compiling the specs again:

```bash
npm run test-web -- --dir "D:/.../Mafia" --all
```

## test_synthetic.js

Checks format paths that no shipped file exercises, all 45 synthetic fixtures,
the shared semantic diff and `mafia verify`, using the committed web bundle:

```bash
npm run test-synthetic
```

The current cases cover the optional 4ds `4EXT` block (plain, after the
one-byte pad, and absent), the pad-only tail, a non-magic tail, the semantic
field diff module, `mafia verify` (valid build, reference change, allowed
changes and a rejected bad file), and every fixture under
`fixtures/synthetic/` (hash/size check, full parse, name detection and
coverage via `mafia verify`).

## test_web_smoke.js

Browser smoke test using `playwright-core` with a locally installed
Chrome/Chromium/Edge (set `MAFIA_BROWSER` to override the executable).  No
browser download or game installation is required:

```bash
npm run test-web-smoke
```

It starts a local HTTP server for `web/` and exercises: file load, field
selection, Code tab and `marvis-re` links, deep-link restore, semantic diff
with Markdown/JSON copy and download, folder scan of all 45 synthetic fixtures
with filter and JSON export, and checks for browser console/page errors.

## test_samples.js

Runs the sample suite against a game installation (`--dir` or `MAFIA_DIR`).
Every parsed file must not only finish without an exception but also consume
100% of its bytes (`stream.pos == size`), catching regressions such as lazy
Kaitai instances that silently stop early.  With `--web` it uses the committed
browser bundle.

## verify_samples.js

Runs `mafia verify --json` on the real pinned samples from
`fixtures/hashes.yaml` plus `Game.exe` and the smallest `.dta` archive, then
writes `docs/verification.md` with per-format and per-file evidence.  Requires
a game installation and does not copy any game files:

```bash
node tools/verify_samples.js --dir "D:/.../Mafia/Mafia"
# or: npm run verify-samples -- --dir "D:/.../Mafia/Mafia"
```

## build_index.py

Builds `index/mafia_formats.db` (SQLite) with tables:

- `formats`
- `classes`
- `functions`
- `fields`

The database is an index, not a source of truth.
