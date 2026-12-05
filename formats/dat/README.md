# DAT — dialogue face animation

```text
uint32 numFrames;   // frames after the header
uint32 unknown;     // always 1 in shipped files
FRAME  frames[numFrames];
```

Each frame is 8 bytes:

| Offset | Name | Meaning |
|---:|---|---|
| 0 | `mouthWeight` | 0 = mouth closed, 255 = open |
| 1 | `mouthLevelA` | level 1 vs 2 of the open mouth |
| 2 | `mouthLevelB` | level 3 vs 4 of the closed mouth |
| 3 | `eyeLevelA` | level 1 vs 2 of eye region 1 |
| 4 | `eyeWeight` | 0 = eye closed, 255 = open |
| 5 | `eyeLevelB` | level 1 vs 2 of eye region 2 |
| 6–7 | `unknown` | not read by `DabingTick` |

Empty files (0 bytes) are valid; the game ignores them.

The Kaitai spec assumes a non-empty file. A parser should special-case
`size == 0` before instantiating the root type.

Sources:

- `dat.bt`
- `marvis-re: game/g_dabing.cpp`, `g_dabing.h`
