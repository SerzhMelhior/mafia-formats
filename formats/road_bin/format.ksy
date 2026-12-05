meta:
  id: mafia_road_bin
  title: Mafia road network
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: bin
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Car road network: version 2, crossings (0xEC bytes each), then nodes
  (0x18 bytes each).

seq:
  - id: version
    type: u4
  - id: num_crossings
    type: u4
  - id: crossings
    type: crossing
    repeat: expr
    repeat-expr: num_crossings
  - id: num_nodes
    type: u4
  - id: nodes
    type: node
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

  lane:
    seq:
      - id: count
        type: u2
      - id: type
        type: u1
      - id: padding
        type: u1
      - id: width
        type: f4

  lanes:
    seq:
      - id: cross
        type: u2
        doc: 0xFFFF for none
      - id: padding
        type: u2
      - id: distance
        type: f4
      - id: angle
        type: f4
      - id: unknown_c
        type: u1
      - id: unknown_d
        type: u1
      - id: capacity
        type: u2
      - id: count
        type: u2
      - id: unknown_12
        type: u1
        repeat: expr
        repeat-expr: 2
      - id: lanes
        type: lane
        repeat: expr
        repeat-expr: 4

  crossing:
    seq:
      - id: pos
        type: vector3
      - id: semaphore
        type: u1
      - id: padding
        type: u1
        repeat: expr
        repeat-expr: 3
      - id: speed
        type: f4
      - id: conns
        type: u2
        repeat: expr
        repeat-expr: 4
      - id: lanes
        type: lanes
        repeat: expr
        repeat-expr: 4

  node:
    seq:
      - id: pos
        type: vector3
      - id: speed
        type: f4
      - id: conns
        type: u2
        repeat: expr
        repeat-expr: 2
      - id: cross0
        type: u2
      - id: cross1
        type: u2
