# Car particle emitters (`particles.def`)

Status: **verified**.

`tables\particles.def` lists the particle emitters cars use.
`LoadMaterialsFromBin` reads the whole file and computes
`numOfGameParticles = size / sizeof(S_particle_def)` = 23;
`C_car::LoadParticles` turns each record into an `I3D_emitor`.

Sources:

- 010: `particles.bt`
- behaviour: `marvis-re:game/g_material.h` (`S_particle_def`),
  `marvis-re:game/g_material.cpp` (`LoadMaterialsFromBin`)

## Record

Fixed 0xA4 bytes:

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 32 | `name` — the model (`smoke_particle2.I3D`) |
| 0x20 | 4 | `emit_time` |
| 0x24 | 4 | `emit_time_rnd` |
| 0x28 | 4 | `life_time` |
| 0x2C | 4 | `life_time_rnd` |
| 0x30 | 4 | `grow_1` |
| 0x34 | 4 | `grow_2` |
| 0x38 | 4 | `pos_rnd` |
| 0x3C | 4 | `dir_rnd` |
| 0x40 | 4 | `dir_time` |
| 0x44 | 4 | `dir_time_rnd` |
| 0x48 | 4 | `dir_time_stray` |
| 0x4C | 4 | `fade_in` |
| 0x50 | 4 | `fade_out` |
| 0x54 | 12 | `velocity[3]` |
| 0x60 | 12 | `velocity_end[3]` |
| 0x6C | 4 | `flags` — `PP_FLAGS` |
| 0x70 | 4 | `max_particles` |
| 0x74 | 1 | `velocity_world` |
| 0x75 | 1 | `velocity_end_world` |
| 0x76 | 2 | padding — 0 |
| 0x78 | 4 | `unknown_78` — 0 or 1 |
| 0x7C | 4 | `rot_speed_1` |
| 0x80 | 4 | `rot_speed_2` |
| 0x84 | 4 | `scale` |
| 0x88 | 4 | `unknown_88` — 0 or 1 |
| 0x8C | 12 | `color[3]` |
| 0x98 | 12 | `color_end[3]` |

## Shipped table

23 records (3772 bytes):

- record 0 is blank (all zeros);
- `smoke_particle2.I3D`, `prach_particle.I3D`, `trava_particle.I3D`, ...
- `velocity_world` and `velocity_end_world` are both 1 in the named records;
- the padding at 0x76 is 0 everywhere;
- `unknown_78`/`unknown_88` are 0 or 1;
- `flags` is 0x0 (blank row), 0x102 or 0x104.

## Validation

- 3772 = 23 × 0xA4; all records decode.
- The Kaitai spec and `particles.bt` expose all fields.
