# Loading screens (`load.def`, `load.ver`)

Status: **verified**.

`tables\load.def` maps a mission folder to its loading screen picture and
name.  `GM_LoadProgress::OnCreate` reads at most `LOAD_DEF_SIZE` = 8000 bytes,
computes `count = read / sizeof(S_load_def)` and uses the entry whose
`mission` matches the current mission.

Sources:

- 010: `load.def.bt`
- behaviour: `marvis-re:game/ui/g_m_func.cpp` (`S_load_def`,
  `GM_LoadProgress::OnCreate`)
- archive order: `marvis-re:game/Main.cpp` (`E_ARCHIVE`, `dta_names`)

## Record

Fixed 0x44 bytes:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 32 | `mission` — the mission folder (`00menu`, `mise01`, ...) |
| 0x20 | 32 | `picture` — the loading screen (`00menu.tga`, `M01.tga`) |
| 0x40 | 4 | `name_id` — the mission name's text database id, 0 for none |

## Shipped variants

Three files are present:

| File | Size | Records | Source |
| --- | ---: | ---: | --- |
| `Unpacked\tables\load.def` | 6732 | 99 | `aa.dta` |
| `Unpacked\tables\load.ver` | 6800 | 100 | `a8.dta` |
| `tables\load.def` (game root) | 7616 | 112 | loose localisation |

`InitSystem` opens `a8.dta` first, so the DTA lookup finds the 100-record
version; the loose root file is read first of all when present, so this
install uses the 112-record localisation.

The 100-record `.ver` differs from the 99-record `.def` in two values and one
extra entry:

- record 21 (`mise07-saliery`) — `name_id` 4058 in `.def`, 4057 in `.ver`;
- record 25 (`mise08-mesto`) — picture `M08a.tga`/name 4059 in `.def`,
  `M08b.tga`/name 4060 in `.ver`;
- `.ver` adds record 99 `mise06-autodrom_mirror` / `load061.tga` / 0.

The first records are `00menu`/`00menu.tga`, `intro`/`intermezzo.tga`,
`mise01`/`M01.tga`.

## Validation

- All three files are multiples of 0x44 and decode completely.
- The Kaitai spec and `load.def.bt` expose every field.
