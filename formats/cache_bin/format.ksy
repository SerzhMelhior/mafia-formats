meta:
  id: mafia_cache_bin
  title: Mafia mission cache
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: bin
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Chunk file.  Every chunk is: uint16 type, uint32 size (including the
  6-byte header), then the body.  Names are not NUL-terminated.

seq:
  - id: root
    type: chunk

types:
  chunk:
    seq:
      - id: type
        type: u2
      - id: size
        type: u4
        doc: includes the 6-byte header
      - id: body
        type:
          switch-on: type
          cases:
            500: cache_root
            1000: cache_block
            2000: cache_model
            _: raw_body
        size: size - 6

  raw_body:
    seq:
      - id: data
        size-eos: true

  vector2:
    seq:
      - id: x
        type: f4
      - id: z
        type: f4

  vector3:
    seq:
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4

  quat_wxyz:
    seq:
      - id: w
        type: f4
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4

  cache_edge:
    seq:
      - id: point
        type: vector2
      - id: dir
        type: vector2

  cache_model:
    seq:
      - id: name_len
        type: s4
      - id: name
        type: str
        size: name_len
        encoding: ASCII
      - id: pos
        type: vector3
      - id: rot
        type: quat_wxyz
      - id: scale
        type: vector3
      - id: reserved_30
        type: u4
        doc: 0xFFFFFFFF in all 156238 shipped models; no code reads it
      - id: visual_scale
        type: vector3
      - id: extra
        size-eos: true
        doc: empty in every shipped model (no extra payload)

  cache_block:
    seq:
      - id: name_len
        type: s4
      - id: name
        type: str
        size: name_len
        encoding: ASCII
      - id: pos
        type: vector2
      - id: radius
        type: f4
      - id: edges
        type: cache_edge
        repeat: expr
        repeat-expr: 4
      - id: models
        type: chunk
        repeat: eos

  cache_root:
    seq:
      - id: version
        type: s4
        doc: 1
      - id: blocks
        type: chunk
        repeat: eos
