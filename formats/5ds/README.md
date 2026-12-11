# 5DS animation

Status: **verified**.

Animation format. Mafia version 20, checked against 1987 files.

Sources:

- 010: 5ds.bt
- legacy template: `../../5ds.bt`

Kaitai note: all 1980 shipping Mafia v20 files follow the same layout: the first `dataOffset` is `4 + 8*numAnims`, the animation records are contiguous in link order (with 4-byte record alignment), and the `nameOffset`s are contiguous after them. The spec reads the records sequentially, skips to the first `nameOffset`, then reads the names. It does not need the `dataOffset` seek. The 10 older version-4/11 files are refused by the game.
