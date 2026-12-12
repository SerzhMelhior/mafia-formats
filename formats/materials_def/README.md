# Surface materials (`materials.def`)

Status: **verified**.

`tables\materials.def` describes the surfaces the scene's materials refer to.
`LoadMaterialsFromBin` reads the whole file and computes
`numOfMaterials = size / sizeof(S_material_def)` = 47.

Sources:

- 010: `materials.bt`
- behaviour: `marvis-re:game/g_material.h` (`S_material_def`),
  `marvis-re:game/g_material.cpp` (`LoadMaterialsFromBin`)

## Record

Fixed 0x170 bytes:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 32 | `name` — the editor's Czech name (`Asfalt`, `Trava`, ...) |
| 0x20 | 4 | `step_sound` — step sound id, 0 for none |
| 0x24 | 4 | `shot_sound` — shot-hit sound id, -1 for none |
| 0x28 | 4 | `cartridge_sound` |
| 0x2C | 4 | `shell_sound` |
| 0x30 | 12 | `strike_sounds[3]` — by the weapon in the right hand |
| 0x3C | 4 | `hole` — track texture / hole model, -1 for none |
| 0x40 | 4 | `particle` — shot-hit effect, -1 for none |
| 0x44 | 196 | `unknown_44` — zero in every record |
| 0x108 | 4 | `friction` |
| 0x10C | 4 | `bounce` |
| 0x110 | 4 | `bump_flat_max` |
| 0x114 | 4 | `bump_flat_min` |
| 0x118 | 4 | `bump_len_max` |
| 0x11C | 4 | `bump_len_min` |
| 0x120 | 4 | `bump_height_max` |
| 0x124 | 4 | `wheel_fast_particle` |
| 0x128 | 4 | `wheel_particle` |
| 0x12C | 4 | `body_particle` |
| 0x130 | 4 | `grenade_sound` — bottle/grenade hit |
| 0x134 | 60 | `unknown_134[15]` — unread ids |

The 15 unread ids are -1, 0 or 233..344 (the source comment's 241..315 is
only part of the range); nothing reads them.

## Shipped table

47 records (17296 bytes):

- record 0 is `Neplatny` (invalid), all sounds -1 and zeros;
- record 1 `Asfalt` (asphalt), record 2 `Dlažba` (pavement), record 3
  `Chodník` (sidewalk), then `Beton`, `Trava`, `Písek/prašná cesta`, ...
- names use Windows-1250; the Kaitai spec decodes them as such.

`unknown_44` is zero in all 47 records.

## Validation

- 17296 = 47 × 0x170; all records decode.
- `unknown_44` zero everywhere; the `unknown_134` values are the expected
  unread sound ids.
- The Kaitai spec and `materials.bt` expose all fields.
