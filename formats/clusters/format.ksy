meta:
  id: mafia_clusters
  title: Mafia AI check segments
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: seg
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  AI check segments.  Magic "AISEG-V1.0-JIPO" or "AISEG-V1.1-JIPO";
  byte 9 is the version digit.  Each segment has a data block selected
  by flags & 0xF and up to fifteen specials selected by 4-bit fields
  in flags.

seq:
  - id: magic
    type: str
    size: 16
    encoding: ASCII
  - id: num_segments
    type: u4
  - id: segments
    type: segment
    repeat: expr
    repeat-expr: num_segments

instances:
  version_digit:
    value: magic.substring(9, 10)
    doc: "0 or 1"

types:
  vector3:
    seq:
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4

  segment:
    seq:
      - id: flags
        type: u4
      - id: unknown_20
        type: s4
      - id: pos
        type: vector3
      - id: count
        type: u4
      - id: indices
        type: u4
        repeat: expr
        repeat-expr: count
      - id: data
        type:
          switch-on: flags & 0xF
          cases:
            0: empty
            1: data1
            2: data2
            4: data4
            _: raw
      - id: special_0
        type:
          switch-on: (flags >> 4) & 0xF
          cases: {0: empty, 1: special1, 2: special2, 4: special4, 8: special8, _: raw}
        if: (flags >> 28) > 0
      - id: special_1
        type:
          switch-on: (flags >> 8) & 0xF
          cases: {0: empty, 1: special1, 2: special2, 4: special4, 8: special8, _: raw}
        if: (flags >> 28) > 1
      - id: special_2
        type:
          switch-on: (flags >> 12) & 0xF
          cases: {0: empty, 1: special1, 2: special2, 4: special4, 8: special8, _: raw}
        if: (flags >> 28) > 2
      - id: special_3
        type:
          switch-on: (flags >> 16) & 0xF
          cases: {0: empty, 1: special1, 2: special2, 4: special4, 8: special8, _: raw}
        if: (flags >> 28) > 3
      - id: special_4
        type:
          switch-on: (flags >> 20) & 0xF
          cases: {0: empty, 1: special1, 2: special2, 4: special4, 8: special8, _: raw}
        if: (flags >> 28) > 4
      - id: special_5
        type:
          switch-on: (flags >> 24) & 0xF
          cases: {0: empty, 1: special1, 2: special2, 4: special4, 8: special8, _: raw}
        if: (flags >> 28) > 5
  empty:
    seq:
      - id: dummy
        size: 0

  raw:
    seq:
      - id: data
        size-eos: true

  data1:
    seq:
      - id: a
        type: vector3
      - id: b
        type: vector3
      - id: c
        type: vector3
      - id: unknown_24
        type: s4

  data2:
    seq:
      - id: a
        type: vector3
      - id: b
        type: vector3
      - id: c
        type: vector3
      - id: d
        type: vector3
      - id: unknown_30
        type: s4

  data4:
    seq:
      - id: a
        type: vector3
      - id: unknown_c
        type: s4

  special1:
    seq:
      - id: pos
        type: vector3
      - id: actor_name
        type: str
        size: 32
        encoding: ASCII
      - id: actor_ptr
        type: u4
      - id: radius
        type: f4
      - id: unknown_34
        type: s4

  special2:
    seq:
      - id: pos
        type: vector3
      - id: unknown_c
        type: f4
        repeat: expr
        repeat-expr: 6
      - id: radius
        type: f4
      - id: unknown_28
        type: f4
      - id: unknown_2c
        type: s4
      - id: unknown_30
        type: u4
        if: _root.version_digit == "1"
      - id: unknown_34
        type: u4
        if: _root.version_digit == "1"

  special4:
    seq:
      - id: pos
        type: vector3
      - id: unknown_c
        type: s4
      - id: radius
        type: f4
      - id: unknown_14
        type: s4

  special8:
    seq:
      - id: pos
        type: vector3
      - id: unknown_c
        type: u1
        repeat: expr
        repeat-expr: 24
      - id: radius
        type: f4
      - id: unknown_28
        type: s4
