# scene2.bin — mission scene

Status: **verified**.

`scene2.bin` is a tree of nodes:

```text
uint16 tag;
uint32 size;    // includes this 6-byte header
payload[size - 6];
```

The root is `0x4C53`.  The Kaitai spec parses the complete tree and decodes:

- version/mission comment, mission data, background colour;
- camera FOV/range, backdrop range;
- object sections, object names/types, position/rotation/scale, model names,
  bounding boxes, visual tags and sector references;
- light and sound containers (`0x4040` / `0x4060`) and their values;
- lightmap data (`0x40A0`), occluder/area hulls (`0x4083` / `0xB151`);
- lens flares (`0xB110`), sector sound environments (`0xB400` / `0xB401`);
- time shifts, init scripts, weather parameters/dummies;
- actor records (`0xAE21`): frame name, actor type and the type-specific
  `0xAE24` payload (human/player/entity, car, detector, door, railway, pumper,
  traffic generator/car, box, turnout, racecam, dog, airplane, dyn object,
  scatter, rail generator).

Actor dispatch uses the preceding `0xAE22` value: the spec parses the three
fixed children (`0xAE23`, `0xAE22`, `0xAE24`) in order.

## Shipped-data check

All **35** `scene2.bin` files parse: **525 568 nodes**, **6 772 actors**, no
errors.  Every actor type present in the missions is decoded; the no-data
types (`0x01`, `0x14`, `0x1E`, `0x22`) carry empty payloads.

Two format quirks:

- `0x4063` is `tag + 8 bytes`: the first dword is `6`/`10` in normal chunks
  and a float in some; the second is the out volume.
- `0xAE50` is kept raw by Kaitai: one mission (`05.01-Mest`) stores a first
  `0xAE51` node whose size/script length are smaller than the written source.
  `scene2.bt` scans that container for `0xAE51` instead.

Sources:

- `scene2.bt`
- `marvis-re: game/mission/C_mission.cpp`, `Mission.cpp`
