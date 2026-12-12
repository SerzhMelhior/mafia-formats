meta:
  id: mafia_predmety_def
  title: Mafia items and weapons
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\predmety.def, read by LoadMaterialsFromBin into gameItemTable.  The
  file is a headerless array of fixed 0xBC-byte S_item_def records; the game
  computes numOfGameItems = size / 0xBC.

  An item has its name, flags, model, gun/fire animation numbers, sound and
  reload sound ids, kind, ammo/spare maxima, range/damage values and six
  8-byte fire steps (action, time, padding).  The shipped file has 35
  records; item 0 is "Prazdne ruce" (empty hands).
seq:
  - id: items
    type: item
    repeat: eos

types:
  fire_action:
    seq:
      - id: action
        type: s4
      - id: time
        type: u2
      - id: padding
        size: 2

  item:
    seq:
      - id: name
        type: str
        size: 32
        encoding: windows-1250
        pad-right: 0
      - id: flags
        type: u4
      - id: model
        type: str
        size: 40
        encoding: ASCII
        pad-right: 0
      - id: gun_anim
        type: s4
      - id: fire_anim
        type: s4
      - id: sound
        type: u4
      - id: reload_sound
        type: u4
      - id: kind
        type: s4
      - id: ammo_max
        type: u4
      - id: spare_max
        type: u4
      - id: unknown_68
        type: f4
      - id: min_range
        type: f4
      - id: best_range
        type: f4
      - id: range
        type: f4
      - id: power
        type: f4
      - id: unknown_7c
        type: f4
      - id: unknown_80
        type: f4
      - id: recoil
        type: f4
      - id: accuracy
        type: f4
      - id: fire
        type: fire_action
        repeat: expr
        repeat-expr: 6
