meta:
  id: mafia_check_bin
  title: Mafia walking-path nodes
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: bin
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Walking-path web (C_web_path::LoadNodes).  All nodes come first, then
  the connections, node by node: each node declares num_conns and the
  connections for node i follow the whole node array.

seq:
  - id: magic
    type: u4
    doc: 0x01ABCEDF
  - id: num_nodes
    type: u4
  - id: nodes
    type: node
    repeat: expr
    repeat-expr: num_nodes
  - id: links
    type: link_group
    repeat: expr
    repeat-expr: num_nodes

types:
  vector3:
    seq:
      - id: x
        type: f4
      - id: y
        type: f4
      - id: z
        type: f4

  node:
    seq:
      - id: pos
        type: vector3
      - id: flags
        type: u2
        doc: WEBF_*
      - id: id
        type: u2
      - id: width_cm
        type: u2
      - id: unknown_width_high
        type: u2
      - id: unknown_14
        type: u4
      - id: conns_ptr
        type: u4
        doc: runtime pointer, overwritten on load
      - id: max_conns
        type: u1
      - id: num_conns
        type: u1

  connection:
    seq:
      - id: node
        type: u2
      - id: flags
        type: u2
      - id: distance
        type: f4

  link_group:
    seq:
      - id: connections
        type: connection
        repeat: expr
        repeat-expr: _root.nodes[_index].num_conns
