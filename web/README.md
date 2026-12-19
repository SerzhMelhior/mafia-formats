# Browser inspector

A static page that parses Mafia: The City of Lost Heaven files locally.

```text
index.html    the page
style.css     the theme
app.js        the inspector (tree, types, search, hex view)
formats.js    generated: format metadata + parsed Kaitai specs
parsers.js    generated: Kaitai runtime + every spec compiled to JS
```

Open `index.html` directly (`file://` works), drop a file, and the page:

- guesses the format from the file name and by trial-parsing it with every
  parser;
- shows each field with its offset, size, type, enum name and `doc` text;
- links a field to the hex view, highlighting its bytes;
- searches field names across the parsed tree;
- exports the parsed structure as JSON;
- shows each format's documented coverage percentage and gap from
  `docs/coverage.md` in the format list, the format card and the summary;
- for 4ds, summarises an optional 4DSExtender `4EXT` block (frames, LODs,
  extended vertex rows and the strongest influence count) and shows its magic
  as text.

`web/formats.js` embeds the coverage table read from `docs/coverage.md`, so
the bundle must be rebuilt when the table changes (`npm run build-web`).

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
