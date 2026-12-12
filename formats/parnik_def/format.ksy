meta:
  id: mafia_parnik_def
  title: Mafia steamship routes
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\parnik.def, read by C_bridge::LoadData.  The file starts with
  two ints (routes = 4, nodes = 7), then the fixed PARNIK_ROUTES *
  PARNIK_NODES = 28 route nodes.  The counts are read but the game always
  reads sizeof(uzly), so the array is fixed at 4 x 7.

  A node is 0x18 bytes: position (3 floats) and direction (3 floats).
  The four routes are the two steamships' paths.

seq:
  - id: routes
    type: u4
  - id: nodes
    type: u4
  - id: routes_data
    type: route
    repeat: expr
    repeat-expr: 4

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
      - id: dir
        type: vector3

  route:
    seq:
      - id: nodes
        type: node
        repeat: expr
        repeat-expr: 7
