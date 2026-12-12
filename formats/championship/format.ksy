meta:
  id: mafia_championship
  title: Mafia racing championships
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\championship.def, read by C_racing::LoadChamps.  The file is a
  headerless array of fixed 0xB8-byte S_champ_def records; the game
  computes count = size / 0xB8 and refuses a size that is not a multiple.

  A record names the championship by a text database id, gives the
  opponent count, difficulty, allowed car classes, the winner's bonus car,
  the circuit count, and four ten-element arrays: circuit indices, laps,
  opponent car indices and opponent name text ids.  Only the first
  circuit_count circuits and the first count opponents are used.

seq:
  - id: championships
    type: championship
    repeat: eos

types:
  championship:
    seq:
      - id: name_text
        type: u4
      - id: count
        type: u4
      - id: difficulty
        type: u4
      - id: car_classes
        type: u4
      - id: bonus_car
        type: u4
      - id: circuit_count
        type: u4
      - id: circuits
        type: u4
        repeat: expr
        repeat-expr: 10
      - id: laps
        type: u4
        repeat: expr
        repeat-expr: 10
      - id: opponent_cars
        type: u4
        repeat: expr
        repeat-expr: 10
      - id: opponent_names
        type: u4
        repeat: expr
        repeat-expr: 10
