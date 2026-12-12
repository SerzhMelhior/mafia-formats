meta:
  id: mafia_playerpedia_def
  title: Mafia player encyclopedia
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\playerpedia.def, an editor table.  No Game.exe or LS3DF.dll string
  references it.  The file is 56 records of 0xA68 bytes; only four
  32-byte strings are non-zero, the rest of each record is zero:

    u32 id;              // 0
    char name[32];       // "Alice1.I3D"
    u32 unknown_24;      // 0
    char name2[32];      // the same model name
    char nick[32];       // "bleble" or empty
    u8 unknown_68[0x200];
    char model[32];      // the model name again
    u8 unknown_288[0x7e0];

  Record 0 is a dummy ("none" / "Chyba !!!").  The field meanings are not
  confirmed; only the structure is verified.
seq:
  - id: entries
    type: entry
    repeat: eos

types:
  entry:
    seq:
      - id: id
        type: u4
      - id: name
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0
      - id: unknown_24
        type: u4
      - id: name2
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0
      - id: nick
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0
      - id: unknown_68
        size: 0x200
      - id: model
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0
      - id: unknown_288
        size: 0x7e0
