# Editor object table (`zidle01.tbl`)

Status: **verified** (structure only; confidence: medium).

`tables\zidle01.tbl` is an editor artifact: no game binary references it and
no game reader is known.  It belongs to the editor-table family of
`car_table.dat` but uses a different header and has a data block.

Sources:

- 010: `zidle01.tbl.bt`
- comparison: `formats/car_table` (`car_table.dat`, `vehicles.dat`,
  `tyres.dat`)

## Layout

```text
u32 magic;          // 0x14448408
u32 count;          // 1
u16 version;        // 17
u16 marker;         // 0xCCCC
u32 record_count;   // 5
u32 data_size;      // 17
u32 reserved;       // 0
u32 unknown_1c;     // 1
u16 unknown_20;     // 0
u16 unknown_22;     // 1
u16 unknown_24;     // 0
record[record_count - 1]:  // 4 records, 12 bytes
  u16 type;
  u16 id;
  u32 index;
  u16 value_1;
  u16 value_2;
u16 end_marker;     // 3
u8  data[data_size]; // 17 bytes
```

The 17-byte data block is four floats — 40.0, 0.2, 0.6, 8.0 — followed by a
zero byte.  The four records are `type 5`, ids 2..5, indices 4, 8, 12, 16,
`value_1 = 1`, `value_2 = 0`; the `u16` 3 after them is the end marker, not
a fifth record (`record_count - 1` records are present).

## Validation

- 101 bytes = 34 header + 4 × 12 records + 2 end marker + 17 data.
- The Kaitai spec and `zidle01.tbl.bt` decode it exactly.
- The file is not referenced by `Game.exe` or `LS3DF.dll`.
