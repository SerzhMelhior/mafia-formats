# LS3D common structures

Status: **verified** — shared type library, not a standalone file format.

`ls3d.bt` is included by nine templates (`4ds`, `5ds`, `6ds`, `cache.bin`,
`chg`, `clusters`, `klz`, `rep`, `scene2`).  It defines the common engine
types those formats store.  There is no file to parse, so it has no Kaitai
spec by design.

## Inventory

| Type | Size | Meaning |
|---|---:|---|
| `FrameType` | 1 | `FRAME_NULL` 0 … `FRAME_EMITOR` 17 (`FRAME_LAST` is 18) |
| `VisualType` | 1 | `VISUAL_OBJECT` 0 … `VISUAL_MIRROR` 8 (4DS stores the index) |
| `VolumeType` | 1 | face 0–7, `XTOBB` 0x80, `AABB` 0x81, `SPHERE` 0x82, `OBB` 0x83, `CYLINDER` 0x84 |
| `MATRIX` | 64 | four `float[4]` rows |
| `COLOR3` | 12 | RGB floats |
| `COLOR4` | 16 | RGBA floats |
| `VECTOR2` | 8 | x, y |
| `VECTOR3` | 12 | x, y, z |
| `VECTOR4` | 16 | x, y, z, w |
| `QUAT_XYZW` | 16 | x, y, z, w |
| `QUAT_WXYZ` | 16 | w, x, y, z (4DS order) |
| `BBOX` | 24 | min, max (`I3D_bbox`) |
| `BSPHERE` | 16 | center, radius (`I3D_bsphere`) |
| `BVOLUME` | 40 | bbox + bsphere (`I3D_bvolume`) |
| `VERTEX` | 32 | position, normal, UV |
| `FACE` | 6 | three `uint16` indices |
| `PLANE` | 16 | normal, d |

## Verification

All nine including templates compile and parse their shipped samples.  The
engine names and sizes come from `marvis-re` (`I3d_common.h`, `I3d_math.h`,
`I3d_frame.h`).

Sources:

- `ls3d.bt`
- `marvis-re: ls3df/I3D/I3d_common.h`, `I3d_math.h`, `I3d_frame.h`
