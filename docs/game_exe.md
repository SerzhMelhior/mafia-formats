# Game.exe

The binary knowledge base lives in `binary/game_exe/` in the repository.

```text
builds.yaml
classes/<Class>.yaml
functions/<Class>.<Function>.yaml
vtables/<Class>.yaml
evidence/
```

`marvis-re` remains the behavioural source of truth. These cards are a
machine-readable index with addresses, layouts, conditions and call summaries.

Current coverage:

- `C_program` layout, vtable and `Process`;
- `C_actor` layout;
- script command table and handler profiles in `game_exe.bt`.
