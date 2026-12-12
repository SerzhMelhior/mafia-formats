meta:
  id: mafia_vehicles_bin
  title: Mafia car level table
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: bin
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\vehicles.bin, read by C_car::LoadLevelTables (version 1).  Each
  car has a size, a 32-byte name and its levels; each level has a size and
  an STCars structure.  car_size = 32 + 4 + sum(4 + level.size).  The game
  reads only the car whose name matches its model and skips the rest.

  The level data is the same STCars structure documented in
  formats/chg/README.md; the shipped levels are 0x1121 bytes.  There are 89
  cars, one or two levels each.
seq:
  - id: version
    type: u4
  - id: num_cars
    type: u4
  - id: cars
    type: car
    repeat: expr
    repeat-expr: num_cars

types:
  level:
    seq:
      - id: size
        type: u4
      - id: data
        size: size

  car:
    seq:
      - id: car_size
        type: u4
      - id: name
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0
      - id: num_levels
        type: u4
      - id: levels
        type: level
        repeat: expr
        repeat-expr: num_levels
