meta:
  id: mafia_mnu
  title: Mafia runtime menu
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: mnu
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Header "Menu", version 1, item count, unknown.  Each item is 32 bytes.

seq:
  - id: magic
    type: str
    size: 4
    encoding: ASCII
  - id: version
    type: u4
  - id: count
    type: u4
  - id: unknown
    type: u4
  - id: items
    type: item
    repeat: expr
    repeat-expr: count

types:
  item:
    seq:
      - id: id
        type: u4
      - id: type
        type: u4
        doc: four-character code, little-endian numeric value
      - id: x
        type: f4
      - id: y
        type: f4
      - id: sx
        type: f4
      - id: sy
        type: f4
      - id: text_id
        type: u4
      - id: flags
        type: u4
