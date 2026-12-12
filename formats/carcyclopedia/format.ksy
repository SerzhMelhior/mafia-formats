meta:
  id: mafia_carcyclopedia
  title: Mafia car encyclopedia table
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\carcyclopedia.def / .ver, read by G_CarDatabase::LoadDetails for
  GM_Carcyclopedia.  The file has no header: it is an array of
  S_car_details records, and the game computes
    num_details = size / sizeof(S_car_details).

  Two record layouts are shipped:
    - 0xC8 bytes: S_car_index without segment_id (aa.dta, and the
      Unpacked\tables\carcyclopedia.def copy).
    - 0xCC bytes: S_car_index with segment_id (a8.dta, and
      Unpacked\tables\carcyclopedia.ver).
  InitSystem opens a8.dta first, so the retail game reads the 0xCC file.
  A loose override must use the 0xCC layout, because the game's
  sizeof(S_car_details) is 0xCC.

  The spec selects the layout from the file size: 16932 % 204 == 0 for
  the new file, 16600 % 204 == 76 for the old one.  With the shipped 83
  records this is unambiguous.  The first 0xA4/0xA8 bytes of every record
  are exactly the matching record of tables\carindex.def / carindex.ver.

  Record 0 is a dummy ("-"), records 1..81 are the 81 cars and record 82
  is an empty terminator.

seq:
  - id: records
    type: car_details
    repeat: eos

instances:
  is_new:
    doc: 0xCC layout (segment_id present).
    value: _io.size % 204 == 0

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
    doc: S_car_index, shared with tables\carindex.def.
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

  car_details:
    doc: S_car_details, 0xC8 or 0xCC bytes.
    seq:
      - id: car
        type: car_index
      - id: num_colors
        type: u4
      - id: unknown_ac
        type: u4
      - id: carcyclopedia_mask
        type: u4
      - id: color_names
        type: u4
        repeat: expr
        repeat-expr: 5
      - id: text_id
        type: u4
