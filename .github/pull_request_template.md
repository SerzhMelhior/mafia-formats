## What changed

- [ ] format spec (`.ksy` / `format.yaml`)
- [ ] binary card (`binary/`)
- [ ] template / generator
- [ ] docs
- [ ] tests / fixtures

## Evidence

- REA/Ghidra/objdump:
- `marvis-re` path:
- sample SHA-256:

## Checks

- [ ] `python tools/validate.py`
- [ ] `npm run compile-kaitai`
- [ ] `node tools/test_samples.js --dir <game>` (if a sample is available)
- [ ] `mkdocs build`

## Notes

Do not include game files. Use hashes and small hexdumps only.
