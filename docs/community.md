# Community and announcements

Share the project using the drafts below.  Live links:

- **Inspector:** <https://serzhmelhior.github.io/mafia-formats/inspector/>
- **Docs:** <https://serzhmelhior.github.io/mafia-formats/>
- **Repository:** <https://github.com/SerzhMelhior/mafia-formats>
- **Good first issues:** <https://github.com/SerzhMelhior/mafia-formats/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22>

## GitHub Discussion / announcement

**Title:** Mafia: TCoLH formats knowledge base — browser inspector, semantic diff and `mafia verify`

**Body:**

> I have been building a public, machine-readable knowledge base for Mafia:
> The City of Lost Heaven file formats and `Game.exe`.
>
> What is in it today:
>
> - **46 formats / 45 Kaitai parsers**, 010 Editor templates, YAML cards and
>   `marvis-re` links.
> - **Browser inspector** (runs locally, nothing uploaded): field tree with
>   types, enums, offsets and hex; **Code** tab linking a field to its Kaitai
>   definition, `Game.exe` cards and `marvis-re` reader sources; **Semantic
>   diff** of two builds with Markdown/JSON export; deep links to fields;
>   **Folder scan** of a game directory with per-format coverage summary.
> - **CLI `mafia verify`** for custom builds: format detection, complete
>   parse, fixture hash match, documented coverage and semantic diff against
>   a reference file (`--ref`, `--json`).
> - **Node-only `npm run check`** with synthetic fixtures for all 45 parsers —
>   contributors do not need the game or Python to run the checks.
>
> Live inspector: <https://serzhmelhior.github.io/mafia-formats/inspector/>
> Repository: <https://github.com/SerzhMelhior/mafia-formats>
>
> There are open `good first issue` tasks for the remaining format gaps
> (4ds frame type 39, `playerpedia.def`, `zidle01.tbl`, `scene2` `0xAE50`,
> `vehicles_bin` STCars and old 5ds versions). Feedback, corrections and
> format samples with hashes are very welcome.

## Reddit / forum post

**Title:** I built a browser inspector, semantic diff and format knowledge base for Mafia: The City of Lost Heaven

**Body:**

> Hi! Over the last weeks I have been documenting Mafia: TCoLH formats and
> `Game.exe` as Kaitai specs and YAML cards — 46 file formats, 45 parsers,
> 010 templates and a static browser inspector.
>
> Things you can try without installing anything:
>
> 1. **Inspect a file** — open
>    <https://serzhmelhior.github.io/mafia-formats/inspector/> and drop any
>    `.4ds`, `.5ds`, `.6ds`, `.dta`, `.chg`, `.mnu`, `.rep` or table. It shows
>    every field with offset, type, enum, documentation and linked reader
>    code from `marvis-re`.
> 2. **Compare builds** — the **Semantic diff** tab compares two files field
>    by field and shows raw byte changes; export the report to Markdown/JSON.
> 3. **Scan a folder** — the **Folder scan** tab checks a game folder locally
>    and summarises status and format coverage.
> 4. **Verify a mod build** — `node tools/mafia.js verify build.4ds --ref original.4ds`
>    checks format detection, full parse, fixture hashes and semantic diffs.
>
> The inspector runs entirely in the browser; no files are uploaded. The repo
> contains no game assets — only specs, hashes and generated synthetic
> fixtures. If you want to help, there are small scoped `good first issue`
> tasks: frame type 39 in `zaclon01.4ds`, field semantics for
> `playerpedia.def` and `zidle01.tbl`, `scene2` `0xAE50`, `vehicles_bin`
> STCars and old 5ds versions.
>
> Inspector: <https://serzhmelhior.github.io/mafia-formats/inspector/>
> Repo: <https://github.com/SerzhMelhior/mafia-formats>

## Discord / short version

> Public Mafia: TCoLH format knowledge base: 46 formats, 45 Kaitai parsers,
> 010 templates, browser inspector with Code tab + semantic diff + folder
> scan, and `mafia verify` for custom builds. No upload, no game assets:
> <https://serzhmelhior.github.io/mafia-formats/inspector/> · repo:
> <https://github.com/SerzhMelhior/mafia-formats> · good first issues open.

## Русская версия

**Заголовок:** Инспектор файлов и база знаний по форматам Mafia: The City of Lost Heaven

> Сделал открытую базу знаний по форматам Mafia: TCoLH и `Game.exe`:
> 46 форматов, 45 Kaitai-парсеров, шаблоны 010 Editor и браузерный
> инспектор, который работает полностью локально.
>
> Что можно попробовать:
> - открыть <https://serzhmelhior.github.io/mafia-formats/inspector/> и
>   перетащить `.4ds`, `.5ds`, `.6ds`, `.dta`, `.chg`, `.mnu`, `.rep` или
>   таблицу — видны все поля, смещения, типы, enum'ы и ссылки на код;
> - вкладка **Semantic diff** сравнивает две сборки по полям и байтам,
>   экспортирует отчёт в Markdown/JSON;
> - вкладка **Folder scan** проверяет папку игры и показывает покрытие по
>   форматам;
> - CLI `mafia verify build.4ds --ref original.4ds` проверяет сборку на
>   корректность и отличия от эталона;
> - `npm run check` гоняет все проверки на Node без Python и без установленной
>   игры — синтетические фикстуры есть для всех 45 парсеров.
>
> Репозиторий: <https://github.com/SerzhMelhior/mafia-formats>
> В issues есть задачи `good first issue` по оставшимся пробелам: frame type
> 39 в 4ds, семантика `playerpedia.def` и `zidle01.tbl`, `scene2` `0xAE50`,
> STCars в `vehicles_bin`, старые 5ds.
