meta:
  id: mafia_rep
  title: Mafia cutscene recording
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: rep
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Cutscene recording.  Header, animation names, actor entries, every actor's
  record block, camera keys, camera target keys, lists and tracks are decoded.
  Each block is bounded by its entry's recordsSize; all shipped files store
  the blocks back to back in entry order, and every recordsOffset equals the
  cumulative size.  A record's payload type comes from the entry's
  recordSizes (human, car, actor, actor_shot), exactly as rep.bt and
  marvis-re's C_recorder do.

seq:
  - id: magic
    type: u4
    doc: 0x1631 (0x1630 in record10e1.rep)
  - id: anim_names_size
    type: s4
  - id: records_data_size
    type: u4
  - id: num_actors
    type: u4
  - id: unknown_10
    type: s4
  - id: num_camera_keys
    type: u4
  - id: num_camera_targets
    type: u4
  - id: lists_size
    type: u4
  - id: tracks_size
    type: u4
  - id: reserved
    type: s4
    repeat: expr
    repeat-expr: 15
  - id: anim_names
    type: anim_names
  - id: actors
    type: actor_entry
    repeat: expr
    repeat-expr: num_actors
  - id: records_region
    type: records_region
  - id: camera_keys
    type: camera_key
    repeat: expr
    repeat-expr: num_camera_keys
  - id: camera_targets
    type: target_key
    repeat: expr
    repeat-expr: num_camera_targets
  - id: lists
    type: lists
    size: lists_size
    if: lists_size >= 16
  - id: lists_raw
    size: lists_size
    if: lists_size > 0 and lists_size < 16
  - id: tracks
    type: tracks
    size: tracks_size
    if: tracks_size >= 12
  - id: tracks_raw
    size: tracks_size
    if: tracks_size > 0 and tracks_size < 12
  - id: trailing
    size-eos: true

types:
  records_region:
    doc: |
      The actor record blocks, in file order.  Every shipped file stores them
      back to back in the actor entries' order; each block is bounded by its
      entry's records_size and reached by records_offset.
    seq:
      - id: blocks
        type: actor_block(_index)
        repeat: expr
        repeat-expr: _root.num_actors
        size: _root.actors[_index].records_size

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

  anim_name:
    seq:
      - id: id
        type: s4
      - id: name
        type: str
        size: 48
        encoding: ASCII

  anim_names:
    seq:
      - id: count
        type: s4
      - id: last_id
        type: s4
      - id: items
        type: anim_name
        repeat: expr
        repeat-expr: count
      - id: padding
        size: _root.anim_names_size - 8 - count * 52

  actor_entry:
    seq:
      - id: frame_name
        type: str
        size: 36
        encoding: ASCII
      - id: record_name
        type: str
        size: 36
        encoding: ASCII
      - id: record_sizes
        type: s4
        repeat: expr
        repeat-expr: 4
      - id: ended
        type: s4
      - id: last_key_time
        type: s4
      - id: type
        type: s4
      - id: records_size
        type: u4
      - id: records_offset
        type: u4

  actor_block:
    params:
      - id: actor_index
        type: u4
    seq:
      - id: next
        type: u4
        doc: in-memory pointer, saved as 0
      - id: end
        type: u4
        doc: in-memory pointer, saved as 0
      - id: records
        type: record(actor_index)
        repeat: until
        repeat-until: _io.pos >= _root.actors[actor_index].records_size
        if: _root.actors[actor_index].records_size > 8

  record:
    params:
      - id: actor_index
        type: u4
    seq:
      - id: time
        type: u4
      - id: type
        type: u4
        doc: 0..3, index into record_sizes
      - id: payload
        type: record_payload(actor_index, type)
        size: _root.actors[actor_index].record_sizes[type] - 8
        if: type < 4 and _root.actors[actor_index].record_sizes[type] > 8

  record_payload:
    params:
      - id: actor_index
        type: u4
      - id: rec_type
        type: u4
    seq:
      - id: body
        type:
          switch-on: rec_type
          cases:
            1: payload_type1
            2: payload_type2
            3: payload_type3
            _: raw_body

  payload_type1:
    seq:
      - id: body
        type:
          switch-on: _root.actors[_parent.actor_index].record_sizes[1]
          cases:
            40: human_plain
            44: car_plain
            92: actor_rec
            16: shot_rec
            _: raw_body

  payload_type2:
    seq:
      - id: body
        type:
          switch-on: _root.actors[_parent.actor_index].record_sizes[1]
          cases:
            40: human_timed
            44: car_part
            _: raw_body

  payload_type3:
    seq:
      - id: body
        type:
          switch-on: _root.actors[_parent.actor_index].record_sizes[1]
          cases:
            40: human_posed
            44: car_part
            _: raw_body

  human_plain:
    seq:
      - id: pos
        type: vector3
      - id: rot
        type: quat_wxyz
      - id: anim
        type: u4

  human_timed:
    seq:
      - id: pos
        type: vector3
      - id: rot
        type: quat_wxyz
      - id: anim
        type: u4
      - id: anim_time
        type: u4
        doc: in 40 ms units

  human_posed:
    seq:
      - id: pos
        type: vector3
      - id: rot
        type: quat_wxyz
      - id: anim
        type: u4
      - id: anim_time
        type: u4
      - id: pose_pos
        type: vector3

  car_plain:
    seq:
      - id: pos
        type: vector3
      - id: rot
        type: quat_wxyz
      - id: state
        type: u4
        doc: gear, steering, revolutions
      - id: broken_wheels
        type: u4

  car_part:
    seq:
      - id: pos
        type: vector3
      - id: rot
        type: quat_wxyz
      - id: state
        type: u4
      - id: broken_wheels
        type: u4
      - id: part
        type: u4
        doc: DROPOUT_* | part index
      - id: name
        type: str
        size: 8
        encoding: ASCII

  actor_rec:
    seq:
      - id: pos
        type: vector3
      - id: rot
        type: quat_wxyz
      - id: tangent_out
        type: vector3
      - id: tangent_in
        type: vector3
      - id: unknown_3c
        type: u1
        repeat: expr
        repeat-expr: 12
      - id: ease_to
        type: f4
      - id: ease_from
        type: f4
      - id: rot_ease_to
        type: f4
      - id: rot_ease_from
        type: f4
      - id: anim
        type: u4

  shot_rec:
    seq:
      - id: id
        type: s4
      - id: flags
        type: u4

  raw_body:
    seq:
      - id: data
        size-eos: true

  camera_key:
    seq:
      - id: time
        type: u4
      - id: key_time
        type: u4
      - id: flags
        type: u4
      - id: pos
        type: vector3
      - id: tangent_out
        type: vector3
      - id: tangent_in
        type: vector3
      - id: roll
        type: f4
      - id: fov
        type: f4
        doc: 666.0 ends the cutscene
      - id: ease_out
        type: f4
      - id: ease_in
        type: f4

  target_key:
    seq:
      - id: time
        type: u4
      - id: key_time
        type: u4
      - id: flags
        type: u4
      - id: pos
        type: vector3
      - id: tangent_out
        type: vector3
      - id: tangent_in
        type: vector3
      - id: ease_out
        type: f4
      - id: ease_in
        type: f4

  speed_key:
    seq:
      - id: time
        type: u4
      - id: scaled_time
        type: s4
      - id: speed
        type: f4

  overlay_key:
    seq:
      - id: flags
        type: u4
      - id: fade_out
        type: f4
      - id: fade_in
        type: f4
      - id: color
        type: u4
      - id: texture
        type: str
        size: 16
        encoding: ASCII

  program:
    seq:
      - id: time
        type: u4
      - id: name
        type: str
        size: 36
        encoding: ASCII

  sound:
    seq:
      - id: time
        type: u4
      - id: mode
        type: s4
      - id: frame_name
        type: str
        size: 32
        encoding: ASCII

  lists:
    seq:
      - id: speed_keys_size
        type: u4
      - id: overlay_size
        type: u4
      - id: programs_size
        type: u4
      - id: sounds_size
        type: u4
      - id: speed_keys
        type: speed_key
        repeat: expr
        repeat-expr: speed_keys_size / 12
      - id: overlay_keys
        type: overlay_key
        repeat: expr
        repeat-expr: overlay_size / 32
      - id: programs
        type: program
        repeat: expr
        repeat-expr: programs_size / 40
      - id: sounds
        type: sound
        repeat: expr
        repeat-expr: sounds_size / 40

  dabing:
    seq:
      - id: time
        type: u4
      - id: chanel
        type: s4
      - id: speech
        type: u4
      - id: frame_name
        type: str
        size: 24
        encoding: ASCII

  subtitle:
    seq:
      - id: time
        type: u4
      - id: duration
        type: u4
      - id: text_id
        type: u4

  morph:
    seq:
      - id: time
        type: u4
      - id: duration
        type: s4
      - id: frame_name
        type: str
        size: 32
        encoding: ASCII
      - id: level
        type: u1
        repeat: expr
        repeat-expr: 4

  tracks:
    seq:
      - id: num_dabing
        type: u4
      - id: num_subtitles
        type: u4
      - id: num_morphs
        type: u4
      - id: dabing
        type: dabing
        repeat: expr
        repeat-expr: num_dabing
      - id: subtitles
        type: subtitle
        repeat: expr
        repeat-expr: num_subtitles
      - id: morphs
        type: morph
        repeat: expr
        repeat-expr: num_morphs
