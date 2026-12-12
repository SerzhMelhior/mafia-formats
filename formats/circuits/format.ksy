meta:
  id: mafia_circuits
  title: Mafia racing circuits
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\circuits.def, read by C_racing::LoadCircuits.  The file is a
  headerless array of fixed 0x88-byte S_circuit_def records; the game
  computes count = size / 0x88 and refuses a size that is not a multiple.

  Each record has the circuit's title and mission folder, the racer count
  (7 in every shipped record), a zero dword and two arrays of eight
  reference times in milliseconds (fast and slow, one per car class).

seq:
  - id: circuits
    type: circuit
    repeat: eos

types:
  fixed_ascii_32:
    seq:
      - id: text
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0

  circuit:
    seq:
      - id: name
        type: fixed_ascii_32
      - id: mission_name
        type: fixed_ascii_32
      - id: racer_count
        type: s4
      - id: unknown_44
        type: u4
      - id: fast_times
        type: u4
        repeat: expr
        repeat-expr: 8
      - id: slow_times
        type: u4
        repeat: expr
        repeat-expr: 8
