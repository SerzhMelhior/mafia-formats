meta:
  id: mafia_rep
  title: Mafia cutscene recording
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: rep
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Cutscene recording.  The header, animation names, actor entries, camera
  keys and target keys are decoded.  The records data, lists and tracks are
  kept as raw sections; their internal record types are selected by the
  actor entries' recordSizes and by the lists/tracks headers.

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
  - id: records_data
    size: records_data_size
  - id: camera_keys
    type: camera_key
    repeat: expr
    repeat-expr: num_camera_keys
  - id: camera_targets
    type: target_key
    repeat: expr
    repeat-expr: num_camera_targets
  - id: lists
    size: lists_size
  - id: tracks
    size: tracks_size
  - id: trailing
    size-eos: true

types:
  vector3:
    seq:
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
