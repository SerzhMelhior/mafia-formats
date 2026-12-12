# Car encyclopedia table

Status: **verified**.

`tables\carcyclopedia.def` supplies `GM_Carcyclopedia` — the car list, the
colour variants and the description of each car.  `G_CarDatabase::LoadDetails`
reads the whole file and computes `num_details = size / sizeof(S_car_details)`;
the car's record is the same index as in `tables\carindex.def`.

Sources:

- 010: `carcyclopedia.bt`
- behaviour: `marvis-re:game/ui/g_loadsave.cpp` (`G_CarDatabase::LoadDetails`,
  `GetCarSecondName`, `GetCarMaxColor`, `GetCarsByCarcyclopediaMask`),
  `marvis-re:game/ui/g_loadsave.h` (`S_car_details`, `S_car_index`)
- archive order: `marvis-re:game/Main.cpp` (`E_ARCHIVE`, `dta_names`)

## Two shipped layouts

Both are headerless arrays of `S_car_details`, 83 records each, but the
record size differs by one field:

| File | Record | Size | `S_car_index` | Source |
| --- | ---: | ---: | --- | --- |
| `carcyclopedia.def` (Unpacked) | 0xC8 | 16600 | no `segment_id` | `aa.dta` |
| `carcyclopedia.ver` | 0xCC | 16932 | with `segment_id` | `a8.dta` |

`InitSystem` opens `a8.dta` first, and `dtaOpen` takes the first archive that
has the name, so the retail game reads **a8.dta's 0xCC file**.  The Unpacked
`.def` is the older copy from `aa.dta`; the extractor kept the second
`carcyclopedia.def` as `.ver`.  A loose override must use the 0xCC width,
because the game's `sizeof(S_car_details)` is 0xCC.

The first 0xA4 (old) or 0xA8 (new) bytes of every record are byte-identical
to the same index of `carindex.def` / `carindex.ver`, so the two tables agree.

## Record

| Old | New | Size | Field |
| ---: | ---: | ---: | --- |
| 0x00 | 0x00 | 32 | `id` — `"fordttud"` |
| 0x20 | 0x20 | 32 | `wreck_model` — `"fordTrun.I3D"` |
| 0x40 | 0x40 | 32 | `shadow_model` — `"fordTrunS.i3d"` |
| 0x60 | 0x60 | 32 | `name` — `"Bolt Ace Tudor"` |
| 0x80 | 0x80 | 4 | `manufacturer` — bit per manufacturer |
| 0x84 | 0x84 | 4 | `race_cars` — race models this car enables |
| 0x88 | 0x88 | 4 | `car_class` — class mask |
| 0x8C | 0x8C | 4 | `steal_mask` — letters' bits for `EnableSteal` |
| 0x90 | 0x90 | 4 | `steal_time` — milliseconds |
| 0x94 | 0x94 | 4 | `unknown_94` — 0 |
| 0x98 | 0x98 | 4 | `civil_mask` — player civilian models that may drive it |
| 0x9C | 0x9C | 4 | `doors` — 1 open car, 2 coupe/tudor, 4 fordor |
| 0xA0 | 0xA0 | 4 | `freeride_mask` — `IsEnabledForFreeride` bits |
| — | 0xA4 | 4 | `segment_id` — PS2's `GetSegmentIdFromCarIdG` |
| 0xA4 | 0xA8 | 4 | `num_colors` — variants, 1..5 |
| 0xA8 | 0xAC | 4 | `unknown_ac` — 3 |
| 0xAC | 0xB0 | 4 | `carcyclopedia_mask` |
| 0xB0 | 0xB4 | 20 | `color_names[5]` — text database ids |
| 0xC4 | 0xC8 | 4 | `text_id` — description, text database |
| 0xC8 | 0xCC | | record size |

`car_class` uses the high bit 0x02000000 plus class bits: 1, 2, 4, 8, 0x10,
0x20, 0x40, 0x80; 28 special vehicles (ambulance, fire, hearse, ...) use
0x02040000.  `doors` is 1 on the five open cars (Bugatti, Miller, Duesenberg,
Alfa, Ford Hot Rod), 2 on 55 and 4 on 21.

## Colors and description

`num_colors` counts variant 0 and the alternatives.  `GetCarSecondName` maps
variant 0 and variants above 4 to `color_names[0]`, and variants 1..4 to
`color_names[1..4]`; `GetCarMaxColor` returns `num_colors - 1`.

`text_id` is the description in the text database, 6000..6074.  The 81 cars
use 75 distinct ids: six tuned/taxi variants reuse the base model's text
(`6021 blackha/black`, `6031 buicou/buigang`, `6040 phantom/phantomtaxi`,
`6041 deusejco/lowgas`, `6059 thunderbird/tbirdold`,
`6065 fordapick/fordapicktaxi`).  Colour names are 3800..3813.

## `carcyclopedia_mask`

`GetCarsByCarcyclopediaMask` lists every record whose mask shares a bit with
`FreerideGetEnabledCars() | CARC_ALWAYS`:

- bit 25 (`0x02000000`, `CARC_ALWAYS`) — always shown: 56 cars;
- bit 0..19 (`0x1`..`0x80000`, letters A..T) — unlocked by the free ride:
  19 cars;
- 0 — hidden: the two dummy records and six traffic-only models
  (`trucka`, `truckb`, `TruckBx`, `buigang`, `black`, `lowgas`).

## Table contents

All 83 records exist in both files:

- record 0 — dummy, `id`/`name` `"-"`, all numbers 0;
- records 1..81 — the 81 cars;
- record 82 — empty terminator.

`num_colors` distribution over the 81 cars: 1 colour — 41, 2 — 13, 3 — 9,
4 — 12, 5 — 6.  `unknown_ac` is 3 on every car and 0 on the two dummies;
`segment_id` (new layout) is 0 on the dummies, 1..43 on the cars.

## Kaitai

The spec selects the layout from the file size (`16932 % 204 == 0`; the old
16600 leaves 76) and then reads records until the end.  It decodes both files
exactly (83 records each).  `carcyclopedia.bt` does the same with 010's
`FileSize()` check.

## Validation

- `carcyclopedia.def`: 16600 bytes, 83 × 0xC8, all records decode.
- `carcyclopedia.ver`: 16932 bytes, 83 × 0xCC, all records decode.
- The `S_car_index` part of every record equals the matching
  `carindex.def`/`carindex.ver` record (0 mismatches).
- The file names and the 0xCC/0xC8 pair are confirmed against `a8.dta` and
  `aa.dta` (`tools/dta.js`).
