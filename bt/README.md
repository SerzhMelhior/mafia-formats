# 010 Editor templates

The legacy, hand-written templates remain in the repository root:

```text
4ds.bt 5ds.bt 6ds.bt cache.bin.bt car_table.bt ...
game_exe.bt pe32.bt scene2.bt ...
```

They are kept for compatibility and for interactive work. New or regenerated
templates should go to `bt/generated/`.

## Migration

1. Describe the format in `formats/<name>/format.yaml`.
2. Generate `bt/generated/<name>.bt` with `tools/generate_bt.py`.
3. Compare the generated template with the legacy one on real files.
4. When they match, replace the legacy file and update links.

`game_exe.bt` is intentionally not generated yet: it contains resources, PE
metadata, class tables and script-command tables that are not a single byte
layout. It remains the canonical interactive template until the binary layer
has a complete YAML model.
