# Script patch files (`PATCH\a1.bin` .. `a4.bin`)

Status: **verified**.

The four `PATCH\a*.bin` files carry script changes for shipped missions.
`InitSystem` calls `LoadPatchFile` on each; `TryChangeProgramData` applies a
change when its mission, program and frame match the active script.  Each
file is one `CT_PROG_CHANGES` chunk.

Sources:

- 010: `patch.bin.bt`
- behaviour: `marvis-re:game/mission/C_program.cpp` (`LoadPatchFile`,
  `ReadPatchString`, `TryChangeProgramData`),
  `marvis-re:game/Main.cpp` (`LoadPatchFile("patch\\aN.bin")`)

## Chunk

```text
u16 type;          // 0x64 = CT_PROG_CHANGES
u32 size;          // includes the 6-byte header; equals the file size
change[]:
  u32 mission_len;  u8 mission[mission_len];
  u32 program_len;  u8 program[program_len];
  u32 frame_len;    u8 frame[frame_len];
  u32 source_len;   u8 source[source_len];
```

The changes continue until `size`.  The strings include their trailing NUL;
`program` is empty in all 1.2 changes.

Every byte of a change's strings is XORed with

```text
key = 0x85 + (change_index % 13)
```

where the index starts at 0.  `LoadPatchFile` reads the four lengths and
`ReadPatchString` applies the key.  The Kaitai spec exposes the encrypted
bytes; `tools/patch.js` decodes them:

```bash
node tools/patch.js list    Unpacked/PATCH/a1.bin
node tools/patch.js check   Unpacked/PATCH/a1.bin
node tools/patch.js extract Unpacked/PATCH/a1.bin out/
```

## Changes

| File | Size | Changes |
| --- | ---: | ---: |
| `a1.bin` | 16841 | 7 |
| `a2.bin` | 4607 | 3 |
| `a3.bin` | 8040 | 4 |
| `a4.bin` | 12625 | 4 |
| total | | 18 |

Examples:

- `a1` #0 — mission `mise20-galery`, empty program, frame
  `aktivace prvni mistnosti`, 255-byte source;
- `a1` #3 — mission `mise15-mesto`, frame `Lucas`, 9034 bytes;
- `a2` #0 — mission `freeride-extreme`, frame `invisible`, 1740 bytes;
- `a3` #0 — mission `_patch\mise09-prejimka`, frame `Paulie`, 5882 bytes;
- `a4` #0 — mission `mise07-sara`, frame `Sara`, 11415 bytes.

The comment in `C_program.cpp` mentions 23 changes; this retail 1.2 data set
has 18 (7 + 3 + 4 + 4).  The missions `_patch\...` in `a3` are patch paths,
not the ordinary mission folders.

`PATCH\version.txt` is the two-letter data language and is covered by
`mafia.pc.version_txt`.

## Validation

- All four files have type 0x64, `size` equal to the file length, and the
  changes consume exactly to `size`.
- `tools/patch.js check` reports 7/3/4/4 changes and no empty source.
- The Kaitai spec and `patch.bin.bt` parse the chunk and all four strings.
