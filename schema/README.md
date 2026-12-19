# Schemas

| Schema | Used by |
|---|---|
| `format.schema.json` | `formats/*/format.yaml` |
| `class.schema.json` | `binary/**/classes/*.yaml` |
| `function.schema.json` | `binary/**/functions/*.yaml` |
| `evidence.schema.json` | evidence records |

Validation is strict about required fields and ID patterns, but allows extra
properties so the model can grow without breaking older files.

Run:

```bash
npm run validate
# optional Python helper: python tools/validate.py
```
