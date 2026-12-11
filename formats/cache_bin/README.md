# cache.bin вЂ” mission base-block cache

Chunk format:

```text
uint16 type;
uint32 size;    // includes this 6-byte header
body[size - 6];
```

Chunk types:

| Type | Name | Body |
|---:|---|---|
| 500 | `CHUNK_CACHE` | `int32 version = 1`, then block chunks |
| 1000 | `CHUNK_CACHE_BLOCK` | name, position, radius, 4 edges, model chunks |
| 2000 | `CHUNK_CACHE_MODEL` | name, position, rotation, scale, reserved_30, visual scale |

Block:

```text
int32  nameLen;
char   name[nameLen];     // no NUL
float  pos[2];            // S_vector2: x and z
float  radius;
EDGE   edges[4];          // point[2], dir[2]
CHUNK  models[];
```

Model:

```text
int32  nameLen;
char   name[nameLen];     // no NUL
float  pos[3];
float  rot[4];            // w, x, y, z
float  scale[3];
uint32 reserved_30;       // 0xFFFFFFFF, no reader
float  visualScale[3];
```

All 13 shipped files parse exactly (3859 blocks, 156238 models). There is no extra model or block payload; unknown chunk types are kept as raw bytes.

Sources:

- `cache.bin.bt`
- `marvis-re: game/mission/m_cache.cpp`
