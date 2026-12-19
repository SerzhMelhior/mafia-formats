meta:
  id: mafia_effects_bin
  title: Mafia static particle effects
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: bin
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Chunk file (C_chunk): uint16 type, uint32 size, size includes the
  6-byte header.  Top-level type 0x64 contains effect chunks.
  Effect 0x3E8: S_matrix (16 floats) + int effect id, optionally a
  0x3E9 frame-name child chunk.  This spec keeps the optional child as
  raw bytes; top-level 0x3E9 chunks are decoded as frame names.

  Most packaged files are one 0x64 container.  Three shipped missions
  (MISE05, MISE13, MISE16) store an empty 0x64 header (size 6) followed by
  top-level 0x3E8/0x3E9 chunks; one (MISE17-VEZENI) keeps 59 trailing bytes
  after a normal container.  The spec reads sibling chunks after an empty
  header and keeps any other trailing bytes raw.

seq:
  - id: header
    type: chunk
  - id: sibling_chunks
    type: chunk
    repeat: eos
    if: (header.type == 0x64) and (header.size == 6)
  - id: trailing
    size-eos: true
    if: (header.type != 0x64) or (header.size != 6)

types:
  chunk:
    seq:
      - id: type
        type: u2
      - id: size
        type: u4
      - id: body
        type:
          switch-on: type
          cases:
            0x64: effects_file
            0x3E8: effect
            0x3E9: frame
            _: raw
        size: size - 6

  raw:
    seq:
      - id: data
        size-eos: true

  effects_file:
    seq:
      - id: chunks
        type: chunk
        repeat: eos

  matrix:
    seq:
      - id: values
        type: f4
        repeat: expr
        repeat-expr: 16

  effect:
    seq:
      - id: matrix
        type: matrix
      - id: effect_id
        type: s4
      - id: extra
        size-eos: true
        doc: optional nested 0x3E9 frame chunk or unknown bytes

  frame:
    seq:
      - id: name
        type: strz
        encoding: ASCII
        doc: NUL-terminated frame name
