meta:
  id: mafia_zidle_tbl
  title: Mafia editor object table
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: tbl
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\zidle01.tbl, an editor artifact (no game binary references it).
  It is the editor-table family of car_table.dat but without the leading
  sizeMinus4 and with an end marker and a data block:

    u32 magic;         // 0x14448408
    u32 count;         // 1
    u16 version;       // 17
    u16 marker;        // 0xCCCC
    u32 record_count;  // 5
    u32 data_size;     // 17
    u32 reserved;
    u32 unknown_1c;
    u16 unknown_20;
    u16 unknown_22;
    u16 unknown_24;
    record[record_count - 1]; // 12 bytes: type, id, index, value1, value2
    u16 end_marker;    // 3
    u8 data[data_size]; // four floats (40, 0.2, 0.6, 8) and a zero
seq:
  - id: magic
    type: u4
  - id: count
    type: u4
  - id: version
    type: u2
  - id: marker
    type: u2
  - id: record_count
    type: u4
  - id: data_size
    type: u4
  - id: reserved
    type: u4
  - id: unknown_1c
    type: u4
  - id: unknown_20
    type: u2
  - id: unknown_22
    type: u2
  - id: unknown_24
    type: u2
  - id: records
    type: record
    repeat: expr
    repeat-expr: record_count - 1
  - id: end_marker
    type: u2
  - id: data
    size: data_size

types:
  record:
    seq:
      - id: type
        type: u2
      - id: id
        type: u2
      - id: index
        type: u4
      - id: value_1
        type: u2
      - id: value_2
        type: u2
