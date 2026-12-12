# Formats

The canonical format specs live in `formats/` in the repository.

| ID | Directory | Status |
|---|---|---|
| `mafia.pc.4ds` | `formats/4ds` | verified Kaitai |
| `mafia.pc.5ds` | `formats/5ds` | verified Kaitai |
| `mafia.pc.6ds` | `formats/6ds` | verified Kaitai |
| `mafia.pc.cache_bin` | `formats/cache_bin` | verified Kaitai |
| `mafia.pc.car_table` | `formats/car_table` | verified Kaitai |
| `mafia.pc.carcyclopedia` | `formats/carcyclopedia` | verified Kaitai |
| `mafia.pc.carindex` | `formats/carindex` | verified Kaitai |
| `mafia.pc.championship` | `formats/championship` | verified Kaitai |
| `mafia.pc.check_bin` | `formats/check_bin` | verified Kaitai |
| `mafia.pc.chg` | `formats/chg` | verified Kaitai |
| `mafia.pc.circuits` | `formats/circuits` | verified Kaitai |
| `mafia.pc.clusters` | `formats/clusters` | verified Kaitai |
| `mafia.pc.credits` | `formats/credits` | verified Kaitai |
| `mafia.pc.dat` | `formats/dat` | verified Kaitai |
| `mafia.pc.dta` | `formats/dta` | verified envelope + `tools/dta.js` |
| `mafia.pc.effects_bin` | `formats/effects_bin` | verified Kaitai |
| `mafia.pc.effects_tbl` | `formats/effects_tbl` | verified Kaitai |
| `mafia.pc.gmf` | `formats/gmf` | verified Kaitai |
| `mafia.pc.ijoy_dll` | `formats/ijoy_dll` | verified Kaitai PE32 |
| `mafia.pc.klz` | `formats/klz` | verified Kaitai |
| `mafia.pc.lang_def` | `formats/lang_def` | verified Kaitai |
| `mafia.pc.load_def` | `formats/load_def` | verified Kaitai |
| `mafia.pc.ls3d` | `formats/ls3d` | verified shared definitions |
| `mafia.pc.ls3df_dll` | `formats/ls3df_dll` | verified Kaitai PE32 |
| `mafia.pc.materials_def` | `formats/materials_def` | verified Kaitai |
| `mafia.pc.menu_def` | `formats/menu_def` | verified Kaitai |
| `mafia.pc.mnu` | `formats/mnu` | verified Kaitai |
| `mafia.pc.parnik_def` | `formats/parnik_def` | verified Kaitai |
| `mafia.pc.particles_def` | `formats/particles_def` | verified Kaitai |
| `mafia.pc.patch_bin` | `formats/patch_bin` | verified Kaitai |
| `mafia.pc.pe32` | `formats/pe32` | verified Kaitai generic |
| `mafia.pc.playerindex_def` | `formats/playerindex_def` | verified Kaitai |
| `mafia.pc.playerpedia_def` | `formats/playerpedia_def` | verified Kaitai (structure) |
| `mafia.pc.predmety_def` | `formats/predmety_def` | verified Kaitai |
| `mafia.pc.rep` | `formats/rep` | verified Kaitai |
| `mafia.pc.road_bin` | `formats/road_bin` | verified Kaitai |
| `mafia.pc.rw_data_dll` | `formats/rw_data_dll` | verified Kaitai PE32 |
| `mafia.pc.scene2` | `formats/scene2` | verified Kaitai |
| `mafia.pc.setup_exe` | `formats/setup_exe` | verified Kaitai PE32 |
| `mafia.pc.sounds_dat` | `formats/sounds_dat` | verified Kaitai |
| `mafia.pc.textdb` | `formats/textdb_xx_def` | verified Kaitai |
| `mafia.pc.tyres_bin` | `formats/tyres_bin` | verified Kaitai |
| `mafia.pc.vehicles_bin` | `formats/vehicles_bin` | verified Kaitai |
| `mafia.pc.version_txt` | `formats/version_txt` | verified Kaitai |
| `mafia.pc.voices_def` | `formats/voices_def` | verified Kaitai |
| `mafia.pc.zidle_tbl` | `formats/zidle_tbl` | verified Kaitai (structure) |

Each directory contains:

```text
format.yaml   metadata and optional simple layout
format.ksy    Kaitai Struct specification
README.md     human notes
tests/        optional fixtures
```
