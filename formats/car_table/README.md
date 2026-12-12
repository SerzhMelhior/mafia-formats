# car_table.dat — mission car table

Header, 38 bytes:

| Offset | Size | Name | Meaning |
|---:|---:|---|---|
| 0x00 | 4 | `sizeMinus4` | `FileSize() - 4` |
| 0x04 | 4 | `magic` | `0x14448408` |
| 0x08 | 4 | `carCount` | 83 for the full table |
| 0x0C | 2 | `version` | 10 |
| 0x0E | 2 | `marker` | `0xCCCC` |
| 0x10 | 4 | `recordCount` | records + 1 |
| 0x14 | 4 | `dataSize` | related car data table size |
| 0x18 | 4 | `reserved` | 0 |
| 0x1C | 4 | `unknown1c` | 10 |
| 0x20 | 2 | `unknown20` | 0 |
| 0x22 | 2 | `unknown22` | 1 |
| 0x24 | 2 | `unknown24` | 0 |

Then `recordCount - 1` records of 12 bytes:

```text
uint16 type;      // 3, 4, 5, 7, 17, 18
uint16 carId;     // unique, 100..32220
uint32 index;     // strictly increasing from 4
uint16 value1;    // usually 1
uint16 value2;    // usually 0
```

Finally a `uint16 endMarker` (`0x0003` or `0x0007`).

`value1/value2` are usually 1/0; the other observed pairs are 5/48,
5/49, 5/56, 10/103, 10/119, 11/12, 2/16, 3/16 and 4/37.

**They have no game meaning.** `car_table.dat` is a tool artifact: the
editor's own text says *“nothing: neither the game nor the engine opens
car_table.dat, so its fields mean nothing to the game”* and *“No binary
of the game names the file; it was left by the original tools (54 of the
72 copies are identical).”* It is a leftover copy of `tables\vehicles.dat`.
The format is fully decoded structurally; the fields are only meaningful
to the original tools, which did not decode them either.

## Other files in the same container

The same 38-byte-header / 12-byte-record / u16-end-marker container is used
by two tables in `tables\`:

- `vehicles.dat` — version 10, `carCount` 83, `recordCount` 319,
  `dataSize` 4381 (0x111D).  Its 3856 bytes are identical to the canonical
  `car_table.dat`, so the mission copies are leftovers of this file.
- `tyres.dat` — version 11, `carCount` 2, `recordCount` 18, `dataSize` 72.
  It is the editor's tyre table, not `tyres.bin`.

`zidle01.tbl` is a related variant without the leading `sizeMinus4` and with
a data block; it is documented as `mafia.pc.zidle_tbl`.

Sources:

- `car_table.bt`
- `LH3DEditor.exe`: `Format` and `Read by` strings
