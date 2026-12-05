# scene2.bin — mission scene

Status: **partial Kaitai spec**.

`scene2.bin` is a tree of nodes:

```text
uint16 tag;
uint32 size;    // includes this 6-byte header
payload[size - 6];
```

The Kaitai spec parses the **full node tree** and decodes:

- version and mission comment;
- mission data;
- background colour;
- camera FOV / far range;
- backdrop range;
- object type;
- names and model names;
- position / world position / rotation / scale;
- bounding box;
- visual tag;
- containers: objects, object, actors, actor, time shifts, init scripts;
- actor type and frame name;
- time-shift node;
- init script (name + source);
- weather parameters and weather dummy names.

Unknown payloads are kept as raw bytes.

## Not decoded yet

- `0xAE24` actor-specific payloads:
  - human/player version 6 data;
  - car `COMP/STCars`;
  - door, traffic, railway, pumper, box, turnout, racecam, dog,
    airplane, dyn object data.
- object light, sound, sector sound environment, occluder hull,
  lightmap and lens flare payloads.
- `0xAE24` dispatch depends on the preceding `0xAE22`, which Kaitai
  cannot switch on without a parent state; the legacy `scene2.bt`
  remains the authoritative decoder for these.

Sources:

- `scene2.bt`
- `marvis-re: game/mission/C_mission.cpp`
