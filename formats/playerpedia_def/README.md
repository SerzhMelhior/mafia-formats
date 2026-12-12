# Player encyclopedia (`playerpedia.def`)

Status: **verified** (structure only; confidence: medium).

`tables\playerpedia.def` is an editor table.  No `Game.exe` or `LS3DF.dll`
string references it, and no game reader is known; the format is documented
from the file itself.

Sources:

- 010: `playerpedia.bt`

## Record

The file is 56 records of **0xA68** bytes (149184 total).  Only four 32-byte
strings are non-zero; everything else is zero:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x000 | 4 | `id` — 0 in every record |
| 0x004 | 32 | `name` — the model name (`Alice1.I3D`) |
| 0x024 | 4 | `unknown_24` — 0 |
| 0x028 | 32 | `name2` — the same model name |
| 0x048 | 32 | `nick` — `bleble` or empty |
| 0x068 | 512 | `unknown_68` — zero |
| 0x268 | 32 | `model` — the model name again |
| 0x288 | 2016 | `unknown_288` — zero |

The strings are ASCII; record 0 is a dummy (`none`, `Chyba !!!`), records
1..55 are the character entries (`Alice1.I3D`, `AsisPZ1.I3D`,
`Bclerk01.I3D`, ...).

## Validation

- 149184 = 56 × 0xA68; all records decode.
- A byte scan shows only offsets 0x004..0x04D and 0x268..0x287 are non-zero;
  the two bulk blocks are zero in all 56 records.
- The Kaitai spec and `playerpedia.bt` expose the strings and the raw zero
  blocks.
