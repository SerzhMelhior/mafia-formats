# Player civilian models (`playerindex.def`)

Status: **verified**.

`tables\playerindex.def` lists the player's civilian models and the mask that
connects them to cars.  `G_CarDatabase::Init` reads the whole file and
computes `num_players = size / sizeof(S_player_index)` = 66.

Sources:

- 010: `playerindex.bt`
- behaviour: `marvis-re:game/ui/g_loadsave.h` (`S_player_index`),
  `marvis-re:game/ui/g_loadsave.cpp` (`G_CarDatabase::Init`,
  `GetPlayerCivilMaskByModel`)

## Record

Fixed 0x24 bytes:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 32 | `model` — the `.i3d` file (`civil02.i3d`) |
| 0x20 | 4 | `flags` — the player's civil bit mask |

`GetPlayerCivilMaskByModel` returns `flags`; `C_person_traffic` ANDs it with
a car's `civil_mask` (from `carindex.def`) to decide whether that player model
may drive the parked car.

## Shipped table

66 records.  The model names run `civil02.i3d`, `civil03.i3d`, ...; the flags
distribution is:

| Flags | Records |
| ---: | ---: |
| 0x1 | 16 |
| 0x2 | 6 |
| 0x4 | 11 |
| 0x6 | 5 |
| 0x8 | 1 |
| 0xC | 9 |
| 0x10 | 3 |
| 0x12 | 6 |
| 0x20 | 2 |
| 0x40 | 1 |
| 0x20000 | 6 |

## Validation

- 2376 = 66 × 0x24; all records decode.
- The Kaitai spec and `playerindex.bt` expose every field.
