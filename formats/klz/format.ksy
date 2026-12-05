meta:
  id: mafia_klz
  title: Mafia collision tree
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: klz
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Collision tree.  Header, frame offsets, frames, then the level data at
  dataOffset.  The level arrays are stored sequentially in the order
  faces, AABBs, XTOBBs, cylinders, OBBs, spheres, vertices, then cells.

seq:
  - id: magic
    type: str
    size: 4
    encoding: ASCII
  - id: version
    type: u4
  - id: data_offset
    type: u4
  - id: num_frames
    type: u4
  - id: unknown_10
    type: u4
  - id: unknown_14
    type: u4
  - id: frame_offsets
    type: u4
    repeat: expr
    repeat-expr: num_frames
  - id: frames
    type: frame
    repeat: expr
    repeat-expr: num_frames

instances:
  level:
    pos: data_offset
    type: level

types:
  vector3:
    seq:
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4

  matrix:
    seq:
      - id: values
        type: f4
        repeat: expr
        repeat-expr: 16

  frame:
    seq:
      - id: flags
        type: u4
      - id: name
        type: strz
        encoding: ASCII
      - id: padding
        type: u1
        repeat: expr
        repeat-expr: (4 - ((name.length + 1) % 4)) % 4

  face:
    seq:
      - id: flags
        type: u4
      - id: vertices
        type: u4
        repeat: expr
        repeat-expr: 3
      - id: normal
        type: vector3
      - id: d
        type: f4

  aabb:
    seq:
      - id: flags
        type: u4
      - id: frame
        type: u4
      - id: min
        type: vector3
      - id: max
        type: vector3

  xtobb:
    seq:
      - id: flags
        type: u4
      - id: frame
        type: u4
      - id: bbox_min
        type: vector3
      - id: bbox_max
        type: vector3
      - id: ext_min
        type: vector3
      - id: ext_max
        type: vector3
      - id: matrix
        type: matrix
      - id: inverse_matrix
        type: matrix

  cylinder:
    seq:
      - id: flags
        type: u4
      - id: frame
        type: u4
      - id: x
        type: f4
      - id: z
        type: f4
      - id: radius
        type: f4

  obb:
    seq:
      - id: flags
        type: u4
      - id: frame
        type: u4
      - id: ext_min
        type: vector3
      - id: ext_max
        type: vector3
      - id: matrix
        type: matrix
      - id: inverse_matrix
        type: matrix

  sphere:
    seq:
      - id: flags
        type: u4
      - id: frame
        type: u4
      - id: pos
        type: vector3
      - id: radius
        type: f4

  volref:
    seq:
      - id: value
        type: u4
    instances:
      offset:
        value: value & 0x00FFFFFF
      type:
        value: value >> 24

  cell:
    seq:
      - id: num_volumes
        type: u4
      - id: volumes_offset
        type: u4
      - id: flags_offset
        type: u4
      - id: max_y
        type: f4
      - id: refs
        type: volref
        repeat: expr
        repeat-expr: num_volumes
      - id: flags
        type: u1
        repeat: expr
        repeat-expr: num_volumes
      - id: padding
        type: u1
        repeat: expr
        repeat-expr: (4 - (num_volumes % 4)) % 4

  level:
    seq:
      - id: min_x
        type: f4
      - id: min_z
        type: f4
      - id: max_x
        type: f4
      - id: max_z
        type: f4
      - id: cell_size_x
        type: f4
      - id: cell_size_z
        type: f4
      - id: width
        type: s4
      - id: height
        type: s4
      - id: dyn_cell_size
        type: f4
      - id: grid_x_ptr
        type: u4
      - id: grid_z_ptr
        type: u4
      - id: cells_ptr
        type: u4
      - id: num_faces
        type: u4
      - id: faces_ptr
        type: u4
      - id: num_xtobbs
        type: u4
      - id: xtobbs_ptr
        type: u4
      - id: num_aabbs
        type: u4
      - id: aabbs_ptr
        type: u4
      - id: num_spheres
        type: u4
      - id: spheres_ptr
        type: u4
      - id: num_obbs
        type: u4
      - id: obbs_ptr
        type: u4
      - id: num_cylinders
        type: u4
      - id: cylinders_ptr
        type: u4
      - id: num_vertices
        type: u4
      - id: vertices_ptr
        type: u4
      - id: grid_x
        type: f4
        repeat: expr
        repeat-expr: width + 1
      - id: grid_z
        type: f4
        repeat: expr
        repeat-expr: height + 1
      - id: unknown_after_grid
        type: u4
      - id: faces
        type: face
        repeat: expr
        repeat-expr: num_faces
      - id: aabbs
        type: aabb
        repeat: expr
        repeat-expr: num_aabbs
      - id: xtobbs
        type: xtobb
        repeat: expr
        repeat-expr: num_xtobbs
      - id: cylinders
        type: cylinder
        repeat: expr
        repeat-expr: num_cylinders
      - id: obbs
        type: obb
        repeat: expr
        repeat-expr: num_obbs
      - id: spheres
        type: sphere
        repeat: expr
        repeat-expr: num_spheres
      - id: vertices
        type: vector3
        repeat: expr
        repeat-expr: num_vertices
      - id: unknown_after_vertices
        type: u4
      - id: cells
        type: cell
        repeat: expr
        repeat-expr: width * height
