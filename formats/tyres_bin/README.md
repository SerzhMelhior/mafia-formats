# Tyre table (`tyres.bin`)

Status: **verified**.

`tables\tyres.bin` holds the tyre definitions.  `C_car::LoadTyres` accepts
version 1 and reads them into `S_TYRE`/`S_SRFC`; `ConvertTyres` scales the
curves.

Sources:

- 010: `tyres.bin.bt`
- behaviour: `marvis-re:game/vehicles/C_car.cpp` (`C_car::LoadTyres`,
  `C_car::ConvertTyres`), `marvis-re:game/vehicles/C_car.h` (`S_TSRFC`,
  `S_TSRFC_CURVE`), `marvis-re:game/vehicles/C_Vehicle.h` (`S_TYRE`,
  `S_SRFC`)

## Layout

```text
u32 version;              // 1
u32 num_tyres;            // 4
tyre[num_tyres]:
  u32 size_field;         // 3736, skipped by the game
  char name[32];
  u32 id;
  u32 num_surfaces;
  surface[num_surfaces]:
    u32 material;         // materialList index
    u32 size;             // 0x4C
    u8 data[size];
```

A surface's data is two `S_TSRFC_CURVE` records (nine floats each, 0x24) and
four extra bytes.  `ConvertTyres` copies the first 0x48 bytes into the game's
`S_SRFC` curves: `grip_max * 1000`, `angle * pi / 180`, the skid/spin values,
the min/max long/lat grips and the rolling friction.

## Shipped table

14968 bytes, 4 tyres:

| # | Name | id | Surfaces |
| ---: | --- | ---: | ---: |
| 0 | michellin | 42 | 44 |
| 1 | Normal | 18468 | 44 |
| 2 | Racing | 6335 | 44 |
| 3 | Semi racing | 26501 | 44 |

The surfaces cover material ids 0..43; the data size is 0x4C for every one.

`tables\tyres.dat` is a different, 244-byte editor table (the `car_table`
container, version 11); the game does not read it.

## Validation

- 14968 bytes consume exactly: 8 + 4 × (4 + 32 + 4 + 4 + 44 × (8 + 76)).
- The Kaitai spec and `tyres.bin.bt` read every tyre and surface.
