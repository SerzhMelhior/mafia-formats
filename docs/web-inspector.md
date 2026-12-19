# Web inspector

A static page that parses Mafia: The City of Lost Heaven files in the browser.
Nothing is installed and nothing is uploaded: the file you drop stays in the
tab.  The parsers are the Kaitai specs from `formats/`, compiled to JavaScript
with per-field debug ranges.

[Open the inspector](https://serzhmelhior.github.io/mafia-formats/inspector/){ .md-button .md-button--primary }

## What it shows

- format detection by file name and by trial parsing;
- every field with its offset, size, type, enum name and documentation;
- a hex view that highlights the selected field's bytes;
- **Field** and **Code** tabs, with the Kaitai definition, matching
  `Game.exe` cards and linked `marvis-re` reader sources;
- **Semantic diff** of two files with Markdown/JSON export;
- **Folder scan** of a game directory with per-format coverage summary;
- deep links (`#format=4ds&field=nodes[0].name&tab=code`) and Copy link;
- search across all parsed field names;
- JSON copy and download, plus the format card with notes and sources.

It works for all formats with a Kaitai spec: `4ds`, `5ds`, `6ds`, `chg`,
`scene2.bin`, `dta`, tables, archives and the rest.  `dta` shows the envelope
only; use `tools/dta.js` to decrypt and unpack an archive.

## Run it locally

Open `web/index.html` directly, or serve the `web/` folder.  The page is
generated from the specs:

```bash
npm run build-web        # regenerate web/parsers.js and web/formats.js
npm run build-web:check  # fail if the committed files are stale
```

The deployment workflow publishes the same files under `/inspector/`.
