# Tools

These are starter tools. They assume Python 3.10+ with:

```bash
pip install pyyaml jsonschema mkdocs-material
```

## validate.py

Validates every `formats/*/format.yaml`, `binary/**/*.yaml` and
`fixtures/hashes.yaml` against `schema/`. Also checks that IDs are unique.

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
```

`mafia-formats` is also declared as an npm bin.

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

Checks format paths that no shipped file exercises, using a minimal generated
file and the committed web bundle:

```bash
npm run test-synthetic
```

The current cases cover the optional 4ds `4EXT` block (plain, after the
one-byte pad, and absent), the pad-only tail and a non-magic tail.


## build_index.py

Builds `index/mafia_formats.db` (SQLite) with tables:

- `formats`
- `classes`
- `functions`
- `fields`

The database is an index, not a source of truth.
