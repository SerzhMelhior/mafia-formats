meta:
  id: mafia_6ds
  title: Mafia 6DS shadow mesh
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: 6ds
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Shadow mesh: header, shared vertex/face buffers, then links to 4DS nodes.

seq:
  - id: magic
    type: str
    size: 4
    encoding: ASCII
  - id: version
    type: u2
    doc: 2 Mafia, 12 HD2, 13 Chameleon
  - id: timestamp_low
    type: u4
  - id: timestamp_high
    type: u4
  - id: num_vertices
    type: u2
  - id: num_vertex_indices
    type: u2
  - id: num_links
    type: u2
  - id: vertices
    type: vertex
    repeat: expr
    repeat-expr: num_vertices
  - id: faces
    type: face
    repeat: expr
    repeat-expr: num_vertex_indices / 3
  - id: links
    type: link
    repeat: expr
    repeat-expr: num_links

types:
  vertex:
    seq:
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4

  face:
    seq:
      - id: a
        type: u2
      - id: b
        type: u2
      - id: c
        type: u2

  link:
    seq:
      - id: num_vertices
        type: u4
      - id: num_faces
        type: u4
      - id: name_len
        type: u1
      - id: name
        type: str
        size: name_len
        encoding: ASCII
