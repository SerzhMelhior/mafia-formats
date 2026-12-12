# DTA archive

Status: **verified**.

The game's archives are `A0.dta` ... `AC.dta` in the Mafia root, read through
`rw_data.dll` (`dtaCreate` / `dtaOpen` / `dtaRead`).  One archive holds
thousands of files in a single encrypted file table; each file is split into
compressed blocks.  `tools/dta.js` reproduces the reader and extracts every
file.

Sources:

- 010: `dta.bt`
- behaviour: `marvis-re:rw_data/rw_data.cpp` (`C_rw_data_inter`,
  `OpenFromDTA`, `dtaRead`, `DeCrypt`, `Decompression`, `WavDecompression`)
- legacy notes: MassaSnygga (kamalook.de) and the progamercity.net "Mafia DTA
  files format" tutorial

## Layout

```
char magic[4];              // "ISD0" = 0x30445349 (Mafia); "ISD1" = Chameleon
                            // encrypted S_DTAHEADER, 16 bytes:
u32  file_count;
u32  file_table_offset;
u32  file_table_size;       // file_count * 28
u32  checksum;              // sum of the 12 preceding bytes, less
                            // file_table_offset + 1; nothing checks it
```

The file table is at `file_table_offset` and is encrypted as one region:

```
S_FILES_IN[28]:
  union {
    u32 hash;               // (name_length << 16) | checksum
    struct { u16 name_checksum; u16 name_length; };
  };
  u32 header_offset;        // S_FILEHEADER followed by the full name
  u32 data_offset;          // header_offset + 32 + name_length
  char name_hint[16];       // the name's last 16 characters, uppercase
```

The table is sorted by `hash`; `OpenFromDTA` computes
`hash = (strlen(name) << 16) + sum(upper(name))` and binary-searches it.

At `header_offset`, encrypted with the same key:

```
S_FILEHEADER (32 bytes):
  u32      record_size;      // header + name + blocks and their size dwords
  u32      attributes;       // FILE_ATTRIBUTE_ARCHIVE, sometimes READONLY
  FILETIME timestamp;        // two u32, the packed file's last write time
  u32      size;             // unpacked size
  u32      block_count;
  u32      name_length_flags;// low 15 bits: name length; 0x8000 = encrypted
  u32      unknown_1c;       // 0x78 in most files, otherwise addresses
char name[name_length_flags & 0x7FFF];
```

`data_offset` points at `block_count` blocks:

```
u32 block_size;             // low 16: compressed size, including the type byte
                            // high 16: previous block's compressed size
u8  data[compressed_size];
```

Unpacked data is concatenated in block order; every block except the last
expands to `DTA_BLOCK_SIZE` = 0x8000 bytes.

## Encryption

Each region (header, file table, one file header with its name) is xored with
the archive's effective 64-bit key.  For every 8 bytes, dword 0 uses `key2`
and dword 1 uses `key1`; each byte is `~((~byte) ^ key_byte)`, which is a plain
xor.  The trailing 1-7 bytes use the key's first bytes.  The key is per
archive; all 12 shipped archives use one of these pairs:

| Archives | key1 | key2 |
| --- | --- | --- |
| A0, AB | `D8D0A975` | `467ACDE0` |
| A1 | `3D98766C` | `DE7009CD` |
| A2 | `82A1C97B` | `2D5085D4` |
| A3, A4, AC | `43876FEA` | `900CDBA8` |
| A5 | `DEAC5342` | `760CE652` |
| A6 | `64CD8D0A` | `4BC97B2D` |
| A7 | `D6FEA900` | `CDB76CE6` |
| A8 | `D8DD8FAC` | `5324ACE5` |
| A9 | `6FEE6324` | `ACDA4783` |
| AA | `5342760C` | `EDEAC652` |

A pair is accepted when `file_table_size == file_count * 28` and
`file_table_offset + file_table_size == file size`.

## Block types

| Type | Meaning |
| --- | --- |
| 0 | stored: the remaining `compressed_size - 1` bytes are the data |
| 1 | LZ (`Decompression`) |
| 8, 12, 16, 20, 24, 28, 32 | DPCM WAV (`WavDecompression`), table `(type - 8) / 4` |

The shipped archives contain 107652 blocks: 17177 stored, 53973 LZ and 36502
WAV blocks (13747 of type 8, 4066 of type 12, 4170 of type 16, 3138 of type
20, 1513 of type 24, 7912 of type 28 and 1956 of type 32).

## LZ stream

`Decompression` reads the whole block; `data[0]` is the type byte (1).  The
stream starts at `data[1]`:

- two bytes of flags, MSB first, cover 16 items;
- a clear flag copies one literal byte;
- a set flag reads two bytes: `offset = (b0 << 4) | (b1 >> 4)`;
  - `offset != 0`: copy `(b1 & 0x0F) + 3` bytes from `output - offset`;
  - `offset == 0`: copy `((b1 << 8) | b2) + 16` copies of byte `b3`, then
    advance four bytes.

Every 16 items the next two flag bytes are read.

## DPCM WAV

`data[0]` is the WAV block type; a 44-byte `S_WAVHEADER` follows at
`data[1]`.  When the first block's header matches the file's first header, it
is copied to the output; otherwise it is skipped.  Samples are then decoded
with one of seven 128-entry step tables (`wav_table` in `rw_data.cpp`,
`tools/dta_wav_table.json`).  A sample byte's low 7 bits index the table and
bit 7 is the sign.  `WavDecompression` branches on `channels` and on
`block_align / channels`: stereo and mono 16-bit sample pairs; when the
samples are not 16-bit, the rest of the block is LZ-coded instead.

A non-encrypted WAV file still has its first WAV header encrypted: `dtaRead`
decrypts `file_buffer + 1` for 44 bytes on block 0 when the file's
`DTA_ENCRYPTED` bit is clear.

## Kaitai

Kaitai cannot try per-archive key pairs or run the LZ/DPCM decoders, so
`format.ksy` exposes the magic, the four encrypted header dwords and the body.
The full reader is `tools/dta.js`:

```bash
node tools/dta.js list    A0.dta
node tools/dta.js check   A0.dta
node tools/dta.js extract A0.dta out/
```

Validation on the retail 1.2 install: 12 archives, 36594 files, 107652
blocks, 0 size mismatches after extraction (including `sounds\*.wav` and the
encrypted files).
