# Static particle effects

Status: **verified**.

Chunk file of static effect placements and frame names.

Most files are one `0x64` container.  Three shipped missions (`MISE05`,
`MISE13`, `MISE16`) store an empty `0x64` header (size 6) followed by
top-level `0x3E8`/`0x3E9` chunks; `MISE17-VEZENI` keeps 59 trailing bytes
after a normal container.  The spec handles both cases so every file is
consumed to EOF.

Sources:

- 010: effects.bin.bt
- legacy template: `../../effects.bin.bt`
