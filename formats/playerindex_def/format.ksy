meta:
  id: mafia_playerindex_def
  title: Mafia player civilian models
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\playerindex.def, read by G_CarDatabase::Init.  The file is a
  headerless array of fixed 0x24-byte S_player_index records; the game
  computes num_players = size / 0x24.

  Record: model[32] ("civil02.i3d") and flags, the bit mask that
  GetPlayerCivilMaskByModel returns.  The shipped file has 66 records;
  the flags values are 0x1, 0x2, 0x4, 0x6, 0x8, 0xC, 0x10, 0x12, 0x20,
  0x40 and 0x20000.
seq:
  - id: players
    type: player
    repeat: eos

types:
  player:
    seq:
      - id: model
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0
      - id: flags
        type: u4
