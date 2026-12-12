meta:
  id: mafia_particles_def
  title: Mafia car particle emitters
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\particles.def, read by LoadMaterialsFromBin and used by
  C_car::LoadParticles.  The file is a headerless array of fixed
  0xA4-byte S_particle_def records; the game computes
  numOfGameParticles = size / 0xA4.

  A record names the particle model and gives its I3D_emitor parameters:
  emit/life times and ranges, growth, position/direction randomness,
  direction timing, fade in/out, velocity and end velocity, flags,
  max particles, two world-space bytes, rotation speeds, scale and the
  start/end colours.  The shipped file has 23 records; record 0 is blank.
seq:
  - id: particles
    type: particle
    repeat: eos

types:
  particle:
    seq:
      - id: name
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0
      - id: emit_time
        type: u4
      - id: emit_time_rnd
        type: u4
      - id: life_time
        type: u4
      - id: life_time_rnd
        type: u4
      - id: grow_1
        type: f4
      - id: grow_2
        type: f4
      - id: pos_rnd
        type: f4
      - id: dir_rnd
        type: f4
      - id: dir_time
        type: u4
      - id: dir_time_rnd
        type: u4
      - id: dir_time_stray
        type: f4
      - id: fade_in
        type: f4
      - id: fade_out
        type: f4
      - id: velocity
        type: f4
        repeat: expr
        repeat-expr: 3
      - id: velocity_end
        type: f4
        repeat: expr
        repeat-expr: 3
      - id: flags
        type: u4
      - id: max_particles
        type: s4
      - id: velocity_world
        type: u1
      - id: velocity_end_world
        type: u1
      - id: padding
        size: 2
      - id: unknown_78
        type: u4
      - id: rot_speed_1
        type: f4
      - id: rot_speed_2
        type: f4
      - id: scale
        type: f4
      - id: unknown_88
        type: u4
      - id: color
        type: f4
        repeat: expr
        repeat-expr: 3
      - id: color_end
        type: f4
        repeat: expr
        repeat-expr: 3
