# Formats

The canonical format specs live in `formats/` in the repository.

| ID | Directory | Status |
|---|---|---|
| `mafia.pc.dat` | `formats/dat` | verified layout |
| `mafia.pc.cache_bin` | `formats/cache_bin` | partial |
| `mafia.pc.scene2` | `formats/scene2` | partial Kaitai |
| `mafia.pc.car_table` | `formats/car_table` | verified layout |
| `mafia.pc.textdb` | legacy `textdb_xx.def.bt` | verified |

Each directory contains:

```text
format.yaml   metadata and optional simple layout
format.ksy    Kaitai Struct specification
README.md     human notes
tests/        optional fixtures
```

See the repository files for the full specifications.
