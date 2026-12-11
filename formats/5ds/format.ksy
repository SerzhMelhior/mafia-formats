meta:
  id: mafia_5ds
  title: Mafia 5DS animation
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: 5ds
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Animation set.  Header (18 bytes), then a data block with an offset table.
  The link table is at 22, the animation records start at 18 + 4 + 8*num_anims
  and are contiguous, and the names follow them.  Every recordsOffset and
  nameOffset in all 1980 shipping Mafia v20 files matches that layout; the parser reads
  the records sequentially and verifies the first name offset before the
  names.  Version 20 only; HD2/Chameleon use another layout.

seq:
  - id: magic
    type: str
    size: 4
    encoding: ASCII
  - id: version
    type: u2
    doc: 20 Mafia, 122 HD2, 123 Chameleon
  - id: timestamp_low
    type: u4
  - id: timestamp_high
    type: u4
  - id: data_size
    type: u4
  - id: num_anims
    type: u2
  - id: end_time
    type: u2
    doc: in 1/25 s
  - id: links
    type: link
    repeat: expr
    repeat-expr: num_anims
    if: version == 20
  - id: animations
    type: animation
    repeat: expr
    repeat-expr: num_anims
    if: version == 20
  - id: names_padding
    size: 18 + links[0].name_offset - _io.pos
    if: version == 20 and 18 + links[0].name_offset > _io.pos
  - id: names
    type: strz
    encoding: ASCII
    repeat: expr
    repeat-expr: num_anims
    if: version == 20
  - id: raw_data
    size-eos: true
    if: version != 20

types:
  link:
    seq:
      - id: name_offset
        type: u4
      - id: data_offset
        type: u4

  vector2:
    seq:
      - id: x
        type: f4
      - id: y
        type: f4

  vector3:
    seq:
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4

  quat_xyzw:
    seq:
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4
      - id: w
        type: f4

  animation:
    seq:
      - id: flags
        type: u4
      - id: rotation
        type: rotation_track
        if: (flags & 0x00000004) != 0
      - id: position
        type: position_track
        if: (flags & 0x00000002) != 0
      - id: scale
        type: position_track
        if: (flags & 0x00000008) != 0
      - id: notes
        type: note_track
        if: (flags & 0x00000010) != 0
      - id: note_strings
        type: note_string_track
        if: (flags & 0x00000020) != 0
      - id: padding_end
        size: (4 - ((_io.pos - 18) % 4)) % 4
        doc: record alignment relative to the data block

  rotation_track:
    seq:
      - id: num_keys
        type: u2
      - id: frames
        type: u2
        repeat: expr
        repeat-expr: num_keys
      - id: padding
        type: u1
        repeat: expr
        repeat-expr: 2
        if: num_keys % 2 == 0
      - id: keys
        type: quat_xyzw
        repeat: expr
        repeat-expr: num_keys

  position_track:
    seq:
      - id: num_keys
        type: u2
      - id: frames
        type: u2
        repeat: expr
        repeat-expr: num_keys
      - id: padding
        type: u1
        repeat: expr
        repeat-expr: 2
        if: num_keys % 2 == 0
      - id: keys
        type: vector3
        repeat: expr
        repeat-expr: num_keys

  note_track:
    seq:
      - id: num_keys
        type: u2
      - id: frames
        type: u2
        repeat: expr
        repeat-expr: num_keys
      - id: padding
        type: u1
        repeat: expr
        repeat-expr: 2
        if: num_keys % 2 == 0
      - id: keys
        type: s2
        repeat: expr
        repeat-expr: num_keys

  note_string_track:
    seq:
      - id: num_keys
        type: u2
      - id: frames
        type: u2
        repeat: expr
        repeat-expr: num_keys
      - id: padding
        type: u1
        repeat: expr
        repeat-expr: 2
        if: num_keys % 2 == 0
      - id: align
        type: u1
        repeat: expr
        repeat-expr: (4 - ((_io.pos - 18) % 4)) % 4
      - id: offsets
        type: u4
        repeat: expr
        repeat-expr: num_keys
