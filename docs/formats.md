# Formats

The canonical format specs live in `formats/` in the repository.

| ID | Directory | Status |
|---|---|---|
| `mafia.pc.4ds` | `formats/4ds` | partial |
| `mafia.pc.5ds` | `formats/5ds` | verified layout |
| `mafia.pc.6ds` | `formats/6ds` | verified layout |
| `mafia.pc.cache_bin` | `formats/cache_bin` | partial Kaitai |
| `mafia.pc.car_table` | `formats/car_table` | verified Kaitai |
| `mafia.pc.check_bin` | `formats/check_bin` | verified Kaitai |
| `mafia.pc.chg` | `formats/chg` | partial |
| `mafia.pc.clusters` | `formats/clusters` | partial |
| `mafia.pc.dat` | `formats/dat` | verified Kaitai |
| `mafia.pc.dta` | `formats/dta` | partial |
| `mafia.pc.effects_bin` | `formats/effects_bin` | verified Kaitai |
| `mafia.pc.ijoy_dll` | `formats/ijoy_dll` | verified PE32 |
| `mafia.pc.klz` | `formats/klz` | partial |
| `mafia.pc.ls3d` | `formats/ls3d` | shared definitions |
| `mafia.pc.ls3df_dll` | `formats/ls3df_dll` | verified PE32 |
| `mafia.pc.menu_def` | `formats/menu_def` | verified Kaitai |
| `mafia.pc.mnu` | `formats/mnu` | verified Kaitai |
| `mafia.pc.pe32` | `formats/pe32` | verified generic |
| `mafia.pc.rep` | `formats/rep` | verified layout |
| `mafia.pc.road_bin` | `formats/road_bin` | verified Kaitai |
| `mafia.pc.rw_data_dll` | `formats/rw_data_dll` | verified PE32 |
| `mafia.pc.scene2` | `formats/scene2` | partial Kaitai |
| `mafia.pc.setup_exe` | `formats/setup_exe` | verified PE32 |
| `mafia.pc.textdb` | `formats/textdb_xx_def` | verified Kaitai |

Each directory contains:

```text
format.yaml   metadata and optional simple layout
format.ksy    Kaitai Struct specification
README.md     human notes
tests/        optional fixtures
```
