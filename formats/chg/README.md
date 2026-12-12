# Cutscene and difficulty

Status: **verified**.

`Unpacked\DIFF\*.chg` files are chunk files read by `C_game::LoadDiffData`
(and written by the mission editor).  A mission script calls
`LOADDIFFERENCES <name>`; the game opens `diff\<name>` and adds the frames,
actors and scripts in the file to the mission.

Sources:

- 010: `chg.bt`
- behaviour: `marvis-re:game/mission/game.cpp` (`C_game::LoadDiffData`),
  `game/actors/*` (`LoadData` of C_human, C_detector, C_door, C_dyn_object,
  C_entity), `game/mission/C_program.cpp` (`LoadSourceCode`),
  `game/RamCompress.cpp` (COMP), `game/vehicles/C_car.h` (STCars)
- legacy notes: `CHG_structure.docx` and `CHG.hexpat`

## Chunks

The whole file is one `CT_DIFF` chunk (`file_sign` = 0x04D2 = 1234):

```
u16 file_sign;              // 0x04D2
u32 file_size;              // end of the chunk section
block[]:
  u16 sign;
  u32 size;                 // includes these 6 bytes
```

| Sign | Name | Contents |
| --- | --- | --- |
| 100 | `CT_DIFF_FRAME` | `u32 frame_type`, a frame head, a type payload |
| 200 | `CT_DIFF_FRAME_ACTOR` | `u32 actor_type`, the actor's data |
| 300 | — | a name string; `LoadDiffData` has no case for it |
| 400 | `CT_DIFF_ACTOR` | frame name, `u32 actor_type`, the actor's data |
| 500 | `CT_DIFF_PROGRAMS` | `C_program::LoadSourceCode` records |

The frame head is `position` (3 floats), `scale` (3 floats), `rotation`
(quaternion w,x,y,z), `name` and `parent_name` (length + bytes).

## Block 100: frames

`frame_type` is `I3D_FRAME_TYPE`:

| Type | Frame | Payload after the head |
| --- | --- | --- |
| 2 | `FRAME_LIGHT` | light type, diffuse (3 floats) + power, on, range (2), cone (2), mode, sector count, sectors |
| 4 | `FRAME_SOUND` | file name, sound type, on, range (4 floats), cone (2), volume, out volume, loop, frequency |
| 6 | `FRAME_DUMMY` | none |
| 9 | `FRAME_MODEL` | model file name |

Each light sector is a string plus the stored terminator byte (the loader
reads `length + 1` bytes).

## Blocks 200 and 400: actors

`actor_type` is `ACTOR_*` from `C_actor.h`; block 400 adds the target frame's
name first and then uses the same payloads.

| Type | Actor | Payload |
| --- | --- | --- |
| 1 | `ACTOR_ACTOR` | none |
| 2 | `ACTOR_PLAYER` | `C_human::LoadData`: version 6 (human type, voice type, 16 properties) or version 5 (no voice type) |
| 4 | `ACTOR_CAR` | version 1, compressed size, COMP block with RLE-coded STCars |
| 5 | `ACTOR_DETECTOR` | version, human types, script source |
| 6 | `ACTOR_DOOR` | `C_door::LoadData`, version 8 (see below) |
| 9 | `ACTOR_DYN_OBJECT` | version 17, density, friction, side friction, restitution, is-cylinder |
| 27 | `ACTOR_ENTITY` | `C_human` data, entity version, script source |
| 33 | `ACTOR_ACTOR_SHOT` | none |

`C_program::LoadSourceCode` is `u8 version`, then name and source, each a
`u32 length` plus its bytes.  In shipped files the entity's name and source
are empty (the record is 83 bytes; the 79-byte form is human version 5).

`C_door::LoadData` reads `u32 version`, then `passive` (version >= 7),
`open_away` (>= 6), `reverse` (>= 5), max angle, open, locked, open speed,
close speed, three 16-byte sound names, and `in_omni_sector` (version >= 8).

### Car COMP

`C_car::SaveData` stores `u32 version = 1`, `u32 compressed_size`, then
`S_compress_header`:

```
u32 magic;                  // 'COMP' = 0x504D4F43
u32 uncompressed_size;      // 0x111D, or 0x1121 with 4 filler bytes
u32 packed_size;            // includes this 13-byte header
u8  escape;                 // 3 in all shipped blocks
u8  packed[packed_size - 13];
```

A byte equal to `escape` is followed by the repeated byte and the run length;
every other byte is itself.  The result is an `STCars` structure (see
`marvis-re:game/vehicles/C_car.h`).  Kaitai exposes the header and the packed
bytes; `tools/chg.js` expands all 98 shipped car blocks.

## Block 300

Only `dif10e1.chg` has one, a name `"Box211"`.  `LoadDiffData` tests only
100, 200, 400 and 500, so the game ignores it; it is an editor artifact.

## Trailing bytes

14 files have bytes after `file_size` (4 to 1000 bytes).  `C_chunk` bounds the
outer chunk with `file_size`, so the game never reads them; they are leftovers
of an earlier, longer save (script text and sound names are visible in some).
Kaitai exposes them as `appendix`.

## Validation

All 92 shipped files parse with no trailing bytes inside the decoded blocks:
5606 chunks (4148 frames, 1178 frame actors, 1 name block, 190 linked actors,
89 script blocks with 971 records).  Frame types 2/4/6/9 and actor types
1/2/4/5/6/9/27/33 all use the layouts above; every COMP block is version 1,
magic `COMP`, escape 3.

## Kaitai

`formats/chg/format.ksy` decodes the whole chunk tree.  It cannot expand the
COMP RLE; use it for the block/actor inventory and `tools/chg.js` for the car
payloads:

```bash
node tools/chg.js list  dif01a.chg
node tools/chg.js check dif01a.chg
node tools/chg.js cars  dif01a.chg out/
```
