meta:
  id: mafia_dat
  title: Mafia DAT dialogue face animation
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: dat
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Dialogue face animation.  8-byte header followed by 8-byte frames.
  Empty files (0 bytes) are valid and ignored by the game; this spec
  leaves `file` undefined for them.

seq:
  - id: file
    type: file
    if: _io.size >= 8

types:
  file:
    seq:
      - id: num_frames
        type: u4
        doc: number of frames after the header
      - id: unknown
        type: u4
        doc: always 1 in shipped files
      - id: frames
        type: frame
        repeat: expr
        repeat-expr: num_frames

  frame:
    seq:
      - id: mouth_weight
        type: u1
        doc: 0 closed, 255 open
      - id: mouth_level_a
        type: u1
        doc: level 1 vs 2 of the open mouth
      - id: mouth_level_b
        type: u1
        doc: level 3 vs 4 of the closed mouth
      - id: eye_level_a
        type: u1
        doc: level 1 vs 2 of eye region 1
      - id: eye_weight
        type: u1
        doc: 0 closed, 255 open
      - id: eye_level_b
        type: u1
        doc: level 1 vs 2 of eye region 2
      - id: unknown_6
        type: u1
      - id: unknown_7
        type: u1
