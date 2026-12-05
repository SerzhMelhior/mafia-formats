# Contributing

See the repository `CONTRIBUTING.md` for the full rules.

## Quick rules

- no game files in the repository;
- every field has evidence;
- mark confidence: low / medium / high;
- `marvis-re` is the behavioural source of truth;
- generated files are not edited by hand.

## Commands

```bash
python tools/validate.py
python tools/generate_bt.py formats/dat/format.yaml
python tools/build_index.py
mkdocs serve
```
