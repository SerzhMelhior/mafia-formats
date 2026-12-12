# Collision tree

Status: **verified**.

`tree.klz` is the mission's static collision tree: frames, a 2D grid, faces,
AABB/XTOBB/cylinder/OBB/sphere volumes and the grid's cells.  The Kaitai spec
decodes every array and every cell.

## Layout

- header `0x18`: magic `GifC`, version 5, data offset, frame count, two
  editor-reserved dwords (`reserved_10`, `reserved_14`);
- `u32 frame_offsets[num_frames]`, then the frames' `flags + name`;
- at `data_offset`: the level header `0x68`, `grid_x[width+1]`,
  `grid_z[height+1]`, one reserved dword, faces, AABBs, XTOBBs, cylinders,
  OBBs, spheres, vertices, one reserved dword, then `width*height` cells.

## Semantics

- frame flags: `KLZF_VISUAL` 0x1, 0x2 on non-visual frames, 0x3 on both.
- face flags: low byte = coherence code 0..7, high byte = material;
  0x20 disabled, 0x80 nonface, 0x100 reversed after load.
- cell volume entry: type in the high byte (`0x00` face, `0x80` XTOBB,
  `0x81` AABB, `0x82` sphere, `0x83` OBB, `0x84` cylinder), offset in the
  low 24 bits.
- each cell also has one byte per volume (0..15); no test reads it.

## Verification

All **112** shipped `tree.klz` files parse exactly to EOF:
**231 790 frames** and **3 667 968 cells**.

Sources:

- `klz.bt`
- `marvis-re: game/collision/g_c_glob.h`, `g_c_glob.cpp` (`LoadCollision`)
