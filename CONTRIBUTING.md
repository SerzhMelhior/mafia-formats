# Contributing

## Adding a format

1. Copy `formats/dat/` to `formats/<name>/`.
2. Fill `format.yaml` with metadata and, for simple formats, `layout:`.
3. Write `format.ksy` (Kaitai Struct).
4. Add `README.md` with examples and open questions.
5. Run:

```bash
python tools/validate.py
python tools/generate_bt.py formats/<name>/format.yaml
```

6. If a legacy `.bt` exists, compare it with the generated one on real files.

## Adding a binary card

- class: `binary/game_exe/classes/<Class>.yaml`
- function: `binary/game_exe/functions/<Class>.<Function>.yaml`
- vtable: `binary/game_exe/vtables/<Class>.yaml`
- evidence: `binary/game_exe/evidence/`

Every non-trivial claim needs an evidence entry:

- REA evidence ID;
- Ghidra address;
- objdump range;
- `marvis-re` file and symbol;
- sample hash.

## Testing against the game

Set `MAFIA_DIR` and run:

```bash
MAFIA_DIR="D:/Program/Steam/steamapps/common/Mafia/Mafia" \
  node tools/test_samples.js
```

Use `--format 4ds` or `--limit 10` while iterating. The full run parses
every matching file in the installation and writes
`index/sample_report.json`.

## Rules

- Do not commit game files.
- Do not invent offsets or hashes.
- Mark confidence: low / medium / high.
- Keep `marvis-re` as the behavioural source of truth.
- Generated files are not edited by hand.

## License

- code and tools: MIT (`LICENSE`);
- documentation and specs: CC-BY-4.0 (`LICENSE-docs`).
