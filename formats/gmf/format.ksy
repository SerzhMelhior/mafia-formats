meta:
  id: mafia_gmf
  title: Mafia HUD font metrics
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: gmf
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\font<n><suffix>.gmf, loaded by G_IndicatorsClass::LoadFont.  The
  file is one fixed G_Font record, 0x101C = 4124 bytes: "GFnt", a zero
  dword, five floats (height, width, tex_height, spacing, top), then 256
  G_FontChar records of 16 bytes (u, v, u1, width).

  A glyph is the quad (u, v) .. (u1, v + tex_height) in the 256x256
  font<n><suffix>.tga atlas.  width is relative to height * width; a
  width below 0.001 means the font has no glyph and the engine advances
  0.3 of the text size.

  The language table (lang_xx.def) chooses the suffix and maps each text
  byte to a slot via chars[0x100]:
    lang_en / lang_cz / lang_de -> "_lat"
    lang_ru                     -> "_cyr"
  An empty font_suffix or a missing lang_xx.def uses the base
  font<n>.gmf.  The shipped base files are an older ASCII/CP1252-indexed
  set (codes 33..237); _lat and _cyr are compact 1-based sets (1..114 and
  1..183).  The Czech credits table always selects "_lat".

seq:
  - id: magic
    type: str
    size: 4
    encoding: ASCII
  - id: unknown_4
    type: u4
  - id: height
    type: f4
  - id: width
    type: f4
  - id: tex_height
    type: f4
  - id: spacing
    type: f4
  - id: top
    type: f4
  - id: chars
    type: font_char
    repeat: expr
    repeat-expr: 256

types:
  font_char:
    doc: One 16-byte glyph entry.
    seq:
      - id: u
        type: f4
      - id: v
        type: f4
      - id: u1
        type: f4
      - id: width
        type: f4
