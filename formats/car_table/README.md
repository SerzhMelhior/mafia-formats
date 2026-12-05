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

`value1/value2` look like colour indices; the exact meaning is not
documented.

Sources:

- `car_table.bt`
- `marvis-re: game/vehicles/C_car.cpp`
