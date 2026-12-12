meta:
  id: mafia_tyres_bin
  title: Mafia tyre table
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: bin
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\tyres.bin, read by C_car::LoadTyres (version 1).  Each tyre has a
  skipped dword, a 32-byte name, an id and a surface count; each surface
  has a material, a data size and two 0x24-byte grip curves (nine floats
  each).  The shipped file has 4 tyres, 44 surfaces each, data size 0x4C
  (0x48 of curves and four extra bytes).
seq:
  - id: version
    type: u4
  - id: num_tyres
    type: u4
  - id: tyres
    type: tyre
    repeat: expr
    repeat-expr: num_tyres

types:
  curve:
    seq:
      - id: grip_max
        type: f4
      - id: angle
        type: f4
      - id: skid_factor
        type: f4
      - id: spin_speed
        type: f4
      - id: min_1
        type: f4
      - id: max_1
        type: f4
      - id: min_2
        type: f4
      - id: max_2
        type: f4
      - id: rolling_friction
        type: f4

  surface:
    seq:
      - id: material
        type: u4
      - id: size
        type: u4
      - id: curve
        type: curve
        repeat: expr
        repeat-expr: 2
      - id: extra
        size: size - 72

  tyre:
    seq:
      - id: size_field
        type: u4
      - id: name
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0
      - id: id
        type: u4
      - id: num_surfaces
        type: u4
      - id: surfaces
        type: surface
        repeat: expr
        repeat-expr: num_surfaces
