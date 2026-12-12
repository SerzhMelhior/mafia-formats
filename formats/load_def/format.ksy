meta:
  id: mafia_load_def
  title: Mafia loading screens
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\load.def / load.ver, read by GM_LoadProgress::OnCreate.  The file
  is a headerless array of fixed 0x44-byte S_load_def records; the game
  reads at most LOAD_DEF_SIZE = 8000 bytes, computes
  count = read / 0x44 and finds the entry whose mission matches.

  Record: mission[32], picture[32], name_id (text database id, 0 for none).

  Shipped variants: load.def 6732 bytes = 99 records (aa.dta), load.ver
  6800 bytes = 100 records (a8.dta, opened first); the loose
  tables\load.def is a 112-record localisation.  The .ver differs from the
  .def in record 21's name id, record 25's picture/name and one extra last
  record (mise06-autodrom_mirror).
seq:
  - id: entries
    type: entry
    repeat: eos

types:
  fixed_ascii_32:
    seq:
      - id: text
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0

  entry:
    seq:
      - id: mission
        type: fixed_ascii_32
      - id: picture
        type: fixed_ascii_32
      - id: name_id
        type: u4
