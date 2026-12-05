meta:
  id: mafia_chg
  title: Mafia cutscene/difficulty
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: chg
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Cutscene/difficulty file: u16 fileSign, u32 fileSize, then blocks.
  Block size includes the 6-byte header.  Known blocks are decoded;
  unknown payloads are kept raw.

seq:
  - id: file_sign
    type: u2
  - id: file_size
    type: u4
  - id: blocks
    type: block
    repeat: until
    repeat-until: _io.pos >= file_size
  - id: appendix
    size-eos: true

types:
  chg_string:
    seq:
      - id: length
        type: u4
      - id: text
        type: str
        size: length
        encoding: ASCII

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

  object_head:
    seq:
      - id: position
        type: vector3
      - id: size
        type: vector3
      - id: rotation
        type: quat_wxyz
      - id: name
        type: chg_string
      - id: parent_name
        type: chg_string

  sound:
    seq:
      - id: block_sign
        type: u1
      - id: unknown
        type: u4
      - id: floats
        type: f4
        repeat: expr
        repeat-expr: 8
      - id: sign2
        type: u1
      - id: float9
        type: f4

  light_sector:
    seq:
      - id: name
        type: chg_string
      - id: zero
        type: u1

  light:
    seq:
      - id: light_block_sign
        type: u4
      - id: floats1
        type: f4
        repeat: expr
        repeat-expr: 4
      - id: unknown
        type: u1
      - id: floats2
        type: f4
        repeat: expr
        repeat-expr: 4
      - id: unknown1
        type: u4
      - id: sector_count
        type: u4
      - id: sectors
        type: light_sector
        repeat: expr
        repeat-expr: sector_count

  actor2:
    seq:
      - id: flag
        type: u1
      - id: b
        type: u4
      - id: c
        type: u4
      - id: props
        type: f4
        repeat: expr
        repeat-expr: 16


  actor2_anom:
    seq:
      - id: flag
        type: u1
      - id: b
        type: u4
      - id: props
        type: f4
        repeat: expr
        repeat-expr: 16

  actor5:
    seq:
      - id: one_a
        type: u1
      - id: one_b
        type: u4
      - id: one_c
        type: u4
      - id: zero
        type: u1
      - id: text
        type: chg_string

  actor9:
    seq:
      - id: a
        type: u4
      - id: unknown
        type: f4
        repeat: expr
        repeat-expr: 4
      - id: end
        type: u4

  actor27:
    seq:
      - id: a
        type: u1
      - id: b
        type: u4
      - id: c
        type: u4
      - id: props
        type: f4
        repeat: expr
        repeat-expr: 16
      - id: flag_a
        type: u1
      - id: flag_b
        type: u1
      - id: z0
        type: u4
      - id: z1
        type: u4

  actor27_anom:
    seq:
      - id: a
        type: u1
      - id: b
        type: u4
      - id: c
        type: u4
      - id: props
        type: f4
        repeat: expr
        repeat-expr: 16
      - id: flag_a
        type: u1
      - id: flag_b
        type: u1
      - id: z0
        type: u4

  comp:
    seq:
      - id: magic
        type: u4
      - id: uncompressed_size
        type: u4
      - id: packed_size
        type: u4
      - id: escape
        type: u1
      - id: packed
        size: packed_size - 13

  car:
    seq:
      - id: version
        type: u4
      - id: compressed_size
        type: u4
      - id: comp
        type: comp

  empty:
    seq:
      - id: dummy
        size: 0

  raw:
    seq:
      - id: data
        size-eos: true

  block_100:
    seq:
      - id: object_type
        type: u4
      - id: payload
        type:
          switch-on: object_type
          cases:
            9: object_model
            4: object_sound
            6: object_particles
            2: object_light
            _: raw

  object_model:
    seq:
      - id: head
        type: object_head
      - id: file_name
        type: chg_string

  object_sound:
    seq:
      - id: head
        type: object_head
      - id: file_name
        type: chg_string
      - id: sound
        type: sound

  object_particles:
    seq:
      - id: head
        type: object_head

  object_light:
    seq:
      - id: head
        type: object_head
      - id: light
        type: light

  block_200:
    seq:
      - id: object_type
        type: u4
    instances:
      payload_1:
        if: object_type == 1
        type: empty
      payload_2:
        if: object_type == 2 and _parent.size == 83
        type: actor2
      payload_2_anom:
        if: object_type == 2 and _parent.size == 79
        type: actor2_anom
      payload_5:
        if: object_type == 5
        type: actor5
      payload_9:
        if: object_type == 9
        type: actor9
      payload_27:
        if: object_type == 27 and _parent.size == 93
        type: actor27
      payload_27_anom:
        if: object_type == 27 and _parent.size == 89
        type: actor27_anom
      payload_4:
        if: object_type == 4
        type: car
      payload_33:
        if: object_type == 33
        type: empty

  block_400:
    seq:
      - id: link_name
        type: chg_string
      - id: link_type
        type: u4
    instances:
      payload_1:
        if: link_type == 1
        type: empty
      payload_2:
        if: link_type == 2 and _parent.size == 83
        type: actor2
      payload_2_anom:
        if: link_type == 2 and _parent.size == 79
        type: actor2_anom
      payload_5:
        if: link_type == 5
        type: actor5
      payload_9:
        if: link_type == 9
        type: actor9
      payload_27:
        if: link_type == 27 and _parent.size == 93
        type: actor27
      payload_27_anom:
        if: link_type == 27 and _parent.size == 89
        type: actor27_anom
      payload_4:
        if: link_type == 4
        type: car
      payload_33:
        if: link_type == 33
        type: empty
  script:
    seq:
      - id: sign
        type: u1
      - id: header
        type: chg_string
      - id: body
        type: chg_string

  block_500:
    seq:
      - id: scripts
        type: script
        repeat: eos

  block:
    seq:
      - id: sign
        type: u2
      - id: size
        type: u4
      - id: body
        type:
          switch-on: sign
          cases:
            100: block_100
            200: block_200
            300: name_block
            400: block_400
            500: block_500
            _: raw
        size: size - 6

  name_block:
    seq:
      - id: name
        type: chg_string
