# File formats

Each format lives in its own directory:

```text
formats/<name>/
├── format.yaml     metadata, status, evidence, optional simple layout
├── format.ksy      Kaitai Struct specification
├── README.md       human notes and examples
└── tests/          optional fixtures and parser tests
```

## Status values

- `draft` — structure is guessed or incomplete;
- `partial` — main fields known, edge cases open;
- `verified` — parser round-trips real files and tests pass.

## Formats

| ID | Directory | Status |
|---|---|---|
| `mafia.pc.dat` | `dat/` | verified layout |
| `mafia.pc.cache_bin` | `cache_bin/` | partial |
| `mafia.pc.scene2` | `scene2/` | partial Kaitai |
| `mafia.pc.car_table` | `car_table/` | verified layout |
| `mafia.pc.textdb` | legacy `textdb_xx.def.bt` | verified |

Add new formats by copying the `dat/` directory.
