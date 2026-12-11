# AI check segments

Status: **verified**.

`clusters.seg` holds AI check segments (PS2 `check_seg`). Magic
`AISEG-V1.0-JIPO` or `AISEG-V1.1-JIPO`; the engine reads **only V1.1**, and
all 34 shipped files are V1.1.

## Segment

| Offset | Field | Notes |
|---:|---|---|
| 0x00 | `flags` | low 4 bits data type, next 4 bits per special, top 4 special count |
| 0x04 | `radius` | 2.7–9.2 m; `0xCDCDCDCD` for a free slot |
| 0x08 | `pos` | x, y, z |
| 0x14 | `count` | number of web-node indexes |
| 0x18 | `indices[count]` | sorted; `existIndex` binary-searches them |
| … | `data` | type 0 none, 1/2/4 below |
| … | `specials` | type 1 actor, 2 corner, 4, 8 |

Data types 1/2/4 and specials 1/2 are fully decoded. Types 4/8 specials
do not occur in any shipped file; their layouts are in `clusters.bt`.

## Shipped-data check

All 34 files parse exactly to EOF: 7134 segments; data types 0 (1471),
1 (1334), 2 (1779), 4 (2550); specials type 1 (467) and type 2 (2960).

Sources:

- `clusters.bt`
- `marvis-re: game/ai/jp_ai_segments.h`, `jp_ai_segments.cpp`
