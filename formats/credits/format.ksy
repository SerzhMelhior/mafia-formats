meta:
  id: mafia_credits
  title: Mafia credits
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\credits.def, read by G_LoadSaveClass::ExecuteCredits.  The file
  is a headerless array of fixed 0x8C-byte G_CreditsStruct records; the
  game computes numOfCredits = size / 0x8C and reads them all.

  Record:
    u32 type;             // CREDIT_*: 'A'..'H' in the low byte
    f32 y;                // 0 in the file; ParseCredits overwrites it
    u32 title;            // text database id (a pointer in memory)
    char text[0x40];      // first column
    char text2[0x40];     // second column

  The type selects the layout: A heading, B role/actor, C title and name
  under it, D title and name beside it, E two names, F title, G name and
  H heading line (PC only).  The original Unpacked file has 234 records;
  its text fields are Windows-1250 (Czech names).  The loose Russian
  table has 36 records and ASCII names.  All file y values are 0.
seq:
  - id: lines
    type: credit
    repeat: eos

types:
  credit:
    seq:
      - id: type
        type: u4
      - id: y
        type: f4
      - id: title_text_id
        type: u4
      - id: text
        type: str
        size: 64
        encoding: windows-1250
        pad-right: 0
      - id: text2
        type: str
        size: 64
        encoding: windows-1250
        pad-right: 0
