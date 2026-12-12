meta:
  id: mafia_effects_tbl
  title: Mafia effects table
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: tbl
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\effects.tbl, read by C_effects::Load (PC only; the messages call it
  "Effects.bin").  The file is a sequence of CT_EFFECT (0x64) chunks; every
  chunk is a 6-byte header (u16 type, u32 size including the header) followed
  by its payload, and chunks nest:

    0x64 CT_EFFECT         an effect: name, model, params, flags, parts
    0x65 CT_EFFECT_PART    a part: name, frame, vectors, params, subparts
    0x66 CT_EFFECT_SUBPART a subpart: name, vectors, params
    0x67 CT_EFFECT_NAME    a NUL-terminated string
    0x68 CT_EFFECT_MODEL   the effect's .I3D file
    0x69 CT_EFFECT_FRAME   the part's frame in that model
    0x6A CT_EFFECT_PARAMS  the item's parameters (layout depends on the item)
    0x6B, 0x6C, 0x6D, 0x6E  specialised parameter chunks

  A string chunk's payload is the text plus its NUL terminator.  A params
  chunk is read by the item's own Load, so 0x6A has three layouts.  The
  shipped table has 93 effects, 169 parts and 261 subparts, all tiled
  exactly; there is no padding and no unknown chunk type.

seq:
  - id: effects
    type: effect
    repeat: eos

types:
  vector3:
    seq:
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4

  effect:
    doc: CT_EFFECT (0x64), one top-level effect.
    seq:
      - id: type
        type: u2
      - id: size
        type: u4
      - id: body
        type: effect_body
        size: size - 6

  effect_body:
    seq:
      - id: chunks
        type: effect_chunk
        repeat: eos

  effect_chunk:
    seq:
      - id: type
        type: u2
      - id: size
        type: u4
      - id: body
        type:
          switch-on: type
          cases:
            0x65: part_body
            0x67: chunk_string
            0x68: chunk_string
            0x6a: effect_params
            0x6e: effect_flags
            _: raw
        size: size - 6

  effect_params:
    doc: CT_EFFECT_PARAMS for an effect (24 bytes).
    seq:
      - id: offset
        type: vector3
      - id: offset_spread
        type: vector3

  effect_flags:
    doc: |
      0x6E for an effect (2 bytes): local_dir turns the emitter's direction
      by the parent frame's matrix; local_pos turns its position and offset.
    seq:
      - id: local_dir
        type: u1
      - id: local_pos
        type: u1

  part_body:
    seq:
      - id: chunks
        type: part_chunk
        repeat: eos

  part_chunk:
    seq:
      - id: type
        type: u2
      - id: size
        type: u4
      - id: body
        type:
          switch-on: type
          cases:
            0x66: subpart_body
            0x67: chunk_string
            0x69: chunk_string
            0x6a: part_params
            0x6b: part_dir
            0x6c: part_scale
            0x6d: part_burst
            _: raw
        size: size - 6

  part_dir:
    doc: 0x6B for a part (dir and dir spread).
    seq:
      - id: dir
        type: vector3
      - id: dir_spread
        type: vector3

  part_scale:
    doc: 0x6C for a part (scale and its spread).
    seq:
      - id: scale
        type: vector3
      - id: scale_spread
        type: vector3

  part_burst:
    doc: 0x6D for a part.
    seq:
      - id: burst
        type: s4

  part_params:
    doc: CT_EFFECT_PARAMS for a part (80 bytes; scale is one float).
    seq:
      - id: offset
        type: vector3
      - id: offset_spread
        type: vector3
      - id: speed
        type: f4
      - id: speed_spread
        type: f4
      - id: scale
        type: f4
      - id: scale_spread
        type: f4
      - id: transparency
        type: f4
      - id: transparency_spread
        type: f4
      - id: rate
        type: f4
      - id: rate_fall
        type: f4
      - id: fall_delay
        type: f4
      - id: repeats
        type: f4
      - id: restart_delay
        type: f4
      - id: blend
        type: s4
      - id: variant
        type: f4
      - id: flags
        type: s4

  subpart_body:
    seq:
      - id: chunks
        type: subpart_chunk
        repeat: eos

  subpart_chunk:
    seq:
      - id: type
        type: u2
      - id: size
        type: u4
      - id: body
        type:
          switch-on: type
          cases:
            0x67: chunk_string
            0x6a: subpart_params
            0x6b: subpart_gravity
            0x6c: subpart_scale
            _: raw
        size: size - 6

  subpart_gravity:
    doc: 0x6B for a subpart.
    seq:
      - id: gravity
        type: f4

  subpart_scale:
    doc: 0x6C for a subpart (scale and its range).
    seq:
      - id: scale
        type: vector3
      - id: scale_range
        type: vector3

  subpart_params:
    doc: CT_EFFECT_PARAMS for a subpart (72 bytes; scale is one float).
    seq:
      - id: dir
        type: vector3
      - id: dir_spread
        type: vector3
      - id: rot_speed
        type: vector3
      - id: duration
        type: s4
      - id: duration_range
        type: s4
      - id: scale
        type: f4
      - id: scale_range
        type: f4
      - id: transparency
        type: f4
      - id: transparency_range
        type: f4
      - id: speed_change
        type: f4
      - id: speed_change_range
        type: f4
      - id: flags
        type: s4

  chunk_string:
    doc: A name/model/frame chunk; the payload is a NUL-terminated string.
    seq:
      - id: text
        type: strz
        encoding: ASCII

  raw:
    seq:
      - id: data
        size-eos: true
