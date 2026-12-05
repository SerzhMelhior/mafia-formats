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
| `mafia.pc.4ds` | `4ds/` | partial |
| `mafia.pc.5ds` | `5ds/` | verified layout |
| `mafia.pc.6ds` | `6ds/` | verified layout |
| `mafia.pc.cache_bin` | `cache_bin/` | partial Kaitai |
| `mafia.pc.car_table` | `car_table/` | verified layout |
| `mafia.pc.check_bin` | `check_bin/` | verified Kaitai |
| `mafia.pc.chg` | `chg/` | partial |
| `mafia.pc.clusters` | `clusters/` | partial |
| `mafia.pc.dat` | `dat/` | verified Kaitai |
| `mafia.pc.dta` | `dta/` | partial |
| `mafia.pc.effects_bin` | `effects_bin/` | verified Kaitai |
| `mafia.pc.ijoy_dll` | `ijoy_dll/` | verified PE32 |
| `mafia.pc.klz` | `klz/` | partial |
| `mafia.pc.ls3d` | `ls3d/` | shared definitions |
| `mafia.pc.ls3df_dll` | `ls3df_dll/` | verified PE32 |
| `mafia.pc.menu_def` | `menu_def/` | verified Kaitai |
| `mafia.pc.mnu` | `mnu/` | verified Kaitai |
| `mafia.pc.pe32` | `pe32/` | verified generic |
| `mafia.pc.rep` | `rep/` | verified layout |
| `mafia.pc.road_bin` | `road_bin/` | verified Kaitai |
| `mafia.pc.rw_data_dll` | `rw_data_dll/` | verified PE32 |
| `mafia.pc.scene2` | `scene2/` | partial Kaitai |
| `mafia.pc.setup_exe` | `setup_exe/` | verified PE32 |
| `mafia.pc.textdb` | `textdb_xx_def/` | verified Kaitai |

## Migration status

- **Kaitai written**: `dat`, `cache_bin`, `car_table`, `scene2`, `check_bin`, `effects_bin`, `textdb`, `mnu`, `menu_def`, `road_bin`.
- **Registry card only**: the rest; the legacy `.bt` remains the authoritative decoder until its Kaitai spec is written.
- **PE-based**: `pe32`, `ijoy_dll`, `ls3df_dll`, `rw_data_dll`, `setup_exe`; they reuse the generic `pe32.bt`.
