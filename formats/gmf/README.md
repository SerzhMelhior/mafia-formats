# HUD font metrics (`.gmf`)

Status: **verified**.

`tables\font<n><suffix>.gmf` holds the metrics of the four HUD fonts.  The
game creates the matching `font<n><suffix>.tga` atlas, then reads the
4124-byte structure into `G_Font`:

```text
G_IndicatorsClass::LoadFont:
  CreateITexture("font%d%s.tga", font, suffix)
  dtaRead(file, &fonts[font], sizeof(fonts[font]))   // 0x101C
  fontTranstable[font] = language->chars
```

Sources:

- 010: `gmf.bt`
- behaviour: `marvis-re:game/ui/g_indicators.cpp` (`LoadFont`, `TextSize`,
  `HledejZlom`, `OutText`), `marvis-re:game/ui/g_indicators.h` (`G_Font`,
  `G_FontChar`, `S_language`)

## Layout

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 4 | `magic` — `"GFnt"` |
| 0x04 | 4 | `unknown_4` — 0 |
| 0x08 | 4 | `height` — character height relative to the text size (1.0) |
| 0x0C | 4 | `width` — width scale relative to the height |
| 0x10 | 4 | `tex_height` — glyph height in the atlas |
| 0x14 | 4 | `spacing` — overlap subtracted after each character |
| 0x18 | 4 | `top` — vertical shift of the text's top (0) |
| 0x1C | 4096 | `chars[256]` — 256 glyphs × 16 bytes |
| 0x101C | | end of the file |

Each `G_FontChar` is four floats:

```text
float u;        // left edge in the atlas, 0..1
float v;        // top edge, 0..1
float u1;       // right edge, 0..1
float width;    // relative to height * width; < .001 = no glyph
```

A glyph is the quad `(u, v)` .. `(u1, v + tex_height)` in the atlas; its
height is always `tex_height`.  The text engine advances
`size * width * char.width - spacing`, and a missing glyph advances
`size * 0.3`.  `size` is `sy * height`, so the five header floats define the
font's size, aspect, row height, tracking and vertical offset.

The shipped atlases are 256×256, 32-bit uncompressed TGA files (262162 bytes)
in `A6.dta`; the UVs are normalised to that size.  `tex_height` is always a
multiple of 1/256.

## Character slots and language files

The 256 slots are not ASCII.  `S_language.chars[0x100]` maps each byte of the
game text to a slot, and `fontTranstable[font]` points at that table.  The
language file also selects the suffix:

| Language file | `font_suffix` | Font file |
| --- | --- | --- |
| `lang_en.def` | `_lat` | `font<n>_lat.gmf` |
| `lang_cz.def` | `_lat` | `font<n>_lat.gmf` |
| `lang_de.def` | `_lat` | `font<n>_lat.gmf` |
| `lang_ru.def` | `_cyr` | `font<n>_cyr.gmf` |

`lang_cz.def` is also loaded for the credits whatever the game language, so
the credits always use `_lat`.  An empty `font_suffix` or a missing
`lang_xx.def` leaves the base `font<n>.gmf` selected.

The base files are an older ASCII/CP1252 layout: they define glyph codes
33..237, including printable ASCII 33..126 (with a few gaps) and a handful of
high punctuation/accents.  `_lat` and `_cyr` are compact 1-based layouts:

- `_lat` — codes 1..114 contiguous;
- `_cyr` — codes 1..183 contiguous.

For example, in `lang_en.def` space is slot 16, `A` is 17, `a` is 43, `0` is
69, `!` is 79; in `lang_ru.def` space is 0, Latin `A` is 1 and the CP1251
Cyrillic bytes `0xC0`.. map from 106 up.

## The twelve shipped files

Every file is 4124 bytes with `magic = "GFnt"`, `unknown_4 = 0`, `height = 1`
and `top = 0`:

| File | width | tex_height | spacing | used glyphs |
| --- | ---: | ---: | ---: | ---: |
| `font0.gmf` | 1 | 28/256 | 0.13 | 100 |
| `font0_lat.gmf` | 1 | 28/256 | 0.13 | 114 |
| `font0_cyr.gmf` | 1 | 22/256 | 0.08 | 183 |
| `font1.gmf` | 1 | 28/256 | 0.22 | 100 |
| `font1_lat.gmf` | 1 | 27/256 | 0.22 | 114 |
| `font1_cyr.gmf` | 0.9 | 20/256 | 0.15 | 183 |
| `font2.gmf` | 1 | 29/256 | 0.25 | 99 |
| `font2_lat.gmf` | 1 | 27/256 | 0.25 | 114 |
| `font2_cyr.gmf` | 0.9 | 20/256 | 0.25 | 183 |
| `font3.gmf` | 1 | 29/256 | 0.13 | 100 |
| `font3_lat.gmf` | 1 | 28/256 | 0.13 | 114 |
| `font3_cyr.gmf` | 1 | 23/256 | 0.04 | 183 |

`font0_lat.gmf` and `font3_lat.gmf` are byte-for-byte identical.  The base
files have 99-100 used slots; `_lat` 114; `_cyr` 183 (the full Latin +
Cyrillic set).

A Russian localization install may also carry loose
`tables\font1_cyr.gmf` / `font2_cyr.gmf` with adjusted spacing and widths
(e.g. `font1_cyr` spacing 0.072 instead of 0.15).  The layout is unchanged;
the localisation only edits the floats.

## Validation

- All 12 shipped files in `Unpacked\tables` (identical to `AA.dta`) parse:
  4124 bytes, `GFnt`, 256 glyphs.
- Used slots: 100/114/183 for `font0`, 100/114/183 for `font1`,
  99/114/183 for `font2`, 100/114/183 for `font3`.
- UVs and `tex_height` correspond to the 256×256 `font<n><suffix>.tga`
  atlases in `A6.dta`.
- A sample run over the install also parses the loose Russian variants
  (`tables\font1_cyr.gmf`, `font2_cyr.gmf`) with the same structure.

## Kaitai

`format.ksy` reads the header and `chars[256]` directly.  It does not
interpret the language mapping or the TGA atlas; it exposes the metrics that
`TextSize` and `OutText` consume.
