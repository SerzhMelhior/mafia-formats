# File formats

Each format lives in its own directory:

```text
formats/<name>/
├── format.yaml     metadata, status, evidence, optional simple layout
├── format.ksy      Kaitai Struct specification (when written)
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
| `mafia.pc.4ds` | `4ds/` | partial Kaitai |
| `mafia.pc.5ds` | `5ds/` | verified Kaitai |
| `mafia.pc.6ds` | `6ds/` | verified Kaitai |
| `mafia.pc.cache_bin` | `cache_bin/` | partial Kaitai |
| `mafia.pc.car_table` | `car_table/` | verified Kaitai |
| `mafia.pc.check_bin` | `check_bin/` | verified Kaitai |
| `mafia.pc.chg` | `chg/` | partial Kaitai |
| `mafia.pc.clusters` | `clusters/` | verified Kaitai |
| `mafia.pc.dat` | `dat/` | verified Kaitai |
| `mafia.pc.dta` | `dta/` | partial Kaitai (envelope) |
| `mafia.pc.effects_bin` | `effects_bin/` | verified Kaitai |
| `mafia.pc.ijoy_dll` | `ijoy_dll/` | verified Kaitai PE32 |
| `mafia.pc.klz` | `klz/` | verified Kaitai |
| `mafia.pc.ls3d` | `ls3d/` | shared definitions |
| `mafia.pc.ls3df_dll` | `ls3df_dll/` | verified Kaitai PE32 |
| `mafia.pc.menu_def` | `menu_def/` | verified Kaitai |
| `mafia.pc.mnu` | `mnu/` | verified Kaitai |
| `mafia.pc.pe32` | `pe32/` | verified Kaitai generic |
| `mafia.pc.rep` | `rep/` | verified Kaitai |
| `mafia.pc.road_bin` | `road_bin/` | verified Kaitai |
| `mafia.pc.rw_data_dll` | `rw_data_dll/` | verified Kaitai PE32 |
| `mafia.pc.scene2` | `scene2/` | partial Kaitai |
| `mafia.pc.setup_exe` | `setup_exe/` | verified Kaitai PE32 |
| `mafia.pc.textdb` | `textdb_xx_def/` | verified Kaitai |

## Migration status

- **Kaitai written**: `4ds`, `5ds`, `6ds`, `cache_bin`, `car_table`, `check_bin`, `chg`, `clusters`, `dat`, `dta` (envelope), `effects_bin`, `ijoy_dll`, `klz`, `ls3df_dll`, `menu_def`, `mnu`, `pe32`, `rep`, `road_bin`, `rw_data_dll`, `scene2`, `setup_exe`, `textdb`.
- **Registry card only**: `ls3d`; it is a shared definitions file, not a standalone format.
