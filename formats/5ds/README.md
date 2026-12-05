# 5DS animation

Status: **verified**.

Animation format. Mafia version 20, checked against 1987 files.

Sources:

- 010: 5ds.bt
- legacy template: `../../5ds.bt`

Kaitai note: the spec reads the link table and the animation records sequentially. The original reaches records through dataOffset; if a file stores them out of order, use the offsets.
