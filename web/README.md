# Browser inspector

A static page that parses Mafia: The City of Lost Heaven files locally.

```text
index.html    the page
style.css     the theme
app.js        the inspector (tree, types, tabs, search, diff UI, hex view)
diff.js       shared semantic field diff and byte diff (also used by the CLI)
formats.js    generated: format metadata + parsed Kaitai specs + code cards
parsers.js    generated: Kaitai runtime + every spec compiled to JS
```

Open `index.html` directly (`file://` works), drop a file, and the page:

- guesses the format from the file name and by trial-parsing it with every
  parser;
- shows each field with its offset, size, type, enum name and `doc` text;
- links a field to the hex view, highlighting its bytes;
- opens Field and Code tabs for a selected field; Code shows the Kaitai
  definition, matching `Game.exe` cards from `binary/game_exe` (source
  matches, symbols, field names) and linked `marvis-re` reader sources;
- has a second **Semantic diff** tab: load two builds of the same format and
  see changed, added and removed fields, offsets, raw byte changes and a
  filterable list (rendered in batches); export the report as Markdown or JSON
  (copy or download);
- has a third **Folder scan** tab: choose or drop a game folder, match files
  by name, parse them locally and report per-file status, decoded format,
  parsed percentage and documented format coverage, with filters, lazy rows,
  JSON export and click-to-inspect;
- supports deep links: the URL hash tracks `format`, `field`, `tab` and
  `mode` (e.g. `#format=4ds&field=nodes%5B0%5D.name&tab=code`), and the
  details panel has a **Copy link** button for the selected field;
- searches field names across the parsed tree;
- exports the parsed structure as JSON;
- shows each format's documented coverage percentage and gap from
  `docs/coverage.md` in the format list, the format card and the summary;
- for 4ds, summarises an optional 4DSExtender `4EXT` block (frames, LODs,
  extended vertex rows and the strongest influence count) and shows its magic
  as text.

`web/formats.js` embeds the coverage table read from `docs/coverage.md`, the
`Game.exe` cards read from `binary/game_exe/` and the `marvis-re` sync commit,
so the bundle must be rebuilt when any of those change
(`npm run build-web`).

`web/diff.js` is shared with `tools/mafia.js verify --ref`: the browser and
the CLI use the same field flattening and comparison logic.

Nothing is uploaded and no game asset ships here: the page reads only the file
you drop.

## Regenerate

Do not edit `formats.js` or `parsers.js` by hand.

```bash
npm run build-web         # or: node tools/build_web.js
npm run build-web:check   # fails when the files are stale
```

`build_web.js` compiles each `formats/*/format.ksy` with `debug: true`.
The debug build records `_debug` ranges for every field but does not read the
root automatically, so `app.js` calls `_read()` after construction.  Imported
specs (`pe32`) are compiled once and shared.

## Testing

Run the normal sample suite through this exact bundle:

```bash
MAFIA_DIR="D:/.../Mafia" npm run test-web -- --all
```

That parses the same files as `npm run test-samples`, but with the parsers and
the module loader used by the page.

Run the browser smoke test (Playwright Core + local Chrome/Chromium/Edge, no
download):

```bash
npm run test-web-smoke
```

It starts a local server for `web/`, loads synthetic fixtures, and covers the
Code tab, deep links, semantic diff copy/download, folder scan over all 45
synthetic fixtures, and console error checks.
