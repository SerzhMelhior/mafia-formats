# Voices (`voices.def`)

Status: **verified**.

`tables\voices.def` holds the humans' voices.  `LoadMaterialsFromBin` reads
the whole file and computes `numOfGameVoices = size / sizeof(S_voice_def)`
= 214.

Sources:

- 010: `voices.bt`
- behaviour: `marvis-re:game/g_material.h` (`S_voice_def`),
  `marvis-re:game/g_material.cpp` (`LoadMaterialsFromBin`)

## Record

Fixed 0xA4 bytes:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 4 | `priority` — a higher one interrupts the voice |
| 0x04 | 160 | `sounds[40]` — wave numbers (`%08lu.wav`), 0 for none |

Each `sounds` index is a `C_human::voice_type`; `S_voice_def` entry `id - 2`
is used by `C_human::NewScream`, so the first two entries are not voices.

## Shipped table

214 records (35096 bytes).  Priorities are 0, 30, 35, 40, 45, 50, 55, 60,
70, 71..76, 79, 80, 85, 90, 95 and 96; the first records have 20 non-zero
wave numbers.

## Validation

- 35096 = 214 × 0xA4; all records decode.
- The Kaitai spec and `voices.bt` expose the priority and all 40 sounds.
