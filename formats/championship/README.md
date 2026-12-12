# Racing championships (`championship.def`)

Status: **verified**.

`tables\championship.def` lists the racing championships.
`C_racing::LoadChamps` reads the whole file and computes
`count = size / sizeof(S_champ_def)`; a size that is not a multiple is
refused.  Each record becomes a `C_championship` with its circuits and
opponents.

Sources:

- 010: `championship.bt`
- behaviour: `marvis-re:game/ui/racing.cpp` (`S_champ_def`,
  `C_racing::LoadChamps`)

## Record

Fixed 0xB8 bytes:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 4 | `name_text` — the name's text database id |
| 0x04 | 4 | `count` — the opponents' count |
| 0x08 | 4 | `difficulty` |
| 0x0C | 4 | `car_classes` — allowed classes, one bit each |
| 0x10 | 4 | `bonus_car` — the winner's car index, 0 for none |
| 0x14 | 4 | `circuit_count` |
| 0x18 | 40 | `circuits[10]` — `circuits.def` indices |
| 0x40 | 40 | `laps[10]` — laps for the used circuits |
| 0x68 | 40 | `opponent_cars[10]` — car indices |
| 0x90 | 40 | `opponent_names[10]` — text database ids |

Only the first `circuit_count` circuits and the first `count` opponents are
used; the rest of each array is 0.

## Shipped records

7 records, 1288 bytes.  `count` is 7 everywhere; `difficulty` is 0 except
the last record (1); `car_classes` is one bit 0x1, 0x2, 0x4, 0x8, 0x10,
0x20 and 0x40 in order.

| # | Name text | Classes | Bonus car | Circuits | Laps | Opponent cars |
| ---: | ---: | ---: | ---: | --- | --- | --- |
| 0 | 430 | 0x1 | 0 | 1, 8, 3 | 3, 3, 3 | 6, 3, 7, 8, 12, 14, 13 |
| 1 | 431 | 0x2 | 45 | 5, 6, 8 | 3, 3, 3 | 15, 17, 19, 20, 21, 22, 18 |
| 2 | 432 | 0x4 | 59 | 3, 5, 7 | 3, 3, 3 | 24, 25, 37, 37, 26, 27, 28 |
| 3 | 433 | 0x8 | 43 | 1, 6, 9 | 4, 3, 3 | 39, 30, 31, 51, 52, 32, 33 |
| 4 | 434 | 0x10 | 41 | 4, 5, 7 | 3, 3, 3 | 34, 34, 29, 29, 35, 35, 38 |
| 5 | 435 | 0x20 | 46 | 0 | 5 | 44, 44, 45, 45, 43, 59, 59 |
| 6 | 446 | 0x40 | 60 | 2, 10, 4 | 5, 5, 1 | 42, 40, 36, 46, 41, 42, 46 |

The opponent name text ids are 1..10 in the first, third and fifth records,
and 0, 11, 12, 13, 1..6 in the others.

## Validation

- 1288 bytes = 7 × 0xB8, all records decode.
- Kaitai and `championship.bt` read every field; the arrays' unused slots
  are 0.
