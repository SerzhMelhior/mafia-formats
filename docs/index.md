# Mafia formats knowledge base

This site documents Mafia: The City of Lost Heaven file formats, `Game.exe`
structures and the tools that generate parsers and 010 Editor templates.

## Start here

- [Architecture](architecture.md)
- [Formats](formats.md)
- [Coverage](coverage.md)
- [Verification](verification.md)
- [Game.exe](game_exe.md)
- [Contributing](contributing.md)

## What is canonical

| Layer | Canonical form | Generated views |
|---|---|---|
| File formats | `formats/<name>/format.ksy` + `format.yaml` | `.bt`, parsers, docs, diagrams |
| Game.exe behaviour | `marvis-re` | YAML indexes, Markdown summaries |
| Binary layouts | `binary/game_exe/**/*.yaml` | tables, `.bt` comments |
| Evidence | `evidence/*.yaml` | links in docs |
