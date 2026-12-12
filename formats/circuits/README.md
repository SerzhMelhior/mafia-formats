# Racing circuits (`circuits.def`)

Status: **verified**.

`tables\circuits.def` lists the race circuits.  `C_racing::LoadCircuits`
reads the whole file and computes `count = size / sizeof(S_circuit_def)`;
a size that is not a multiple is refused.  Each record becomes a `C_circuit`.

Sources:

- 010: `circuits.bt`
- behaviour: `marvis-re:game/ui/racing.cpp` (`S_circuit_def`,
  `C_racing::LoadCircuits`)

## Record

Fixed 0x88 bytes:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 32 | `name` — the circuit's title |
| 0x20 | 32 | `mission_name` — the mission folder |
| 0x40 | 4 | `racer_count` — 7 in every record |
| 0x44 | 4 | `unknown_44` — 0, nothing reads it |
| 0x48 | 32 | `fast_times[8]` — milliseconds, one per car class |
| 0x68 | 32 | `slow_times[8]` — the longer reference times |

The 8 times are guesses by class; the constructor receives both arrays
unchanged.

## Shipped records

11 records, 1496 bytes:

| # | Name | Mission | Racers |
| ---: | --- | --- | ---: |
| 0 | Racing Circuit Long | `mise06-autodrom` | 7 |
| 1 | Central Island | `trat01` | 7 |
| 2 | Countryside 1 | `trat02` | 7 |
| 3 | Little Italy | `trat03` | 7 |
| 4 | Countryside 2 | `trat04` | 7 |
| 5 | Oakwood Rotary | `trat05` | 7 |
| 6 | Hoboken | `trat06` | 7 |
| 7 | Oakwood | `trat07` | 7 |
| 8 | Racing circuit Short | `trat08` | 7 |
| 9 | New Ark | `trat09` | 7 |
| 10 | Down Town | `trat10` | 7 |

`unknown_44` is 0 in all.  The last `slow_times[7]` of "Down Town" is
27658000 ms (about 7.7 hours), a data outlier; the other times are a few
minutes.

## Validation

- 1496 bytes = 11 × 0x88, all records decode.
- Kaitai and `circuits.bt` read every field; `racer_count` is 7 and
  `unknown_44` is 0 in all records.
