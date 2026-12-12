# Car level table (`vehicles.bin`)

Status: **verified**.

`tables\vehicles.bin` holds each car's tuning levels.  `C_car::LoadLevelTables`
accepts version 1, reads the car whose name matches the model and skips the
others; each level is an `STCars` structure.

Sources:

- 010: `vehicles.bin.bt`
- behaviour: `marvis-re:game/vehicles/C_car.cpp` (`C_car::LoadLevelTables`),
  `marvis-re:game/vehicles/C_car.h` (`STCars`)

## Layout

```text
u32 version;              // 1
u32 num_cars;             // 89
car[num_cars]:
  u32 car_size;           // 32 + 4 + sum(4 + level.size)
  char name[32];          // "alfa8C"
  u32 num_levels;
  level[num_levels]:
    u32 size;
    u8 data[size];        // STCars
```

The game computes `car_size - 32` to skip a non-matching car after its name.
`ReadSaveStruct` turns each level's `STCars` into the car's init values and
the tuning level.

## Shipped table

455635 bytes, 89 cars.  Most have one level; cars such as `blackha` have two.
The level data is 0x1121 bytes: `STCars` plus the four `0xCD` filler bytes
(see `formats/chg/README.md` for the full STCars layout).

`tables\vehicles.dat` is the editor's 3856-byte table (the `car_table`
container, version 10, 83 cars, 319 records), not this file.  `car_table.dat`
is a leftover copy of it.

## Validation

- 455635 bytes consume exactly; every `car_size` equals
  `32 + 4 + sum(4 + level.size)`.
- The Kaitai spec and `vehicles.bin.bt` read every car and level; the level
  bytes are kept raw.
