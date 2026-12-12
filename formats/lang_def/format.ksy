meta:
  id: mafia_lang_def
  title: Mafia language table
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: def
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\lang_<xx>.def, loaded by G_IndicatorsClass::LanguageSelect.  The
  file is one fixed 0x238 = 568-byte S_language record:

    char   magic[4];        // "Lang"
    u32    language;        // two letters, the first in the low byte
    char   name[0x20];      // "English", "Russian", ...
    char   font_suffix[8];  // "_lat" or "_cyr"
    u32    num_chars;       // 0x100
    u32    unknown_34;      // 0
    u16    chars[0x100];    // text byte -> GMF glyph slot

  The suffix selects the font files (font<n><suffix>.gmf/.tga).  chars:
  0 = no glyph; 1..0xff = a glyph; above 0xff = an accent composite, the
  high byte the accent glyph (& 0x7f), bit 15 lowers it by .12 of the size,
  and the low byte the base glyph (0 for an accent alone).

  The shipped tables: lang_en and lang_de are identical (Windows-1252);
  lang_cz differs in 34 bytes (Windows-1250, Czech composites); lang_ru is
  Windows-1251 with no composites.  lang_cz is also used for the credits
  in every language.

seq:
  - id: magic
    type: str
    size: 4
    encoding: ASCII
  - id: language
    type: u4
  - id: name
    type: fixed_ascii_32
  - id: font_suffix
    type: fixed_ascii_8
  - id: num_chars
    type: u4
  - id: unknown_34
    type: u4
  - id: chars
    type: u2
    repeat: expr
    repeat-expr: 256

types:
  fixed_ascii_32:
    seq:
      - id: text
        type: str
        size: 32
        encoding: ASCII
        pad-right: 0

  fixed_ascii_8:
    seq:
      - id: text
        type: str
        size: 8
        encoding: ASCII
        pad-right: 0
