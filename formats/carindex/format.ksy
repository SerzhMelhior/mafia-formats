meta:
  id: mafia_carindex
  title: Mafia car table
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\carindex.def / .ver, read by G_CarDatabase::Init.  The file has
  no header: it is an array of S_car_index records, and the game computes
    num_cars = size / sizeof(S_car_index).

  Two record layouts are shipped:
    - 0xA4 bytes: without segment_id (aa.dta, and the Unpacked\tables\
      carindex.def copy).
    - 0xA8 bytes: with segment_id (a8.dta, and
      Unpacked\tables\carindex.ver).
  InitSystem opens a8.dta first, so the retail game reads the 0xA8 file.
  A loose override must use the 0xA8 layout, because the game's
  sizeof(S_car_index) is 0xA8.

  The spec selects the layout from the file size: 13944 % 168 == 0 for
  the new file, 13612 % 168 == 4 for the old one.  With the shipped 83
  records this is unambiguous.

  Record 0 is a dummy ("-"), records 1..81 are the 81 cars and record 82
  is an empty terminator.  The same records are embedded at the start of
  tables\carcyclopedia.def / carcyclopedia.ver.  The only data value that
  differs between the two shipped files is record 65's manufacturer
  ("lowgas": 0x1000 in the old file, 0 in the new).

seq:
  - id: records
    type: car_index
    repeat: eos

instances:
  is_new:
    doc: 0xA8 layout (segment_id present).
    value: _io.size % 168 == 0

types:
  fixed_ascii_32:
    doc: A 32-byte NUL-padded string; pad-right strips the padding.
    seq:
      - id: text
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0

  car_index:
    doc: S_car_index, 0xA4 or 0xA8 bytes.
    seq:
      - id: id
        type: fixed_ascii_32
      - id: wreck_model
        type: fixed_ascii_32
      - id: shadow_model
        type: fixed_ascii_32
      - id: name
        type: fixed_ascii_32
      - id: manufacturer
        type: u4
      - id: race_cars
        type: u4
      - id: car_class
        type: u4
      - id: steal_mask
        type: u4
      - id: steal_time
        type: u4
      - id: unknown_94
        type: u4
      - id: civil_mask
        type: u4
      - id: doors
        type: u4
      - id: freeride_mask
        type: u4
      - id: segment_id
        type: u4
        if: _root.is_new
