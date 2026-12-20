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

## MCP release (v0.3.0)

Live links:

- **npm:** <https://www.npmjs.com/package/mafia-formats-mcp> (published `0.3.0`)
- **MCP Registry:** `io.github.SerzhMelhior/mafia-formats` (published and active)
- **Registry file:** [`server.json`](https://github.com/SerzhMelhior/mafia-formats/blob/main/server.json)
- **Agent docs:** <https://serzhmelhior.github.io/mafia-formats/ai-agents/>

Submission status (2026-12-20):

- **Official MCP Registry** — published, `io.github.SerzhMelhior/mafia-formats@0.3.0`.
- **mcpservers.org** (Awesome MCP Servers) — submitted via the free listing
  form; review takes up to 2 weeks.
- **TensorBlock/awesome-mcp-servers** — issue
  [#11098](https://github.com/TensorBlock/awesome-mcp-servers/issues/11098)
  opened with the `server-submission` template.
- **GitHub Discussion** — [comment on #7](https://github.com/SerzhMelhior/mafia-formats/discussions/7#discussioncomment-20557719).
- **punkpeye/awesome-mcp-servers** — the list requires a Glama listing
  backlink; no Glama page exists yet for this repo.
- **appcypher/awesome-mcp-servers** — repository is archived (PRs disabled).
- **mcp.so** — listing is paid-only; skipped.
- Reddit / Discord / forums — drafts below, not posted yet.

**Quick start for any MCP client:**

```json
{
  "mcpServers": {
    "mafia-formats": {
      "command": "npx",
      "args": ["-y", "mafia-formats-mcp"]
    }
  }
}
```

**GitHub Discussion comment / release announcement:**

> `mafia-formats-mcp` is now on npm and in the official MCP Registry
> (`io.github.SerzhMelhior/mafia-formats`)! The read-only stdio server gives AI
> agents 8 tools for Mafia: The City of Lost Heaven formats:
> `list_formats`, `get_format`, `search_fields`, `parse_file`, `verify_file`,
> `diff_files`, `get_code_cards` and `scan_folder`. It shares its core with
> `mafia verify` and the browser inspector, runs locally with no network or
> shell access, and never uploads game files. The repo also ships a
> `skills/mafia-formats` skill for agents.
>
> Try it:
> `npx -y mafia-formats-mcp`
> Docs: <https://serzhmelhior.github.io/mafia-formats/ai-agents/>
> npm: <https://www.npmjs.com/package/mafia-formats-mcp>

**Reddit / forum / Discord short version:**

> Mafia: TCoLH formats now have a read-only MCP server for AI agents:
> format lookup, Kaitai field search, local parsing, semantic build diff,
> `Game.exe` card search, folder scan and `mafia verify`-style checks. Runs
> locally via stdio, no uploads, no game files. `npx -y mafia-formats-mcp` —
> docs <https://serzhmelhior.github.io/mafia-formats/ai-agents/>

**Русская версия:**

> Для базы знаний по форматам Mafia: The City of Lost Heaven вышел
> read-only MCP-сервер `mafia-formats-mcp` (npm и официальный MCP Registry,
> `io.github.SerzhMelhior/mafia-formats`). 8 инструментов для ИИ-агентов:
> список форматов и полей, разбор файлов, семантический diff сборок, поиск
> карточек `Game.exe`, аудит папки и строгая проверка как `mafia verify`.
> Работает локально по stdio, без сети и выполнения команд; игровые файлы
> никуда не отправляются.
>
> Подключение: `npx -y mafia-formats-mcp` в конфиге MCP-клиента.
> Документация: <https://serzhmelhior.github.io/mafia-formats/ai-agents/>

### Directory entries

**Official MCP Registry** (published 2026-12-20):

```bash
mcp-publisher login github
mcp-publisher validate
mcp-publisher publish
curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.SerzhMelhior/mafia-formats"
```

**punkpeye/awesome-mcp-servers** — Gaming section (the list requires a Glama
listing backlink; check that the Glama page exists and add the badge to
`README.md` before opening the PR):

```markdown
- [SerzhMelhior/mafia-formats](https://github.com/SerzhMelhior/mafia-formats) [![SerzhMelhior/mafia-formats MCP server](https://glama.ai/mcp/servers/SerzhMelhior/mafia-formats/badges/score.svg)](https://glama.ai/mcp/servers/SerzhMelhior/mafia-formats) 📇 🏠 🍎 🪟 🐧 - Mafia: The City of Lost Heaven format specs, local parsing, semantic build diff, Game.exe card search, folder scan and build verification.
```

**mcpservers.org** — submitted 2026-12-20 via <https://mcpservers.org/submit> (free listing, pending review):

- Name: `Mafia Formats MCP`
- Package: `mafia-formats-mcp`
- Repository: <https://github.com/SerzhMelhior/mafia-formats>
- Description: `Mafia: The City of Lost Heaven format knowledge base: inspect specs, parse files, diff builds, search Game.exe cards, scan folders and verify mods.`
- Install: `npx -y mafia-formats-mcp`
