meta:
  id: mafia_4ds
  title: Mafia 4DS model
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: 4ds
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Mafia 4DS model, versions 27 and 29.  The HD2/Chameleon layouts are out of
  scope; this is the layout the shipped Mafia game loads.  Nodes are
  self-describing: the body is selected by frameType and, for visuals, by
  visualType.  Checked on all 3329 shipped Mafia files: 129348 nodes, every
  file consumes to EOF.  Eight models carry one trailing zero byte, and one
  model (zaclon01.4ds) uses frame type 39, which the engine refuses
  (FRAME_LAST is 18); it is kept as raw so the file still parses.

seq:
  - id: magic
    type: str
    size: 4
    encoding: ASCII
  - id: version
    type: u2
  - id: timestamp_low
    type: u4
  - id: timestamp_high
    type: u4
  - id: num_materials
    type: u2
  - id: materials
    type: material
    repeat: expr
    repeat-expr: num_materials
  - id: num_nodes
    type: u2
  - id: nodes
    type: node
    repeat: expr
    repeat-expr: num_nodes
  - id: animation_flag
    type: u1
  - id: trailing
    size-eos: true
    doc: eight shipped models have one trailing zero byte; the game ignores it

types:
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

  color3:
    seq:
      - id: r
        type: f4
      - id: g
        type: f4
      - id: b
        type: f4

  matrix:
    seq:
      - id: values
        type: f4
        repeat: expr
        repeat-expr: 16

  face:
    seq:
      - id: a
        type: u2
      - id: b
        type: u2
      - id: c
        type: u2

  vertex:
    seq:
      - id: p
        type: vector3
      - id: n
        type: vector3
      - id: uv
        type: vector2

  material:
    seq:
      - id: flags
        type: u4
      - id: ambient
        type: color3
      - id: diffuse
        type: color3
      - id: emissive
        type: color3
      - id: alpha
        type: f4
      - id: env_alpha
        type: f4
        if: (flags & 0x00080000) != 0
      - id: env_name_len
        type: u1
        if: (flags & 0x00080000) != 0
      - id: env_name
        type: str
        size: env_name_len
        encoding: ASCII
        if: (flags & 0x00080000) != 0
      - id: diffuse_name_len
        type: u1
      - id: diffuse_name
        type: str
        size: diffuse_name_len
        encoding: ASCII
      - id: opacity_name_len
        type: u1
        if: ((flags & 0x40000000) != 0) and ((flags & 0x01000000) == 0) and ((flags & 0x80000000) == 0) and ((flags & 0x20000000) == 0) and (diffuse_name_len > 0)
      - id: opacity_name
        type: str
        size: opacity_name_len
        encoding: ASCII
        if: ((flags & 0x40000000) != 0) and ((flags & 0x01000000) == 0) and ((flags & 0x80000000) == 0) and ((flags & 0x20000000) == 0) and (diffuse_name_len > 0)
      - id: anim_num_frames
        type: u1
        if: (flags & 0x04000000) != 0
      - id: anim_num_env_frames
        type: u1
        if: (flags & 0x04000000) != 0
      - id: anim_loop_frame
        type: s4
        if: (flags & 0x04000000) != 0
      - id: anim_frame_delay
        type: s4
        if: (flags & 0x04000000) != 0
      - id: anim_env_loop_frame
        type: s4
        if: (flags & 0x04000000) != 0
      - id: anim_env_frame_delay
        type: s4
        if: (flags & 0x04000000) != 0

  face_group:
    seq:
      - id: num_faces
        type: u2
      - id: faces
        type: face
        repeat: expr
        repeat-expr: num_faces
      - id: mtl_id
        type: u2

  lod:
    seq:
      - id: clipping_range
        type: f4
      - id: num_vertices
        type: u2
      - id: uv
        type: vector2
        repeat: expr
        repeat-expr: _parent.first_lod_vertices
        if: num_vertices == 0xFFFF
      - id: vertices
        type: vertex
        repeat: expr
        repeat-expr: num_vertices
        if: num_vertices != 0xFFFF
      - id: num_face_groups
        type: u1
      - id: face_groups
        type: face_group
        repeat: expr
        repeat-expr: num_face_groups

  mesh_object:
    seq:
      - id: instance_id
        type: u2
      - id: num_lods
        type: u1
        if: instance_id == 0
      - id: lods
        type: lod
        repeat: expr
        repeat-expr: num_lods
        if: instance_id == 0
    instances:
      first_lod_vertices:
        value: lods[0].num_vertices

  bone:
    seq:
      - id: inverse_transform
        type: matrix
      - id: num_non_weighted_verts
        type: u4
      - id: num_weighted_verts
        type: u4
      - id: bone_id
        type: u4
      - id: min
        type: vector3
      - id: max
        type: vector3
      - id: data
        type: f4
        repeat: expr
        repeat-expr: num_weighted_verts

  singlemesh_lod:
    seq:
      - id: num_bones
        type: u1
      - id: num_non_weighted_verts
        type: u4
      - id: min
        type: vector3
      - id: max
        type: vector3
      - id: bones
        type: bone
        repeat: expr
        repeat-expr: num_bones

  singlemesh:
    seq:
      - id: lods
        type: singlemesh_lod
        repeat: expr
        repeat-expr: _parent.object.num_lods

  singlemesh_nested:
    seq:
      - id: lods
        type: singlemesh_lod
        repeat: expr
        repeat-expr: _parent._parent.object.num_lods

  morph_target:
    seq:
      - id: p
        type: vector3
      - id: n
        type: vector3

  morph_vertex:
    seq:
      - id: targets
        type: morph_target
        repeat: expr
        repeat-expr: _parent._parent._parent.num_targets

  morph_channel:
    seq:
      - id: num_vertices
        type: u2
      - id: vertices
        type: morph_vertex
        repeat: expr
        repeat-expr: num_vertices
        if: num_vertices > 0
      - id: unknown
        type: u1
        if: num_vertices > 0
      - id: vertex_indices
        type: u2
        repeat: expr
        repeat-expr: num_vertices
        if: (num_vertices > 0) and (unknown != 0)

  morph_lod:
    seq:
      - id: channels
        type: morph_channel
        repeat: expr
        repeat-expr: _parent.num_channels

  morph:
    seq:
      - id: num_targets
        type: u1
      - id: num_channels
        type: u1
        if: num_targets > 0
      - id: num_lods
        type: u1
        if: num_targets > 0
      - id: lods
        type: morph_lod
        repeat: expr
        repeat-expr: num_lods
        if: num_targets > 0
      - id: bbox_min
        type: vector3
        if: num_targets > 0
      - id: bbox_max
        type: vector3
        if: num_targets > 0
      - id: bbox_center
        type: vector3
        if: num_targets > 0
      - id: bbox_radius
        type: f4
        if: num_targets > 0

  billboard:
    seq:
      - id: axis
        type: u4
      - id: axis_mode
        type: u1

  lens_glow:
    seq:
      - id: position
        type: f4
      - id: mtl_id
        type: u2

  lensflare:
    seq:
      - id: num_glows
        type: u1
      - id: glows
        type: lens_glow
        repeat: expr
        repeat-expr: num_glows

  projector:
    seq:
      - id: orthogonal
        type: u1
      - id: mode
        type: u1
      - id: mtl_id
        type: u2

  mirror:
    seq:
      - id: bbox_min
        type: vector3
      - id: bbox_max
        type: vector3
      - id: sphere_center
        type: vector3
      - id: sphere_radius
        type: f4
      - id: viewbox_matrix
        type: matrix
      - id: color
        type: color3
      - id: active_range
        type: f4
      - id: num_vertices
        type: u4
      - id: num_faces
        type: u4
      - id: vertices
        type: vector3
        repeat: expr
        repeat-expr: num_vertices
      - id: faces
        type: face
        repeat: expr
        repeat-expr: num_faces

  visual_body:
    seq:
      - id: object
        type: mesh_object
        if: _parent.visual_type <= 5
      - id: extra
        type:
          switch-on: _parent.visual_type
          cases:
            2: singlemesh
            3: singlemesh_morph
            4: billboard
            5: morph
            6: lensflare
            7: projector
            8: mirror
            _: empty

  singlemesh_morph:
    seq:
      - id: mesh
        type: singlemesh_nested
      - id: morph
        type: morph

  empty:
    seq:
      - id: dummy
        size: 0

  emitor_body:
    seq:
      - id: object
        type: mesh_object

  unknown_frame:
    doc: |
      The engine refuses a frame type from FRAME_LAST (18) on; one shipped
      file (zaclon01.4ds) has type 39 and is not loadable by the game.
    seq:
      - id: data
        size: _io.size - _io.pos - 1
        if: _io.size - _io.pos > 1

  light:
    seq:
      - id: mode
        type: u4
      - id: type
        type: u4
      - id: power
        type: f4
      - id: diffuse
        type: vector3
      - id: near_range
        type: f4
      - id: far_range
        type: f4
      - id: cone_in
        type: f4
      - id: cone_out
        type: f4

  dummy:
    seq:
      - id: min
        type: vector3
      - id: max
        type: vector3

  target:
    seq:
      - id: unknown
        type: u2
      - id: num_links
        type: u1
      - id: links
        type: u2
        repeat: expr
        repeat-expr: num_links

  joint:
    seq:
      - id: matrix
        type: matrix
      - id: id
        type: u4

  occluder:
    seq:
      - id: num_vertices
        type: u4
      - id: num_faces
        type: u4
      - id: vertices
        type: vector3
        repeat: expr
        repeat-expr: num_vertices
      - id: faces
        type: face
        repeat: expr
        repeat-expr: num_faces

  portal:
    seq:
      - id: num_vertices
        type: u1
      - id: normal
        type: vector3
      - id: d
        type: f4
      - id: flags
        type: u4
      - id: near_range
        type: f4
      - id: far_range
        type: f4
      - id: vertices
        type: vector3
        repeat: expr
        repeat-expr: num_vertices

  sector:
    seq:
      - id: flags
        type: u4
        repeat: expr
        repeat-expr: 2
      - id: num_vertices
        type: u4
      - id: num_faces
        type: u4
      - id: vertices
        type: vector3
        repeat: expr
        repeat-expr: num_vertices
      - id: faces
        type: face
        repeat: expr
        repeat-expr: num_faces
      - id: min
        type: vector3
      - id: max
        type: vector3
      - id: num_portals
        type: u1
      - id: portals
        type: portal
        repeat: expr
        repeat-expr: num_portals

  node:
    seq:
      - id: frame_type
        type: u1
      - id: visual_type
        type: u1
        if: frame_type == 1
      - id: visual_flags
        type: u1
        repeat: expr
        repeat-expr: 2
        if: frame_type == 1
      - id: parent_id
        type: u2
      - id: position
        type: vector3
      - id: scale
        type: vector3
      - id: rotation
        type: quat_wxyz
      - id: culling_flags
        type: u1
      - id: name_len
        type: u1
      - id: name
        type: str
        size: name_len
        encoding: ASCII
      - id: user_props_len
        type: u1
      - id: user_props
        type: str
        size: user_props_len
        encoding: ASCII
      - id: body
        type:
          switch-on: frame_type
          cases:
            1: visual_body
            2: light
            5: sector
            6: dummy
            7: target
            10: joint
            12: occluder
            17: emitor_body
            _: unknown_frame
