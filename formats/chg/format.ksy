meta:
  id: mafia_chg
  title: Mafia cutscene/difficulty diff chunks
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: chg
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  A cutscene/difficulty diff file (Unpacked/DIFF/*.chg), read by
  C_game::LoadDiffData.  The whole file is one CT_DIFF chunk:
  u16 file_sign = 0x04D2 (1234), u32 file_size, then sub-chunks whose
  size includes their own 6-byte header:
    100 CT_DIFF_FRAME        a scene frame
    200 CT_DIFF_FRAME_ACTOR  an actor created on the preceding frame
    300                      editor-only name chunk; the game skips it
    400 CT_DIFF_ACTOR        an actor added to an existing frame by name
    500 CT_DIFF_PROGRAMS     script source records
  Bytes after file_size are not read by the game (a stale tail of an
  earlier save in 14 of the 92 shipped files).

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
    doc: |
      C_chunk's string: a signed/unsigned 32-bit length, then exactly
      that many bytes (no terminator).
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

  frame_head:
    doc: |
      LoadDiffData reads the frame type first, then this head, in the
      order position, scale, rotation, name, parent name.
    seq:
      - id: position
        type: vector3
      - id: scale
        type: vector3
      - id: rotation
        type: quat_wxyz
      - id: name
        type: chg_string
      - id: parent_name
        type: chg_string

  light_sector:
    doc: |
      Each sector name is stored as length + length bytes followed by
      one terminator byte (the loader reads length + 1 bytes).
    seq:
      - id: name
        type: chg_string
      - id: terminator
        type: u1

  light:
    doc: |
      The FRAME_LIGHT payload: type, diffuse colour and power, switch,
      range, cone, mode, then the sectors the light affects.
    seq:
      - id: light_type
        type: u4
      - id: diffuse
        type: vector3
      - id: diffuse_power
        type: f4
      - id: on
        type: u1
      - id: range_min
        type: f4
      - id: range_max
        type: f4
      - id: cone_in
        type: f4
      - id: cone_out
        type: f4
      - id: mode
        type: u4
      - id: sector_count
        type: u4
      - id: sectors
        type: light_sector
        repeat: expr
        repeat-expr: sector_count

  sound:
    doc: |
      The FRAME_SOUND payload after its file name: sound type, switch,
      four range floats, two cone floats, volume, out volume, loop and
      frequency.
    seq:
      - id: sound_type
        type: u4
      - id: on
        type: u1
      - id: range_in
        type: f4
      - id: range_out
        type: f4
      - id: range_min
        type: f4
      - id: range_max
        type: f4
      - id: cone_in
        type: f4
      - id: cone_out
        type: f4
      - id: volume
        type: f4
      - id: out_volume
        type: f4
      - id: loop
        type: u1
      - id: frequency
        type: f4

  model_payload:
    seq:
      - id: file_name
        type: chg_string

  sound_payload:
    seq:
      - id: file_name
        type: chg_string
      - id: sound
        type: sound

  diff_frame:
    doc: |
      CT_DIFF_FRAME.  frame_type is I3D_FRAME_TYPE: 2 FRAME_LIGHT,
      4 FRAME_SOUND, 6 FRAME_DUMMY (head only) and 9 FRAME_MODEL.
    seq:
      - id: frame_type
        type: u4
      - id: head
        type: frame_head
      - id: payload
        type:
          switch-on: frame_type
          cases:
            2: light
            4: sound_payload
            9: model_payload
            _: empty

  human_v6:
    seq:
      - id: human_type
        type: u4
      - id: voice_type
        type: u4
      - id: max_properties
        type: f4
        repeat: expr
        repeat-expr: 16

  human_v5:
    seq:
      - id: human_type
        type: u4
      - id: max_properties
        type: f4
        repeat: expr
        repeat-expr: 16

  actor_2:
    doc: |
      C_human::LoadData.  Version 6 is the current layout (human_type,
      voice_type, 16 properties); version 5 has no voice_type.  Older
      versions do not occur in shipped files and stay raw.
    seq:
      - id: version
        type: u1
      - id: body
        type:
          switch-on: version
          cases:
            6: human_v6
            5: human_v5
            _: raw

  dyn_object:
    doc: |
      C_dyn_object::LoadData: version 17, then density, friction,
      side friction, restitution, the is_cylinder byte and 3 padding
      bytes (the bytes from density up to radius).
    seq:
      - id: version
        type: u4
      - id: density
        type: f4
      - id: friction
        type: f4
      - id: side_friction
        type: f4
      - id: restitution
        type: f4
      - id: is_cylinder
        type: u1
      - id: padding
        size: 3

  source_code:
    doc: |
      C_program::LoadSourceCode: a version byte, then the name and the
      source, each a length and its bytes.
    seq:
      - id: version
        type: u1
      - id: name
        type: chg_string
      - id: source
        type: chg_string

  detector:
    doc: |
      C_detector::LoadData: a version byte (unchecked), human_types,
      then the script source.
    seq:
      - id: version
        type: u1
      - id: human_types
        type: u4
      - id: source
        type: source_code

  entity:
    doc: |
      C_entity::LoadData: the human data, then an entity version byte
      and the script source.  In shipped files the name and source are
      empty, but the layout keeps them.
    seq:
      - id: human
        type: actor_2
      - id: version
        type: u1
      - id: source
        type: source_code

  door:
    doc: |
      C_door::LoadData, DOOR_DATA_VERSION = 8.  Version 7 has passive,
      open_away and reverse; 6 has open_away and reverse; 5 has reverse
      only.  in_omni_sector exists from version 8.
    seq:
      - id: version
        type: u4
      - id: passive
        type: u1
        if: version >= 7
      - id: open_away
        type: u1
        if: version >= 6
      - id: reverse
        type: u1
        if: version >= 5
      - id: max_angle
        type: f4
      - id: open
        type: u1
      - id: locked
        type: u1
      - id: open_speed
        type: f4
      - id: close_speed
        type: f4
      - id: open_sound
        type: str
        size: 16
        encoding: ASCII
      - id: close_sound
        type: str
        size: 16
        encoding: ASCII
      - id: lock_sound
        type: str
        size: 16
        encoding: ASCII
      - id: in_omni_sector
        type: u1
        if: version >= 8

  comp:
    doc: |
      S_compress_header from game/RamCompress.cpp (the format
      C_car::SaveData uses).  Kaitai exposes the packed bytes; tools/chg.js
      ramDecompress expands all 98 shipped car blocks to 0x111D/0x1121
      bytes of STCars.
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

  diff_frame_actor:
    doc: |
      CT_DIFF_FRAME_ACTOR: an actor type, then its data.  Type 1
      (ACTOR_ACTOR) and 33 (ACTOR_ACTOR_SHOT) carry no data; 2 is the
      player/human, 4 a car, 5 a detector, 6 a door, 9 a dynamic object,
      27 an entity.
    seq:
      - id: actor_type
        type: u4
      - id: actor
        type:
          switch-on: actor_type
          cases:
            1: empty
            2: actor_2
            4: car
            5: detector
            6: door
            9: dyn_object
            27: entity
            33: empty
            _: raw

  diff_actor:
    doc: |
      CT_DIFF_ACTOR: the name of an existing frame, then the actor type
      and its data (the same payloads as CT_DIFF_FRAME_ACTOR).
    seq:
      - id: link_name
        type: chg_string
      - id: link_type
        type: u4
      - id: actor
        type:
          switch-on: link_type
          cases:
            1: empty
            2: actor_2
            4: car
            5: detector
            6: door
            9: dyn_object
            27: entity
            33: empty
            _: raw

  script:
    seq:
      - id: version
        type: u1
      - id: header
        type: chg_string
      - id: body
        type: chg_string

  diff_programs:
    doc: |
      CT_DIFF_PROGRAMS: C_program::LoadSourceCode records until the end
      of the chunk (971 scripts in the 89 shipped files).
    seq:
      - id: scripts
        type: script
        repeat: eos

  name_block:
    doc: |
      Block 300 is not read by LoadDiffData; the only shipped file
      (dif10e1.chg) stores the name "Box211".  Kept for completeness.
    seq:
      - id: name
        type: chg_string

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
            100: diff_frame
            200: diff_frame_actor
            300: name_block
            400: diff_actor
            500: diff_programs
            _: raw
        size: size - 6
