# PE32

Status: **verified**.

Generic PE32 parser used by the per-binary templates.  The Kaitai spec decodes
the DOS/COFF/optional headers, sections, imports, exports, debug directory,
the complete resource directory tree and base relocations.

Resources and relocations use a section-table RVA-to-file-offset translation,
so `.rsrc` and `.reloc` may have RVA != RAW (as in Game.exe, LS3DF.dll and
setup.exe).

Checked on the five shipped binaries:

| Binary | Resource dirs / data entries | Relocation blocks / entries |
|---|---:|---:|
| `Game.exe` | 15 / 8 | — |
| `LS3DF.dll` | 21 / 18 | 165 / 19822 |
| `rw_data.dll` | — | 13 / 1012 |
| `IJoy.dll` | — | 14 / 1268 |
| `setup.exe` | 16 / 9 | — |

Sources:

- 010: pe32.bt
- legacy template: `../../pe32.bt`
