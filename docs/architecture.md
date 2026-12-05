# Architecture

## Layers

1. **Canonical specs**
   - Kaitai Struct (`.ksy`) for byte layouts;
   - YAML for metadata, binary classes and functions.
2. **Generated artifacts**
   - 010 Editor `.bt`;
   - parsers in Python/C++/C#/Java;
   - Markdown/HTML docs;
   - SQLite search index;
   - diagrams.
3. **Evidence**
   - REA/Ghidra addresses;
   - `marvis-re` file references;
   - sample hashes and small hexdumps.

## Why Kaitai for file formats

Kaitai describes offsets, sizes, types, enums, unions, bitfields, arrays,
endianness and conditions. It compiles to many languages and generates
documentation. It is a better canonical form than a `.bt` file, which is tied
to one editor.

Some formats need dynamic or recursive logic. Kaitai supports `switch-on`,
`repeat-until`, `instances` and sub-types; if a format still cannot be
expressed, keep a reference parser and document the exception.

## Why not only YAML

YAML is good for metadata and class/function cards, but it is not a parser
generator. Kaitai is the right tool for actual byte layouts.

## Why not only `marvis-re`

`marvis-re` is the behavioural source of truth. It is not a format registry and
does not generate parsers or `.bt` files. It is linked, not copied.

## Generated files

Files under `bt/generated/`, `parsers/`, `site/` and `index/` are generated.
Do not edit them by hand. Edit the canonical spec and regenerate.
