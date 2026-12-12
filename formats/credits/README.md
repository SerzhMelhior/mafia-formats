# Credits (`credits.def`)

Status: **verified**.

`tables\credits.def` is the scrolled credits list.
`G_LoadSaveClass::ExecuteCredits` reads the whole file, computes
`g_numOfCredits = size / sizeof(G_CreditsStruct)`, loads the credits font
(`LoadFont(true, 0)`, always the Czech `_lat` one) and scrolls the lines.

Sources:

- 010: `credits.bt`
- behaviour: `marvis-re:game/ui/g_loadsave.cpp` (`G_CreditsStruct`,
  `ParseCredits`, `RenderOneCredit`, `ExecuteCredits`)

## Record

Fixed 0x8C bytes:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 4 | `type` — `CREDIT_*`, an ASCII letter in the low byte |
| 0x04 | 4 | `y` — 0 in the file; `ParseCredits` overwrites it |
| 0x08 | 4 | `title_text_id` — text database id (a pointer in memory) |
| 0x0C | 64 | `text` — the first column |
| 0x4C | 64 | `text2` — the second column |

`ParseCredits` replaces `title` with the text database's string for the id
and gives every line its `y`, starting at 600 and adding a per-type step.

## Types

| Type | Letter | Layout | Step |
| --- | --- | --- | ---: |
| `CREDIT_HEADING` | `A` | title, 30 high, centered | 60 |
| `CREDIT_ROLE` | `B` (any other) | role right, actor left, 25 | 25 |
| `CREDIT_TITLE_NAME` | `C` | title, name under it, 25 | 80 |
| `CREDIT_TITLE_BESIDE` | `D` | title right, name left, 20 | 25 |
| `CREDIT_TWO_NAMES` | `E` | two names, each half, 20 | 20 |
| `CREDIT_TITLE` | `F` | title, 20, centered | 20 |
| `CREDIT_NAME` | `G` | name, 20, centered | 25 |
| `CREDIT_HEADING_LINE` | `H` | title on the line, 30 (PC only) | 30 |

Any other letter falls into the default (role/actor) case.

## Shipped files

Two tables are present:

- `Unpacked\tables\credits.def` — 32760 bytes, 234 records, 234-line
  original credits.  Types: C=15, H=12, B=55, D=117, G=24, F=11.  The
  text fields are Windows-1250 (Czech names such as `LUKÁŠ KUŘE`,
  `TOMÁŠ HŘEBÍČEK`).
- `tables\credits.def` at the game root — 5040 bytes, 36 records, a Russian
  localisation table with ASCII names (`OCB studio`, `Serzh Melhior`,
  ...).  Types: A=1, G=8, C=2, D=25.

The game prefers the loose file, so a localised install shows the 36-line
table.  `y` is 0 in both files.

## Validation

- 32760 = 234 × 0x8C and 5040 = 36 × 0x8C; both parse exactly.
- Every type letter is in `A`..`H`; `y` is 0 in all records.
- The Kaitai spec decodes the text fields as Windows-1250; the Russian
  file's ASCII names are a subset and decode unchanged.
