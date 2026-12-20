# Extending or fixing a format

Use this checklist when adding a format or changing an existing spec.

## 1. Find the current state

- `formats/<dir>/format.yaml` — metadata card (id, name, files, sources, notes).
- `formats/<dir>/format.ksy` — canonical binary layout (Kaitai Struct).
- `formats/<dir>/README.md` — human notes, open questions, known gaps.
- `docs/coverage.md` — documented coverage row and gap text.
- `docs/verification.md` — real-sample evidence (format coverage, representative
  sample, bytes consumed).
- `fixtures/hashes.yaml` and `fixtures/synthetic.yaml` — pinned real hashes and
  synthetic fixtures.

Use the MCP tools `get_format`, `search_fields` or `list_formats` to inspect
these without opening every file.

## 2. Apply the change

- Edit `format.ksy` first. Keep the Kaitai style of the surrounding specs.
- Keep `format.yaml` metadata in sync (`notes`, `sources`, `status`,
  `confidence`, `files`, `spec`, `bt`) and validate it against `schema/`.
- Update `formats/<dir>/README.md` for anything a reader needs to know.
- Update `docs/coverage.md` if the decoded percentage, gap or evidence changes.
- `.bt` templates are an interactive view of the Kaitai layout. If the format
  uses `layout:` in `format.yaml`, regenerate the generated template with
  `python tools/generate_bt.py formats/<dir>/format.yaml`; legacy hand-written
  templates at the repository root must stay consistent with the spec.
- If the spec gains a code path no shipped file exercises, add a synthetic
  record in `tools/make_synthetic.js` and tests in `tools/test_synthetic.js`.
- If binary behaviour is involved, check `marvis-re` and the matching
  `binary/game_exe/` cards; do not invent offsets, descriptors or function
  roles.

## 3. Regenerate and check

```bash
npm run build-synthetic   # only after changing synthetic fixtures
npm run build-web         # after any format.ksy / metadata change
npm run check             # schemas, links, fixtures, Kaitai compile, web bundle, tests
npm run test-web-smoke    # run when inspector UI or bundle changed
node tools/test_mcp.js    # MCP smoke test (also part of npm run check)
```

For real-game validation (when a Mafia installation is available):

```bash
node tools/test_samples.js --dir "<Mafia root>" --all
node tools/test_samples.js --dir "<Mafia root>" --all --web
node tools/verify_samples.js --dir "<Mafia root>"
```

## Rules

- Never commit game files, extracted assets or decompiled game code.
- Never edit `web/formats.js` or `web/parsers.js` by hand; they are generated
  by `npm run build-web` and checked by `build_web.js --check`.
- Do not duplicate DTA packers or Blender plugins; this repository owns specs,
  parsers, cards, templates, documentation and verification.
- Keep `consumed == size` strict: a spec that silently leaves trailing bytes is
  a failure in `test_samples.js`, `verify_samples.js` and `mafia verify`.
- Update `docs/verification.md` only from a real run; state the build and date.
- Keep `CHANGELOG.md` current when the change is notable.
