meta:
  id: mafia_scene2
  title: Mafia mission scene
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: bin
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  scene2.bin is a tree of nodes:
    uint16 tag
    uint32 size       (including the 6-byte header)
  Parent nodes store children back-to-back in the payload.  The root is the
  0x4C53 node.  Every shipped tag is decoded: mission version/data, cameras,
  object sections, lights, sounds, lightmaps, occluder/area hulls, lens flares,
  time shifts, weather, init scripts and the actor records.

seq:
  - id: root
    type: node

types:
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

  node:
    seq:
      - id: tag
        type: u2
      - id: size
        type: u4
        doc: includes the 6-byte header
        if: tag != 0x4063
      - id: value_4063_a
        type: f4
        if: tag == 0x4063
        doc: |
          0x4063 is tag + 8 bytes: the first dword is 6/10 in normal chunks
          and a float in some shipped chunks; the second is the out volume.
      - id: value_4063_b
        type: f4
        if: tag == 0x4063
        doc: CT_SOUND_OUTVOL
      - id: body
        type:
          switch-on: tag
          cases:
            0x4C53: container_node
            0x0001: version_node
            0xAFFF: mission_data
            0x3200: color_node
            0x3010: f32_node
            0x3011: f32_node
            0x3211: backdrop_range
            0x4011: u32_node
            0x0010: string_node
            0x0020: vector_node
            0x0022: quat_node
            0x0026: vector_node
            0x002D: vector_node
            0x002C: vector_node
            0x2012: string_node
            0x4050: bbox_node
            0x4090: tag4_node
            0x4000: container_node
            0x4010: container_node
            0x4020: container_node
            0x4040: container_node
            0x4060: container_node
            0x4033: empty
            0x4041: u32_node
            0x4042: f32_node
            0x4043: two_f32
            0x4044: two_f32
            0x4045: u32_node
            0x4046: string_node
            0x4061: u32_node
            0x4062: f32_node
            0x4064: two_f32
            0x4065: three_f32
            0x4066: empty
            0x4067: empty
            0x4068: four_f32
            0xB200: string_node
            0xB201: string_node
            0xB800: f32_node
            0xB112: f32_node
            0xB113: f32_node
            0xB114: f32_node
            0xB115: f32_node
            0xB116: f32_node
            0xB117: f32_node
            0x4083: hull_mesh
            0xB151: hull_mesh
            0x40A0: lmap_data
            0xB110: container_node
            0xB400: sector_sound(false)
            0xB401: sector_sound(true)
            0xAE20: container_node
            0xAE21: actor_record
            0xAE02: container_node
            0xAE50: raw_scripts
            0xAE22: u32_node
            0xAE23: string_node
            0xAE24: raw
            0xAE03: tshift_node
            0xAE51: init_script
            0xAEF0: weather_params
            0xAEF1: weather_dummies
            _: raw
        size: size - 6
        if: tag != 0x4063

  empty:
    seq:
      - id: dummy
        size: 0

  raw:
    seq:
      - id: data
        size-eos: true

  container_node:
    seq:
      - id: children
        type: node
        repeat: eos

  raw_scripts:
    doc: |
      Init scripts (0xAE50).  One shipped mission (05.01-Mest) stores a
      first 0xAE51 node whose size (235) and script length (205) are smaller
      than the written source (564 bytes), so a strict child list would
      desync.  The container is kept raw; scene2.bt decodes the normal files.
    seq:
      - id: data
        size-eos: true

  version_node:
    seq:
      - id: major
        type: u2
      - id: minor
        type: u2
      - id: comment
        type: str
        size-eos: true
        encoding: ASCII

  mission_data:
    seq:
      - id: data0
        type: u4
      - id: data1
        type: u4

  color_node:
    seq:
      - id: r
        type: f4
      - id: g
        type: f4
      - id: b
        type: f4

  f32_node:
    seq:
      - id: value
        type: f4

  u32_node:
    seq:
      - id: value
        type: u4

  two_f32:
    seq:
      - id: a
        type: f4
      - id: b
        type: f4

  three_f32:
    seq:
      - id: a
        type: f4
      - id: b
        type: f4
      - id: c
        type: f4

  four_f32:
    seq:
      - id: a
        type: f4
      - id: b
        type: f4
      - id: c
        type: f4
      - id: d
        type: f4

  tag4_node:
    seq:
      - id: tag
        type: str
        size: 4
        encoding: ASCII

  string_node:
    seq:
      - id: text
        type: str
        size-eos: true
        encoding: ASCII

  vector_node:
    seq:
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4

  quat_node:
    seq:
      - id: w
        type: f4
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4

  bbox_node:
    seq:
      - id: min
        type: vector_node
      - id: max
        type: vector_node

  backdrop_range:
    seq:
      - id: near
        type: f4
      - id: far
        type: f4

  tshift_node:
    seq:
      - id: flags
        type: u2
      - id: u_speed
        type: f4
      - id: v_speed
        type: f4
      - id: name_len
        type: u4
      - id: frame_name
        type: str
        size: name_len
        encoding: ASCII

  init_script:
    seq:
      - id: version
        type: u1
      - id: name_len
        type: u4
      - id: name
        type: str
        size: name_len
        encoding: ASCII
      - id: script_len
        type: u4
      - id: script
        type: str
        size: script_len
        encoding: ASCII

  weather_param:
    seq:
      - id: param
        type: u4
      - id: value
        type: u4

  weather_params:
    seq:
      - id: params
        type: weather_param
        repeat: eos

  weather_dummy_name:
    seq:
      - id: name_len
        type: u4
      - id: name
        type: str
        size: name_len
        encoding: ASCII

  weather_dummies:
    seq:
      - id: count
        type: u4
      - id: names
        type: weather_dummy_name
        repeat: expr
        repeat-expr: count

  hull_mesh:
    seq:
      - id: num_vertices
        type: u4
      - id: vertices
        type: vector3
        repeat: expr
        repeat-expr: num_vertices
      - id: num_triangles
        type: u4
      - id: triangles
        type: face
        repeat: expr
        repeat-expr: num_triangles

  face:
    seq:
      - id: a
        type: u2
      - id: b
        type: u2
      - id: c
        type: u2

  #------------------------------------------------------------
  # Sector sound (EAX listener parameters, 0xB400/0xB401)
  #------------------------------------------------------------
  sector_sound:
    params:
      - id: has_vectors
        type: bool
    seq:
      - id: params
        type: sector_sound_param(has_vectors)
        repeat: eos

  sector_sound_param:
    params:
      - id: has_vectors
        type: bool
    seq:
      - id: tag
        type: u2
      - id: size
        type: u4
      - id: body
        type:
          switch-on: tag
          cases:
            0x0000: f32_node
            0x0001: f32_node
            0x0002: u32_node
            0x0003: f32_node
            0x0004: f32_node
            0x0005: u32_node
            0x0006: f32_node
            0x0007: u32_node
            0x0008: f32_node
            0x0009: u32_node
            0x000A: f32_node
            0x000B: f32_node
            0x000C: u32_node
            0x000D: f32_node
            0x000E: u32_node
            0x000F: f32_node
            0x0010: f32_node
            0x0011: f32_node
            0x0012: f32_node
            0x0013: f32_node
            0x0014: sector_sound_vector(has_vectors)
            0x0015: sector_sound_vector(has_vectors)
            _: raw
        size: size - 6

  sector_sound_vector:
    params:
      - id: has_vectors
        type: bool
    seq:
      - id: value
        type: vector3
        if: has_vectors

  #------------------------------------------------------------
  # Lightmap data (0x40A0)
  #------------------------------------------------------------
  lmap_data:
    seq:
      - id: level_mask
        type: u1
      - id: levels
        type: lmap_level
        repeat: eos

  lmap_level:
    seq:
      - id: version
        type: u1
      - id: mode
        type: u1
      - id: num_lods
        type: u4
      - id: resolution
        type: f4
      - id: angle
        type: f4
      - id: level
        type: u1
      - id: lods
        type: lmap_lod(mode)
        repeat: expr
        repeat-expr: num_lods

  lmap_lod:
    params:
      - id: mode
        type: u1
    seq:
      - id: lod_flags
        type: u2
      - id: lightmap
        type: lmap_lightmap
        if: (mode & 2) != 0
      - id: vertex_colors
        type: lmap_vertex_colors
        if: (mode & 2) == 0

  lmap_lightmap:
    seq:
      - id: num_rects
        type: u2
      - id: num_face_groups
        type: u2
      - id: rects
        type: lmap_rect
        repeat: expr
        repeat-expr: num_rects
      - id: num_lit_vertices
        type: u4
      - id: lit_uvs
        type: vector2
        repeat: expr
        repeat-expr: num_lit_vertices
      - id: vertex_infos
        type: lmap_vertex_info
        repeat: expr
        repeat-expr: num_lit_vertices
      - id: num_indices
        type: u4
      - id: indices
        type: u2
        repeat: expr
        repeat-expr: num_indices
      - id: face_groups
        type: lmap_face_group
        repeat: expr
        repeat-expr: num_face_groups

  vector2:
    seq:
      - id: u
        type: f4
      - id: v
        type: f4

  lmap_vertex_info:
    seq:
      - id: vertex
        type: u2
      - id: rect
        type: u2

  lmap_rect:
    seq:
      - id: single
        type: u1
      - id: data
        type: u4
        if: single != 0
      - id: num_maps
        type: u4
      - id: maps
        type: lmap_subrect(single)
        repeat: expr
        repeat-expr: num_maps

  lmap_subrect:
    params:
      - id: single
        type: u1
    seq:
      - id: sx
        type: u4
      - id: sy
        type: u4
      - id: texels
        type: u1
        repeat: expr
        repeat-expr: sx * sy * 3
        if: single == 0 and sx > 0 and sy > 0

  lmap_face_group:
    seq:
      - id: num_faces
        type: u4
      - id: rects
        type: u2
        repeat: expr
        repeat-expr: num_faces

  lmap_vertex_colors:
    seq:
      - id: num_vertices
        type: u4
      - id: colors
        type: u4
        repeat: expr
        repeat-expr: num_vertices

  #------------------------------------------------------------
  # Actor records (0xAE21 -> 0xAE23, 0xAE22, 0xAE24)
  #------------------------------------------------------------
  actor_record:
    seq:
      - id: frame_name
        type: actor_name_node
      - id: actor_type
        type: actor_type_node
      - id: data
        type: actor_data_node(actor_type.value)

  actor_name_node:
    seq:
      - id: tag
        type: u2
      - id: size
        type: u4
      - id: text
        type: str
        size: size - 6
        encoding: ASCII

  actor_type_node:
    seq:
      - id: tag
        type: u2
      - id: size
        type: u4
      - id: value
        type: u4

  actor_data_node:
    params:
      - id: actor_type
        type: u4
    seq:
      - id: tag
        type: u2
      - id: size
        type: u4
      - id: body
        type:
          switch-on: actor_type
          cases:
            0x02: human_data
            0x03: human_data
            0x04: car_data
            0x05: detector_data
            0x06: door_data
            0x08: railway_data
            0x09: dyn_object_data
            0x0C: traffic_car_data
            0x12: traffic_data
            0x15: dog_data
            0x16: airplane_data
            0x18: turnout_data
            0x19: pumper_data
            0x1B: entity_data
            0x1C: racecam_data
            0x1D: scatter_data
            0x23: box_new_data
            0x24: car_data
            0x26: rail_generator_data
            _: raw
        size: size - 6

  source_code:
    seq:
      - id: unknown
        type: u1
        doc: always 1; nothing reads it
      - id: name_len
        type: u4
      - id: name
        type: str
        size: name_len
        encoding: ASCII
      - id: source_len
        type: u4
      - id: source
        type: str
        size: source_len
        encoding: ASCII

  human_data:
    seq:
      - id: version
        type: u1
      - id: body
        type:
          switch-on: version
          cases:
            5: human_v5
            6: human_v6
            _: raw

  human_v6:
    seq:
      - id: human_type
        type: u4
        doc: HUMAN_TYPE_*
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

  entity_data:
    seq:
      - id: human
        type: human_data
      - id: source
        type: source_code
        if: human.version == 6

  detector_data:
    seq:
      - id: unknown
        type: u1
        doc: always 1; nothing reads it
      - id: human_types
        type: u4
      - id: source
        type: source_code
        if: _io.size - _io.pos >= 9

  door_data:
    seq:
      - id: version
        type: u4
      - id: v8
        type: door_v8
        if: version >= 8
      - id: v67
        type: door_v67
        if: version >= 6 and version < 8
      - id: v5
        type: door_v5
        if: version >= 5 and version < 6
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

  door_v8:
    seq:
      - id: passive
        type: u1
      - id: open_away
        type: u1
      - id: reverse
        type: u1

  door_v67:
    seq:
      - id: open_away
        type: u1
      - id: reverse
        type: u1

  door_v5:
    seq:
      - id: reverse
        type: u1

  traffic_model:
    seq:
      - id: name
        type: str
        size: 17
        encoding: ASCII

  traffic_data:
    seq:
      - id: version
        type: u4
      - id: body
        type:
          switch-on: version
          cases:
            0: traffic_v0
            1: traffic_v1
            _: raw

  traffic_common:
    seq:
      - id: no_range
        type: u1
      - id: range
        type: f4
      - id: max_dist
        type: f4
      - id: activate_min
        type: f4
      - id: activate_max
        type: f4
      - id: unknown
        type: f4

  traffic_v0:
    seq:
      - id: common
        type: traffic_common
      - id: num_models
        type: u4
      - id: models
        type: traffic_model
        repeat: expr
        repeat-expr: num_models
      - id: model_counts
        type: u4
        repeat: expr
        repeat-expr: num_models

  traffic_v1:
    seq:
      - id: common
        type: traffic_common
      - id: max_active
        type: u4
      - id: num_models
        type: u4
      - id: models
        type: traffic_model
        repeat: expr
        repeat-expr: num_models
      - id: model_counts
        type: u4
        repeat: expr
        repeat-expr: num_models

  car_data:
    seq:
      - id: version
        type: u1
      - id: high
        type: u1
        repeat: expr
        repeat-expr: 3
        if: _io.size > 1
      - id: data_size
        type: u4
        if: _io.size > 4
      - id: comp
        type: comp_block
        if: _io.size > 4

  comp_block:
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
        type: u1
        repeat: expr
        repeat-expr: packed_size - 13
        if: packed_size >= 13

  railway_data:
    seq:
      - id: version
        type: u1
      - id: num_wagons
        type: s4
      - id: wagon_length
        type: f4
      - id: vehicle_length
        type: f4
      - id: max_speed
        type: f4
      - id: acceleration
        type: f4
      - id: vehicle_mass
        type: f4

  pumper_data:
    seq:
      - id: version
        type: u1
      - id: home_node_id
        type: u4
      - id: pump_node_id
        type: u4
      - id: dabing_id
        type: u4
      - id: id
        type: u4
      - id: sound_ids
        type: u4
        repeat: expr
        repeat-expr: 6

  traffic_car_model:
    seq:
      - id: name
        type: str
        size: 0x14
        encoding: ASCII
      - id: weight
        type: f4
      - id: max_colors
        type: s4
      - id: police
        type: u1
      - id: no_lane_change
        type: u1
      - id: mafia
        type: u1
      - id: padding
        type: u1

  traffic_car_data:
    seq:
      - id: version
        type: u4
      - id: remove_dist
        type: f4
      - id: reach_min
        type: f4
      - id: reach_max
        type: f4
      - id: data_num_elems
        type: u4
      - id: num_names
        type: u4
      - id: names
        type: traffic_car_model
        repeat: expr
        repeat-expr: num_names

  box_new_data:
    seq:
      - id: version
        type: u1
      - id: is_box
        type: u1
      - id: radius
        type: f4
      - id: width
        type: f4
      - id: weight
        type: f4
      - id: friction
        type: f4
      - id: rolling_friction
        type: f4
      - id: hit_sound
        type: s4
      - id: hit_sound_restart
        type: u1
      - id: material
        type: s4

  turnout_data:
    seq:
      - id: version
        type: u1
      - id: switched
        type: u1
      - id: max_angle
        type: f4
      - id: turn_speed
        type: f4
      - id: sound_id
        type: s4
      - id: node_id
        type: u4
      - id: rail1_node_id
        type: u4
      - id: rail2_node_id
        type: u4
      - id: rail1_name
        type: str
        size: 32
        encoding: ASCII
      - id: rail2_name
        type: str
        size: 32
        encoding: ASCII
      - id: extra
        type: u4
        repeat: expr
        repeat-expr: 2
        if: _io.size - _io.pos >= 8

  racecam_data:
    seq:
      - id: frame
        type: u4
      - id: unknown4
        type: f4
      - id: unknown8
        type: f4
      - id: unknown_c
        type: f4
      - id: gate_from
        type: s4
      - id: gate_to
        type: s4

  dog_data:
    seq:
      - id: version
        type: u1
      - id: walk_speed
        type: f4
      - id: run_speed
        type: f4
      - id: acceleration
        type: f4
      - id: max_energy
        type: f4
      - id: sound_ids
        type: u4
        repeat: expr
        repeat-expr: 5
      - id: damage
        type: f4
      - id: attack_range
        type: f4
      - id: aggressive
        type: u1

  airplane_data:
    seq:
      - id: version
        type: u1
      - id: acceleration
        type: f4
      - id: max_speed
        type: f4
      - id: start_speed
        type: f4
      - id: turn_factor
        type: f4
      - id: pitch_min
        type: f4
      - id: pitch_max
        type: f4
      - id: sound_ids
        type: u4
        repeat: expr
        repeat-expr: 3
      - id: propeller_turn_start
        type: f4
      - id: propeller_turn_max
        type: f4
      - id: propeller_turn_accel
        type: f4
      - id: max_energy
        type: f4
      - id: particle_damaged
        type: u4
      - id: particle_destroyed
        type: u4
      - id: propeller_speed
        type: f4
      - id: taxi_speed
        type: f4

  dyn_object_data:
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
        type: u1
        repeat: expr
        repeat-expr: 3

  scatter_data:
    seq:
      - id: radius
        type: f4
      - id: counts
        type: u4
        repeat: expr
        repeat-expr: 7

  rail_generator_data:
    seq:
      - id: version
        type: u1
      - id: num_vehicles
        type: u4
      - id: ai_period
        type: u4
