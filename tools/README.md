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

## compile_kaitai.js

Compiles every `formats/**/format.ksy` with the reference Kaitai compiler.
This catches syntax and type errors that YAML parsing cannot see.

```bash
npm install
npm run compile-kaitai
```

## build_index.py

Builds `index/mafia_formats.db` (SQLite) with tables:

- `formats`
- `classes`
- `functions`
- `fields`

The database is an index, not a source of truth.
