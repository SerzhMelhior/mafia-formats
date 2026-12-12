# Items and weapons (`predmety.def`)

Status: **verified**.

`tables\predmety.def` is the game's item table (the editor's "items").
`LoadMaterialsFromBin` reads the whole file and computes
`numOfGameItems = size / sizeof(S_item_def)` = 35.

Sources:

- 010: `predmety.bt`
- behaviour: `marvis-re:game/g_material.h` (`S_item_def`,
  `S_fire_action`), `marvis-re:game/g_material.cpp`
  (`LoadMaterialsFromBin`)

## Record

Fixed 0xBC bytes:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 32 | `name` — item name (`Prazdne ruce`, `Colt 1911`, ...) |
| 0x20 | 4 | `flags` — `ITEMF_*` |
| 0x24 | 40 | `model` — the weapon's `.i3d` |
| 0x4C | 4 | `gun_anim` — reload animation number |
| 0x50 | 4 | `fire_anim` — fire animation number |
| 0x54 | 4 | `sound` — sound table id |
| 0x58 | 4 | `reload_sound` |
| 0x5C | 4 | `kind` — `WEAPON_KIND_*` |
| 0x60 | 4 | `ammo_max` |
| 0x64 | 4 | `spare_max` |
| 0x68 | 4 | `unknown_68` — 0 or 253.0 |
| 0x6C | 4 | `min_range` |
| 0x70 | 4 | `best_range` |
| 0x74 | 4 | `range` |
| 0x78 | 4 | `power` |
| 0x7C | 4 | `unknown_7c` — 0 or 200.0 |
| 0x80 | 4 | `unknown_80` — 0 or 200.0 |
| 0x84 | 4 | `recoil` |
| 0x88 | 4 | `accuracy` |
| 0x8C | 48 | `fire[6]` — `action` s4, `time` u2, 2 padding bytes |

`name` is Windows-1250 (item 31's name is `…`); `model` is ASCII.

## Fire steps

`S_fire_action` is 8 bytes: `action` (`FIRE_ACTION_END` 3, `RELOAD` 1,
`CARTRIDGE` 2, `RESTART` 4), `time` in milliseconds and two zero padding
bytes.  Actions 0..4 occur; times are 0..4200 ms.

## Shipped table

35 records (6580 bytes):

- 0 `Prazdne ruce` (empty hands), 1 `Special Action (nesahat!!!)`, 2
  `Knuckleduster`, 3 `Knife`, 4 `Baseball Bat`, 5 `Molotov cocktail`, 6
  `Colt Detective Special`, ... 34 `Pump shotgun no sound`;
- item 31's name is the ellipsis `…`;
- `unknown_68` is 253.0 for the firearms, `unknown_7c`/`unknown_80` are
  200.0 only in item 31;
- the root `tables\predmety.def` is a different 6580-byte localisation of
  the same 35 records.

## Validation

- Both files are 6580 = 35 × 0xBC; all records decode.
- The Kaitai spec and `predmety.bt` expose every field.
