# `menu.def`

Status: **verified**.

`tables\menu.def` is the editor's menu layout table.  It is **not** the
runtime menu format: the game reads `tables\menu\<name>.mnu` (format
`mafia.pc.mnu`), whose records are 32-byte `GM_DesignStruct` items.  No
`Game.exe` string references `menu.def`; this file has its own 36-byte
header and 36-byte controls.

Sources:

- 010: `menu.def.bt`
- legacy template: `../../menu.def.bt`
- comparison: `marvis-re:game/ui/g_menu.h` (`GM_DesignStruct`) and
  `game/ui/g_menu.cpp` (`GM_Menu::CreateCompsByDef`)

## Header (36 bytes)

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 4 | `version` — 4 in the shipped file |
| 0x04 | 4 | `magic` — the bytes `"srev"`; read backwards as `"vers"` |
| 0x08 | 28 | `reserved` — zero |

## Control (36 bytes, repeated to EOF)

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 4 | `id` |
| 0x04 | 4 | `type` — four-character code stored little-endian |
| 0x08 | 4 | `x` |
| 0x0C | 4 | `y` |
| 0x10 | 4 | `sx` |
| 0x14 | 4 | `sy` |
| 0x18 | 4 | `text_id` — text database id |
| 0x1C | 4 | `text_color` — palette index or `0xAARRGGBB` |
| 0x20 | 4 | `bg_color` — palette index or `0xAARRGGBB` |

`x`/`y`/`sx`/`sy` are on an 800×600 screen.  The type bytes are reversed in
the file: raw `tniw` = `wint`, `ttub` = `butt`, `tcer` = `rect`, `meti` =
`item`, `pots` = `stop`, etc.  The parser keeps the raw order.

The shipped file is 29124 bytes: 36-byte header + **808 controls**.  The
colors are either palette indices (0, 1, 2, ... 0x3B) or full `0xAARRGGBB`
values (`0xFF000000`, `0xFFFFFFFF`, `0xFFFF0000`, ...).

## Validation

- 29124 = 36 + 808 × 36; all controls decode.
- The header's `version` is 4, the magic bytes are `"srev"` and the 28
  reserved bytes are zero.
- The existing `menu.def.bt` decodes the same table.
