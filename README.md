# Mafia: The City of Lost Heaven — formats and binary knowledge base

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

## Relationship to marvis-re

`marvis-re` is the reconstruction of the game's C++ code and behaviour. This
repository does not duplicate it. Binary entries link to `marvis-re` for
behaviour; this repository owns file formats, parsers, templates and tests.

```yaml
behavior:
  source: "marvis-re:game/mission/C_program.cpp"
  symbol: "C_program::Process"
```

## Status

- PE / resources / patches: documented in `game_exe.bt`;
- class inventory and vtables: `game_exe.bt` plus 51 cards in `binary/game_exe/classes`;
- script command table and handler profiles: documented in `game_exe.bt`;
- file formats: all 24 formats have registry cards; 23 have Kaitai specs;
- CI and generators: initial skeleton, ready for a remote.

## Authors

* hdmaster
* RoadTrain
