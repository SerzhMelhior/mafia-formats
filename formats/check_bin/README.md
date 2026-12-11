# Walking path nodes

Status: **verified**.

Web of walking-path nodes and their connections. Layout (30-byte nodes,
8-byte connections, magic `0x01ABCEDF`) is documented in `check.bin.bt`.

## Node flags (`WEBF_*`)

| Flag | Value | Meaning |
|---|---:|---|
| `WEBF_PEDESTRIAN` | 0x1 | narrow sidewalk net (~7300 nodes/mission) |
| `WEBF_WALK_AREA` | 0x2 | wide open-area net (~7600 nodes/mission) |
| `WEBF_RAIL` | 0x4 | tram/rail net (~1450 nodes/mission) |
| `WEBF_STOP` | 0x8 | rail stop; rail vehicles stop here |
| `WEBF_PASSAGE` | 0x10 | passage joining the two walking nets (20–43 nodes, y −4…−7) |
| `WEBF_SELECTED` | 0x40 | editor selection on a connection |
| `WEBF_ONEWAY` | 0x80 | closed half of a one-way connection pair |
| `WEBF_CROSSING` | 0x200 | crossing; pedestrian AI turns back here |
| `WEBF_SEMAPHORE` | 0x800 | rail node beside a road crossing with a semaphore |
| `WEBF_SEMA_SEARCHED` | 0x1000 | semaphore search already done (saved webs) |
| `WEBF_BLOCKED` | 0x4000 | closed by `BLOCK_CHECKPOINT` |
| `WEBF_EDITOR_8000` | 0x8000 | editor-only; no game code tests it |

Node 0 in 14 missions is an editor sentinel: id 8296, position `(-10000, …)`,
flags `0x7469`, not a real node.

`C_web_path::LegalConnect` (0x54A6D0) tests the net flags: rail/stop connects
only to rail/stop, and the walking nets connect through `WEBF_PASSAGE`.
`C_person_traffic`'s AI tests `WEBF_CROSSING` to turn a pedestrian back.

Sources:

- `check.bin.bt`
- `marvis-re: game/ai/pathweb.h`, `pathweb.cpp`, `game/mission/C_person_traffic.cpp`
