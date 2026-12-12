meta:
  id: mafia_car_table
  title: Mafia editor car/tyre tables
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: dat
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  38-byte header, then record_count - 1 12-byte car records, then a
  uint16 end marker.  magic 0x14448408, marker 0xCCCC, version 10.
  This is a tool artifact: neither Game.exe nor LS3DF.dll opens
  car_table.dat (LH3DEditor's "Read by" text confirms it).  It is a
  leftover copy of tables\vehicles.dat; 54 of the 72 shipped copies are
  identical.  The fields are decoded structurally; the game does not read
  them, so value_1/value_2 have no game meaning.

seq:
  - id: size_minus4
    type: u4
    doc: FileSize() - 4
  - id: magic
    type: u4
    doc: 0x14448408
  - id: car_count
    type: u4
    doc: 83 for the full table
  - id: version
    type: u2
    doc: 10
  - id: marker
    type: u2
    doc: 0xCCCC
  - id: record_count
    type: u4
    doc: records + 1 (the end marker)
  - id: data_size
    type: u4
    doc: related car data table size
  - id: reserved
    type: u4
    doc: 0
  - id: unknown_1c
    type: u4
    doc: 10 in tested files
  - id: unknown_20
    type: u2
    doc: 0
  - id: unknown_22
    type: u2
    doc: 1
  - id: unknown_24
    type: u2
    doc: 0
  - id: records
    type: car_record
    repeat: expr
    repeat-expr: record_count - 1
  - id: end_marker
    type: u2
    doc: 0x0003 or 0x0007

types:
  car_record:
    seq:
      - id: type
        type: u2
        doc: 3, 4, 5, 7, 17 or 18
      - id: car_id
        type: u2
        doc: unique in the table, 100..32220
      - id: index
        type: u4
        doc: strictly increasing, starts at 4
      - id: value_1
        type: u2
        doc: tool-specific; usually 1
      - id: value_2
        type: u2
        doc: tool-specific; usually 0
