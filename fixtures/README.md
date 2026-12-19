# Fixtures

No game assets are stored in this repository.

- `hashes.yaml` — SHA-256 hashes and sizes of samples from a Steam 1.2
  installation, used to pin the files the specs were checked against.
- `synthetic.yaml` and `synthetic/` — tiny synthetic records for every parsed
  format (45 fixtures), generated from bytes defined in
  `tools/make_synthetic.js`.

```bash
npm run build-synthetic   # regenerate the synthetic fixtures and manifest
node tools/make_synthetic.js --check
```

`npm run check` verifies that every fixture exists, its hash matches, every
parsed format has a generator, and every fixture parses completely through the
committed browser bundle and `mafia verify`.  No Mafia installation is needed.
