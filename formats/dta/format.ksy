meta:
  id: mafia_dta
  title: Mafia DTA archive
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: dta
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  DTA archive (A0.dta ... AC.dta).  "ISD0" = 0x30445349 (Mafia);
  "ISD1" appears in Chameleon and is out of scope.

  The header, file table and every file header are xored with one
  per-archive 64-bit key, and the file data is stored in blocks that may
  be LZ-coded or DPCM-coded WAV.  Kaitai can expose the plaintext magic
  and the encrypted regions, but it cannot try the known key pairs or run
  the decompressors, so the header dwords and the body stay raw here.
  tools/dta.js implements the whole reader: it finds the key, decrypts
  the table and metadata, decompresses the blocks and extracts all 36594
  files from the 12 shipped archives with no size mismatches.

  Layout (rw_data.dll, marvis-re a43eac0):
    magic[4], encrypted S_DTAHEADER { file_count, file_table_offset,
    file_table_size, checksum }, the file table of file_count 28-byte
    S_FILES_IN entries, then per file an S_FILEHEADER (32 bytes), its
    full name, and block_count blocks.  Each block is a u32 size dword
    (compressed size in the low 16 bits, the previous block's in the high
    16) and the compressed bytes.  The first byte is the type: 0 stored,
    1 LZ, 8/12/16/20/24/28/32 DPCM WAV.  See formats/dta/README.md.

seq:
  - id: magic
    type: str
    size: 4
    encoding: ASCII
  - id: header_ciphertext
    type: u4
    repeat: expr
    repeat-expr: 4
  - id: body
    size-eos: true
