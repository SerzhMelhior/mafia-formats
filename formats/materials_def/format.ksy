meta:
  id: mafia_materials_def
  title: Mafia surface materials
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\materials.def, read by LoadMaterialsFromBin.  The file is a
  headerless array of fixed 0x170-byte S_material_def records; the game
  computes numOfMaterials = size / 0x170.

  A record has the editor's Czech name, four sound ids, three strike
  sounds, the hole/particle ids, a zero 0xC4 block, friction/bounce and
  four bump values, three wheel/body particle ids, the grenade sound and
  15 unread ids.  The shipped file has 47 records; record 0 is "Neplatny".
seq:
  - id: materials
    type: material
    repeat: eos

types:
  material:
    seq:
      - id: name
        type: str
        size: 32
        encoding: windows-1250
        pad-right: 0
      - id: step_sound
        type: s4
      - id: shot_sound
        type: s4
      - id: cartridge_sound
        type: s4
      - id: shell_sound
        type: s4
      - id: strike_sounds
        type: s4
        repeat: expr
        repeat-expr: 3
      - id: hole
        type: s4
      - id: particle
        type: s4
      - id: unknown_44
        size: 0xc4
      - id: friction
        type: f4
      - id: bounce
        type: f4
      - id: bump_flat_max
        type: f4
      - id: bump_flat_min
        type: f4
      - id: bump_len_max
        type: f4
      - id: bump_len_min
        type: f4
      - id: bump_height_max
        type: f4
      - id: wheel_fast_particle
        type: s4
      - id: wheel_particle
        type: s4
      - id: body_particle
        type: s4
      - id: grenade_sound
        type: s4
      - id: unknown_134
        type: u4
        repeat: expr
        repeat-expr: 15
