# 4DS model

Status: **verified** for Mafia versions 27 and 29.

Model and mesh format: frames, geometry, materials and textures.  The
Kaitai spec decodes every Mafia layout part: materials and texture names,
all LODs and face groups, vertices/normals/UVs, singlemesh and morph data,
lights, sectors, dummies, targets, joints, occluders, portals, mirrors,
lenses, projectors and billboards.

Checked on all **3329** shipped Mafia files: **129348 nodes**, every file
consumes exactly to EOF.  Eight models have one trailing zero byte; one
model (`zaclon01.4ds`) stores frame type 39, which the engine refuses
(`FRAME_LAST` is 18) and the spec keeps as raw.

## 4DSExtender block

The retail skin block gives each vertex one joint, optionally blended with
that joint's parent: two weights.  [4DSExtender][ext] (`four_weights.asi`)
teaches Mafia 1.2 to use four weights by keeping the retail block as the game
reads it and appending the remaining painted influences in a `4EXT` block at
the end of the file:

```
"4EXT"  u8 version (1)  u16 frame count
per frame:  u16 frame index (1-based)  u8 lod count
  per lod:  u32 vertex count
    per vertex:  u8 influence count
                 influence count x (u8 group, f32 weight)
```

- A vertex row lists every painted influence **except** the retail owner; the
  owner's share stays in the retail block.  Weights are the painted values,
  not remainders, and the retail parent blend must not be added on top.
- `group` is 1-based into the LOD's bone groups, the same numbering as the
  retail `parent_group`.
- Entries exist only for frames with extra influences; the frame index is
  informational and readers match by the LOD vertex counts.
- The block is inert to the retail engine, which stops after the animation
  flag.  The exporter also sets `RF1_EXTENDED_SKIN` (byte 0, bit 0 of the
  visual flags), a bit the engine never tests; no shipped model has it set.
- It is appended after any pre-existing tail bytes, so a model re-exported
  from one of the eight padded files keeps its pad before `4EXT`; the spec
  recognises both spellings.
- `Tommy.4ds` (a contributed model) parses as one frame, one LOD, 7011
  vertices, 276 extended rows of up to three extras.

The Kaitai spec exposes the block as `extended_skin` and still accepts stock
files without it, including the eight one-byte tails.  Verified against the
exporter (`io_mafia_toolkit/4ds/codec/extended.py` in
[MafiaBlenderToolkit][toolkit]) and the plugin's reader; the block itself is
public domain (Unlicense).

[ext]: https://github.com/huckleberrypie/4DSExtender
[toolkit]: https://github.com/huckleberrypie/MafiaBlenderToolkit

HD2/Chameleon are out of scope.

Sources:

- 010: 4ds.bt
- legacy template: `../../4ds.bt`
