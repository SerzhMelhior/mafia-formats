meta:
  id: mafia_sounds_dat
  title: Mafia sound table
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: dat
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\sounds.dat, read by C_sound_table::LoadTables (version 2 only).
  The header has the next group/sound ids, the groups (0x24 bytes each,
  which the game skips) and the sounds.  A sound has an editor name, id,
  group, file count and parameter count, its files (length, name, chance)
  and up to four 0x24-byte parameter sets (type byte, three padding bytes
  and eight floats).

  The shipped file has 26 groups and 311 sounds; the names are Latin-1/
  Windows-1250 text.
seq:
  - id: version
    type: u4
  - id: next_group_id
    type: u4
  - id: next_sound_id
    type: u4
  - id: num_groups
    type: u4
  - id: groups
    type: sound_group
    repeat: expr
    repeat-expr: num_groups
  - id: num_sounds
    type: u4
  - id: sounds
    type: sound
    repeat: expr
    repeat-expr: num_sounds

types:
  sound_group:
    seq:
      - id: name
        type: str
        size: 32
        encoding: windows-1250
        pad-right: 0
      - id: id
        type: s4

  sound_param:
    seq:
      - id: type
        type: u1
      - id: padding
        size: 3
      - id: near_range
        type: f4
      - id: far_range
        type: f4
      - id: mid
        type: f4
      - id: mid_vol
        type: f4
      - id: in_angle
        type: f4
      - id: out_angle
        type: f4
      - id: volume
        type: f4
      - id: out_vol
        type: f4

  sound_file:
    seq:
      - id: name_len
        type: u4
      - id: name
        type: str
        size: name_len
        encoding: windows-1250
      - id: probability
        type: s4

  sound:
    seq:
      - id: name_len
        type: u4
      - id: name
        type: str
        size: name_len
        encoding: windows-1250
      - id: id
        type: s4
      - id: group
        type: s4
      - id: num_files
        type: u1
      - id: num_params
        type: u1
      - id: files
        type: sound_file
        repeat: expr
        repeat-expr: num_files
      - id: params
        type: sound_param
        repeat: expr
        repeat-expr: num_params
