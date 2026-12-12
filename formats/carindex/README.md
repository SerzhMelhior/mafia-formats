# Car table

Status: **verified**.

`tables\carindex.def` is the master car list.  `G_CarDatabase::Init` reads
the whole file and computes `num_cars = size / sizeof(S_car_index)`; every
later lookup by index, model id or name uses this array.  The same records are
embedded at the start of the car encyclopedia table.

Sources:

- 010: `carindex.bt`
- behaviour: `marvis-re:game/ui/g_loadsave.cpp` (`G_CarDatabase::Init`,
  `GetCarName`, `GetCarsByManufacturer`, `GetCarsByClass`, `GetStealTime`,
  `GetCivilMaskByModel`, `IsEnabledForRace`, `IsEnabledForFreeride`,
  `CanSteal`),
  `marvis-re:game/ui/g_loadsave.h` (`S_car_index`, `CAR_INDEX_MASK`,
  `CAR_LEVEL_SHIFT`, `CAR_VARIANT_SHIFT`)
- archive order: `marvis-re:game/Main.cpp` (`E_ARCHIVE`, `dta_names`)

## Two shipped layouts

| File | Record | Size | `segment_id` | Source |
| --- | ---: | ---: | --- | --- |
| `carindex.def` (Unpacked) | 0xA4 | 13612 | no | `aa.dta` |
| `carindex.ver` | 0xA8 | 13944 | yes | `a8.dta` |

`InitSystem` opens `a8.dta` first, and `dtaOpen` takes the first archive that
has the name, so the retail game reads **a8.dta's 0xA8 file**.  The Unpacked
`.def` is the older `aa.dta` copy; the extractor kept the second
`carindex.def` as `.ver`.  A loose override must use the 0xA8 width, because
the game's `sizeof(S_car_index)` is 0xA8.

The only data value that differs between the two files is record 65
(`lowgas`): `manufacturer` is `0x1000` in the old file and `0` in the new one.
All other common bytes are identical.

## Record

| Old | New | Size | Field |
| ---: | ---: | ---: | --- |
| 0x00 | 0x00 | 32 | `id` — `"fordttud"` |
| 0x20 | 0x20 | 32 | `wreck_model` — `"fordTrun.I3D"` |
| 0x40 | 0x40 | 32 | `shadow_model` — `"fordTrunS.i3d"` |
| 0x60 | 0x60 | 32 | `name` — `"Bolt Ace Tudor"` |
| 0x80 | 0x80 | 4 | `manufacturer` — bit per manufacturer |
| 0x84 | 0x84 | 4 | `race_cars` — race-win bits |
| 0x88 | 0x88 | 4 | `car_class` — class mask |
| 0x8C | 0x8C | 4 | `steal_mask` — letters' bits for `EnableSteal` |
| 0x90 | 0x90 | 4 | `steal_time` — milliseconds |
| 0x94 | 0x94 | 4 | `unknown_94` — 0 |
| 0x98 | 0x98 | 4 | `civil_mask` — allowed player civilian models |
| 0x9C | 0x9C | 4 | `doors` — 1 open car, 2 coupe/tudor, 4 fordor |
| 0xA0 | 0xA0 | 4 | `freeride_mask` — free-ride letter bits |
| — | 0xA4 | 4 | `segment_id` — PS2's `GetSegmentIdFromCarIdG` |
| 0xA4 | 0xA8 | | record size |

A car descriptor packs `index` in the low 16 bits, `level` in 16..23 and
`variant` in 24..31 (`CAR_INDEX_MASK`, `CAR_LEVEL_SHIFT`,
`CAR_VARIANT_SHIFT`).

## Field values

- `manufacturer` — one bit per maker, `0x1`..`0x20000` (18 makers); 0 on
  `lowgas` in the new file.
- `race_cars` — bits `0x1`..`0x1000000`; `RaceCarsAddWin` ORs the car's bits
  into the profile after a win; `IsEnabledForRace` tests them.
- `car_class` — high bit `0x02000000` plus class bits `0x1`..`0x80`; the 28
  special vehicles (ambulance, fire, hearse, police, trucks) use
  `0x02040000`.
- `steal_mask` — `0` on 16 mission cars (not stealable), letter bits
  `0x1`..`0x1000000` otherwise, plus bit 31 (`0x80000000`) on five cars
  (phantom, bugatti, miller, duesenberg, alfa8c).
- `steal_time` — `10` ms on the 16 non-stealable cars, 1000..8500 ms on the
  rest; `STEAL_TIME_DEFAULT` is 15000 for an unknown model.
- `unknown_94` — 0 in all 83 records.
- `civil_mask` — player civilian models that may drive the car when it is
  parked: `0`, `0x4`, `0x6`, `0x8`, `0xC`, `0x10`, `0x14`, `0x1E`, `0x20`,
  `0x40`.
- `doors` — 1 on the five open cars (bugatti, miller, duesenberg, alfa,
  fordhot), 2 on 55, 4 on 21.
- `freeride_mask` — bit 25 (`0x02000000`, `FREERIDE_CARS_Z`) on 57 cars,
  one letter bit (`0x1`..`0x80000`) on 23, `0` on `lowgas`.
- `segment_id` (new layout) — 1..43 on the cars, 0 on the dummies; models of
  one family share it (e.g. 1 for the six Bolt Ace Tudors).

## Table contents

83 records:

- record 0 — dummy, `id`/`name` `"-"`, all numbers 0;
- records 1..81 — the 81 cars;
- record 82 — empty terminator.

The first 0xA4 (old) or 0xA8 (new) bytes of every record are identical to the
matching record of `carcyclopedia.def` / `carcyclopedia.ver` (0 mismatches),
so `num_cars` and `num_details` agree at 83.

## Kaitai

The spec selects the layout from the file size (`13944 % 168 == 0`; the old
13612 leaves 4) and reads records until the end.  It decodes both files
exactly (83 records each).  `carindex.bt` does the same with 010's
`FileSize()` check.

## Validation

- `carindex.def`: 13612 bytes, 83 × 0xA4, all records decode.
- `carindex.ver`: 13944 bytes, 83 × 0xA8, all records decode.
- Comparing the common 0xA4 bytes of the two files: one dword differs,
  `lowgas`'s manufacturer (`0x1000` → `0`).
- The embedded copy in both carcyclopedia files matches this table at every
  index.
- File names and the 0xA4/0xA8 pair are confirmed against `aa.dta` and
  `a8.dta` (`tools/dta.js`).
