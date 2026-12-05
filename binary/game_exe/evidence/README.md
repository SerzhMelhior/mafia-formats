# Evidence

Each non-trivial claim should point to one of:

- a REA retained evidence ID;
- a Ghidra address / function;
- an `objdump` range;
- a `marvis-re` file and symbol;
- a sample hash and offset;
- a test.

Suggested record:

```yaml
id: ev.game_exe.C_program.Process.dispatch
kind: objdump
address: "0x46D3B0"
file: "Game.exe"
lines: "0x46D3B0..0x46D412"
confidence: high
note: "dec eax; cmp eax,0x18B; jmp [eax*4+0x4799BC]"
```

Keep game files out of the repository. Store hashes and small hexdumps only.
