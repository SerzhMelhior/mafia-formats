# Sample validation report

Run against a Steam 1.2 installation with:

```bash
MAFIA_DIR="D:/Program/Steam/steamapps/common/Mafia/Mafia" \
  node tools/test_samples.js --all
```

Result: **4612 files parsed, 0 failures.**  Every file is also required to
consume 100% of its bytes (`stream.pos == size`), not just to avoid an
exception.

| Format | Files | OK |
|---|---:|---:|
| dat | 3244 | 3244 |
| car_table | 105 | 105 |
| carcyclopedia | 2 | 2 |
| carindex | 2 | 2 |
| championship | 1 | 1 |
| check_bin | 107 | 107 |
| circuits | 1 | 1 |
| credits | 2 | 2 |
| effects_bin | 114 | 114 |
| effects_tbl | 1 | 1 |
| gmf | 24 | 24 |
| lang_def | 5 | 5 |
| load_def | 3 | 3 |
| materials_def | 1 | 1 |
| textdb | 4 | 4 |
| mnu | 108 | 108 |
| menu_def | 1 | 1 |
| parnik_def | 1 | 1 |
| particles_def | 1 | 1 |
| playerindex_def | 1 | 1 |
| playerpedia_def | 1 | 1 |
| predmety_def | 2 | 2 |
| sounds_dat | 1 | 1 |
| tyres_bin | 1 | 1 |
| vehicles_bin | 1 | 1 |
| version_txt | 2 | 2 |
| voices_def | 1 | 1 |
| zidle_tbl | 1 | 1 |
| patch_bin | 4 | 4 |
| road_bin | 99 | 99 |
| clusters | 87 | 87 |
| klz | 112 | 112 |
| 6ds | 37 | 37 |
| 5ds | 100 | 100 |
| 4ds | 100 | 100 |
| chg | 92 | 92 |
| rep | 93 | 93 |
| scene2 | 100 | 100 |
| cache_bin | 38 | 38 |
| dta | 8 | 8 |
| ijoy_dll | 1 | 1 |
| ls3df_dll | 1 | 1 |
| rw_data_dll | 1 | 1 |
| setup_exe | 1 | 1 |

Limits were disabled for this run (`--all`). `samples.yaml` keeps smaller
per-format limits for quick local iterations.

The full machine-readable report is written to `index/sample_report.json` and
is intentionally ignored by Git because it contains local paths.

Sample hashes are in `fixtures/hashes.yaml`; game files themselves are not
distributed.
