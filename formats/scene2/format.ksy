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
  Parent nodes store children back-to-back in the payload.
  Unknown payloads are preserved as raw bytes.  Actor-specific payloads
  (0xAE24) are raw in this version; see scene2.bt for the full decoders.

seq:
  - id: nodes
    type: node
    repeat: eos

types:
  node:
    seq:
      - id: tag
        type: u2
      - id: size
        type: u4
        doc: includes the 6-byte header
      - id: body
        type:
          switch-on: tag
          cases:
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
            0x002D: vector_node
            0x002C: vector_node
            0x2012: string_node
            0x4050: bbox_node
            0x4090: tag4_node
            0x4000: container_node
            0x4010: container_node
            0xAE20: container_node
            0xAE21: container_node
            0xAE02: container_node
            0xAE50: container_node
            0xAE22: u32_node
            0xAE23: string_node
            0xAE24: raw
            0xAE03: tshift_node
            0xAE51: init_script
            0xAEF0: weather_params
            0xAEF1: weather_dummies
            _: raw
        size: size - 6

  raw:
    seq:
      - id: data
        size-eos: true

  container_node:
    seq:
      - id: children
        type: node
        repeat: eos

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
        doc: mission comment/copyright text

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

  # S_bbox: min then max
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
