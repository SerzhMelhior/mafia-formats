meta:
  id: mafia_voices_def
  title: Mafia voices
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\voices.def, read by LoadMaterialsFromBin.  The file is a
  headerless array of fixed 0xA4-byte S_voice_def records; the game
  computes numOfGameVoices = size / 0xA4.

  A record is a priority and 40 wave numbers, one per human voice_type;
  a zero means the voice has no sound for that type.  The shipped file has
  214 records.
seq:
  - id: voices
    type: voice
    repeat: eos

types:
  voice:
    seq:
      - id: priority
        type: u4
      - id: sounds
        type: u4
        repeat: expr
        repeat-expr: 40
