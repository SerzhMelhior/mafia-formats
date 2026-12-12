# Steamship routes (`parnik.def`)

Status: **verified**.

`tables\parnik.def` holds the two steamships' routes.  `C_bridge::LoadData`
reads the file: two ints and the fixed `PARNIK_ROUTES` × `PARNIK_NODES` node
array.  The counts are read but not used; the array is always 4 × 7.

Sources:

- 010: `parnik.bt`
- behaviour: `marvis-re:game/actors/C_bridge.h` (`G_ParnikUzel`,
  `PARNIK_ROUTES` = 4, `PARNIK_NODES` = 7),
  `marvis-re:game/actors/C_bridge.cpp` (`C_bridge::LoadData`)

## Layout

| Offset | Size | Field |
| ---: | ---: | --- |
| 0x00 | 4 | `routes` — 4 in the shipped file |
| 0x04 | 4 | `nodes` — 7 in the shipped file |
| 0x08 | 672 | 28 nodes: 4 routes × 7 nodes × 0x18 |

A node is 0x18 bytes:

```text
VECTOR3 pos;    // the point on the route
VECTOR3 dir;    // its direction
```

The four routes are the first and second ship's paths.  Route 0/1 and 2/3
in the table are the two directions of the river loops; the y coordinate is
around -7.1 in all nodes.

## Validation

- 680 bytes = 8 + 28 × 0x18; both counts are 4 and 7.
- The Kaitai spec and `parnik.bt` read the header and all 28 nodes.
