# Language table (`lang_<xx>.def`)

Status: **verified**.

`tables\lang_en.def`, `lang_cz.def`, `lang_de.def` and `lang_ru.def` define a
language: its name, its font suffix and the mapping of every text byte to a
glyph slot of the HUD fonts.  `G_IndicatorsClass::LanguageSelect` loads
`lang_<language>.def`; `LoadFont` uses `font_suffix` to pick
`font<n><suffix>.gmf` / `.tga`, and `fontTranstable[font]` points at `chars`.

Sources:

- 010: `lang.def.bt`
- behaviour: `marvis-re:game/ui/g_indicators.h` (`S_language`),
  `marvis-re:game/ui/g_indicators.cpp` (`LanguageSelect`, `LoadFont`,
  `OutText`)

## Record

One fixed 0x238 = 568-byte `S_language`:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 4 | `magic` — `"Lang"` |
| 0x04 | 4 | `language` — two letters, the first in the low byte |
| 0x08 | 32 | `name` — `"English"`, `"Czech"`, `"German"`, `"Russian"` |
| 0x28 | 8 | `font_suffix` — `"_lat"` or `"_cyr"` |
| 0x30 | 4 | `num_chars` — 0x100 |
| 0x34 | 4 | `unknown_34` — 0 |
| 0x38 | 512 | `chars[256]` — text byte → glyph slot |

## `chars`

Each byte of the game text is translated through `chars[byte]`:

- `0` — the font has no glyph; the text engine advances 0.3 of the size;
- `1..0xFF` — a glyph slot of the font;
- `> 0xFF` — an accent composite:
  - high byte `& 0x7F` — the accent's glyph slot;
  - bit 15 — lower the accent by 0.12 of the size;
  - low byte — the base glyph slot (0 for an accent alone).

So `0xC0` (`À`) in English is `0x8411` = accent 4, lowered, over glyph 17
(`A`); Czech `č` is `301` = `0x012D` = accent 1 over glyph 45 (`c`).

## Shipped tables

| File | `language` | Name | Suffix | Nonzero | Composites | Encoding |
| --- | ---: | --- | --- | ---: | ---: | --- |
| `lang_en.def` | `0x6E65` (`en`) | English | `_lat` | 218 | 80 | Windows-1252 |
| `lang_cz.def` | `0x7A63` (`cz`) | Czech | `_lat` | 218 | 80 | Windows-1250 |
| `lang_de.def` | `0x6564` (`de`) | German | `_lat` | 218 | 80 | Windows-1252 |
| `lang_ru.def` | `0x7572` (`ru`) | Russian | `_cyr` | 191 | 0 | Windows-1251 |

`lang_en.def` and `lang_de.def` are byte-identical (the same `chars` table).
`lang_cz.def` differs from them in 34 bytes, all Czech letters: examples
`č` = accent 1 over `c`, `ř` = accent 1 over `r`, `š`/`ž` = accent 1 over
`s`/`z`, `ů` = accent 10 lowered over `u`, `ě` = accent 1 over `e`.

`lang_ru.def` uses no composites:

- space and several punctuation bytes map to 0;
- Latin `A`..`Z` = 1..26, `a`..`z` = 27..52, `0`..`9` = 53..62;
- CP1251 Cyrillic `0xC0`..`0xFF` (`А`..`я`) = 106..169;
- `Ё` (`0xA8`) = 92, but `ё` (`0xB8`) = 0 and some quotes/dashes are 0.

`lang_cz.def` is also loaded for the credits in every language
(`LanguageSelect` reads it into `language_credits`), so the credits always
use the `_lat` font.

## Validation

- All four files are 568 bytes with `magic = "Lang"`, `num_chars = 0x100`
  and `unknown_34 = 0`.
- The loose `tables\lang_ru.def` is byte-identical to the Unpacked copy.
- The Kaitai spec and `lang.def.bt` decode the header and all 256 entries.
- The 5 sample files (four Unpacked plus the loose Russian copy) parse.
