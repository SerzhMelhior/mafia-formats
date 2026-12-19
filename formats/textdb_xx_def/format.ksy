meta:
  id: mafia_textdb
  title: Mafia text database
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  String table: uint32 count, uint32 reserved, then count id/offset
  entries.  Offsets are absolute and point into the NUL-terminated
  string heap that follows the entries.

seq:
  - id: num_strings
    type: u4
  - id: reserved
    type: u4
  - id: entries
    type: entry
    repeat: expr
    repeat-expr: num_strings
  - id: heap
    size-eos: true
    doc: NUL-terminated string heap; entry offsets point into it

types:
  entry:
    seq:
      - id: id
        type: u4
      - id: offset
        type: u4
    instances:
      text:
        pos: offset
        type: strz
        encoding: windows-1251
