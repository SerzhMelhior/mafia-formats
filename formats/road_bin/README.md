# Road network

Status: **verified**.

Car road network: version 2, 0xEC-byte crossings and 0x18-byte nodes.
Checked against all 33 shipped `road.bin` files: 3376 crossings and 17790
nodes parse exactly to EOF.

- `S_road_lanes::priority` (0xC) is 0 or 1; `C_trf_c`'s T-junction yield
  test compares it.
- `0xD` and `0x12..0x13` in `S_road_lanes` are 0xCC fill, not data.
- Lane types: `LANE_NONE` 0, `LANE_INNER` 1, `LANE_TRAFFIC` 2, `LANE_SIDE` 3.
- Counts: `ROAD_CROSSING_CONNS` 4, `ROAD_LANES` 4, `ROAD_NODE_CONNS` 2.

Sources:

- `road.bin.bt`
- `marvis-re: game/ai/road_web.h`, `road_web.cpp`
