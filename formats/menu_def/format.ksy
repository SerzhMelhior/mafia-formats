meta:
  id: mafia_menu_def
  title: Mafia menu.def
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  36-byte header and 36-byte controls repeated to EOF.

seq:
  - id: version
    type: u4
  - id: magic
    type: str
    size: 4
    encoding: ASCII
  - id: reserved
    type: u1
    repeat: expr
    repeat-expr: 28
  - id: controls
    type: control
    repeat: eos

types:
  control:
    seq:
      - id: id
        type: u4
      - id: type
        type: str
        size: 4
        encoding: ASCII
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
      - id: text_color
        type: u4
      - id: bg_color
        type: u4
