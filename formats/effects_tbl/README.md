# Effects table (`effects.tbl`)

Status: **verified**.

`tables\effects.tbl` holds the particle effects (the game's messages call it
"Effects.bin"; PC only).  `C_effects::Load` opens it as a chunk file and
reads consecutive `CT_EFFECT` chunks; each effect, part and subpart reads its
own nested chunks.

Sources:

- 010: `effects.tbl.bt`
- behaviour: `marvis-re:game/mission/C_effects.cpp` (`C_effects::Load`),
  `marvis-re:game/mission/C_effects.h` (`C_effect`, `C_effect_part`,
  `C_effect_subpart` and their `Load` methods)
- chunk reader: `marvis-re:game/C_chunk.h` (`C_chunk`, `ReadString`)

## Chunks

Every chunk is a 6-byte header and a payload; `size` includes the header:

```
u16 type;
u32 size;
u8  payload[size - 6];
```

| Type | Name | Payload |
| ---: | --- | --- |
| 0x64 | `CT_EFFECT` | nested chunks (an effect) |
| 0x65 | `CT_EFFECT_PART` | nested chunks (a part) |
| 0x66 | `CT_EFFECT_SUBPART` | nested chunks (a subpart) |
| 0x67 | `CT_EFFECT_NAME` | NUL-terminated name |
| 0x68 | `CT_EFFECT_MODEL` | the effect's `.I3D` file |
| 0x69 | `CT_EFFECT_FRAME` | the part's frame in that model |
| 0x6A | `CT_EFFECT_PARAMS` | parameters, layout depends on the item |
| 0x6B | — | direction/gravity |
| 0x6C | — | scale vectors |
| 0x6D | — | burst count |
| 0x6E | — | local flags |

A string payload is the text plus its NUL.  The reader takes at most 999
bytes of the chunk and assigns them to a C string.

## Parameters

`0x6A` is read by the item's `Load`, so it has three layouts:

- effect (24 bytes): `offset` vector, `offset_spread` vector;
- part (80 bytes): `offset`, `offset_spread`, `speed`, `speed_spread`,
  `scale`, `scale_spread`, `transparency`, `transparency_spread`, `rate`,
  `rate_fall`, `fall_delay`, `repeats`, `restart_delay`, `blend`,
  `variant`, `flags`;
- subpart (72 bytes): `dir`, `dir_spread`, `rot_speed`, `duration`,
  `duration_range`, `scale`, `scale_range`, `transparency`,
  `transparency_range`, `speed_change`, `speed_change_range`, `flags`.

In the part and subpart params the stored `scale`/`scale_range` are single
floats (the C++ reads `sizeof(float)` into the vector's `x`); the `0x6C`
chunks carry full vectors.

The specialised chunks also depend on the item:

| Type | Effect | Part | Subpart |
| --- | --- | --- | --- |
| 0x6B | — | `dir`, `dir_spread` | `gravity` float |
| 0x6C | — | `scale`, `scale_spread` | `scale`, `scale_range` |
| 0x6D | — | `burst` | — |
| 0x6E | `local_dir`, `local_pos` bytes | — | — |

`local_dir` turns the emitter's direction by the parent frame's matrix;
`local_pos` turns its position and offset the same way.

## Shipped table

`effects.tbl` is 72391 bytes:

- 93 effects (`0x64`), 169 parts (`0x65`), 261 subparts (`0x66`);
- 259 names, 93 models, 169 frames;
- 523 parameter chunks (93 + 169 + 261), 430 `0x6B`, 430 `0x6C`,
  169 `0x6D`, 93 `0x6E`;
- every effect/part/subpart body is tiled exactly by its child chunks:
  no padding, no unknown type.

## `EFFECTS.TXT`

The companion text file lists the effects one per line:

```
0 - blood
1 - hit_stonewall
...
91 - FMV pistol_muzzle_flash
```

It has 92 lines and matches the top-level effect names 0..91.  The table has
one more effect, index 92, `fire menu`, which the text file omits.  No game
binary references `EFFECTS.TXT` (only `effects.tbl` is in `Game.exe`), so it
is a tool/index artifact, not a game input.  The line format is
`<index> - <name>` with CRLF endings.

## Validation

- The Kaitai spec walks the tree: 93/169/261 items and the type counts above.
- `effects.tbl.bt` decodes the same tree with the item-specific params.
- Strings are ASCII; no chunk is left over.
