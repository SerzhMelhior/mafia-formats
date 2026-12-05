# Changelog

All notable changes to this knowledge base are documented here.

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
