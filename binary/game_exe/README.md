# Game.exe — binary knowledge

This directory describes the Steam 1.2 `Game.exe` build.

```text
builds.yaml              build hashes, sections, entry point
classes/<Class>.yaml     layout, vtable, constructor, fields
functions/<symbol>.yaml  address, signature, locals, conditions, calls
vtables/<Class>.yaml     slot map
evidence/                REA/Ghidra/objdump evidence IDs
```

## Source of truth

Behaviour is reconstructed in `marvis-re`; these files are an index and a
machine-readable summary. When they disagree, verify against the binary and
update both.

## IDs

```text
mafia.pc.steam1.2.game_exe.C_program
mafia.pc.steam1.2.game_exe.C_program.Process
mafia.pc.steam1.2.game_exe.C_program.vtable
```

## Current coverage

- class inventory: all classes in `game_exe.bt`;
- `C_program`: layout, vtable, `Process` card;
- `C_actor`, `C_human`, `C_car`, `C_shvestky`: layout cards;
- `marvis-re.yaml`: index of behavioural links;
- script command table: in `game_exe.bt`;
- handler profiles: in `game_exe.bt`;
- remaining classes/functions: add cards as they are verified.
