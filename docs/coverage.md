# File coverage

How completely each registered format is decoded.  **100%** means the whole
structure is parsed and documented, every shipped sample passes, and no
unexplained payload remains.  A lower value names the exact gap.

The percentages count the file format, not the reconstruction progress of
`Game.exe`/`LS3DF.dll` (that progress lives in `marvis-re`).

| Format | Files | Coverage | Gap |
| --- | --- | ---: | --- |
| `mafia.pc.4ds` | `*.4ds` | 98% | one unknown frame type (39) kept raw; the eight trailing zero bytes and the optional 4DSExtender `4EXT` tail are decoded |
| `mafia.pc.5ds` | `*.5ds` | 98% | v20 fully decoded; the 10 older v4/v11 files are refused by the game |
| `mafia.pc.6ds` | `*.6ds` | 100% | |
| `mafia.pc.cache_bin` | `cache.bin` | 100% | |
| `mafia.pc.car_table` | `car_table.dat`, `vehicles.dat`, `tyres.dat` | 100% | container fully decoded; the record values are tool-specific (the game never reads them) |
| `mafia.pc.carcyclopedia` | `carcyclopedia.def`, `.ver` | 100% | |
| `mafia.pc.carindex` | `carindex.def`, `.ver` | 100% | |
| `mafia.pc.championship` | `championship.def` | 100% | |
| `mafia.pc.check_bin` | `check.bin` | 100% | |
| `mafia.pc.chg` | `*.chg` | 100% | Kaitai keeps COMP packed; `tools/chg.js` expands the STCars |
| `mafia.pc.circuits` | `circuits.def` | 100% | |
| `mafia.pc.clusters` | `clusters.seg` | 100% | |
| `mafia.pc.credits` | `credits.def` | 100% | |
| `mafia.pc.dat` | `DAT/*.dat` | 100% | |
| `mafia.pc.dta` | `*.dta` | 100% | Kaitai exposes the envelope; `tools/dta.js` decrypts and decompresses all files |
| `mafia.pc.effects_bin` | `effects.bin` | 100% | |
| `mafia.pc.effects_tbl` | `effects.tbl`, `EFFECTS.TXT` | 100% | the text index omits the table's last effect (`fire menu`), documented |
| `mafia.pc.gmf` | `font*.gmf` | 100% | |
| `mafia.pc.ijoy_dll` | `IJoy.dll` | 100% | |
| `mafia.pc.klz` | `tree.klz` | 100% | |
| `mafia.pc.lang_def` | `lang_*.def` | 100% | |
| `mafia.pc.load_def` | `load.def`, `load.ver` | 100% | |
| `mafia.pc.ls3d` | shared type library | 100% | |
| `mafia.pc.ls3df_dll` | `LS3DF.dll` | 100% | |
| `mafia.pc.materials_def` | `materials.def` | 100% | |
| `mafia.pc.menu_def` | `menu.def` | 100% | editor table, not the runtime `.mnu`; structure fully decoded |
| `mafia.pc.mnu` | `*.mnu` | 100% | |
| `mafia.pc.parnik_def` | `parnik.def` | 100% | |
| `mafia.pc.particles_def` | `particles.def` | 100% | |
| `mafia.pc.patch_bin` | `PATCH/a1.bin`..`a4.bin` | 100% | strings XORed; `tools/patch.js` decodes |
| `mafia.pc.pe32` | PE files | 100% | |
| `mafia.pc.playerindex_def` | `playerindex.def` | 100% | |
| `mafia.pc.playerpedia_def` | `playerpedia.def` | 70% | all bytes parsed, four strings identified; field meanings unknown, no game reader |
| `mafia.pc.predmety_def` | `predmety.def` | 100% | |
| `mafia.pc.rep` | `*.rep` | 100% | |
| `mafia.pc.road_bin` | `road.bin` | 100% | |
| `mafia.pc.rw_data_dll` | `rw_data.dll` | 100% | |
| `mafia.pc.scene2` | `scene2.bin` | 95% | `0xAE50` stays raw because one mission's script sizes are inconsistent |
| `mafia.pc.setup_exe` | `Setup.exe` | 100% | |
| `mafia.pc.sounds_dat` | `sounds.dat` | 100% | |
| `mafia.pc.textdb` | `textdb_*.def` | 100% | |
| `mafia.pc.tyres_bin` | `tyres.bin` | 100% | `tyres.dat` is the editor table (`car_table`) |
| `mafia.pc.vehicles_bin` | `vehicles.bin` | 95% | container 100%; the level STCars payload is documented in `formats/chg` but kept raw here |
| `mafia.pc.version_txt` | `version.txt` | 100% | |
| `mafia.pc.voices_def` | `voices.def` | 100% | |
| `mafia.pc.zidle_tbl` | `zidle01.tbl` | 65% | all bytes parsed; the record/data meanings are unknown, editor artifact |

## Notes

- `playerpedia.def` and `zidle01.tbl` are editor artifacts with no
  `Game.exe`/`LS3DF.dll` string reference.  Their structure is verified, but
  the semantics cannot be confirmed from the game.
- `vehicles.bin` and `chg` share the `STCars` structure; the field layout is
  documented once in `formats/chg/README.md`.
- The percentages are per format.  A format with 100% still has a Kaitai
  limitation only where noted (COMP, DTA, STCars): the companion tool
  covers that path.
