# Data language (`version.txt`)

Status: **verified**.

`tables\version.txt` is the data's language, two ASCII letters.  `Main.cpp`
reads `tables\version.txt`, then `patch\version.txt`, and uses the letters for
the text database.

Sources:

- 010: `version.txt.bt`
- behaviour: `marvis-re:game/Main.cpp` (`version.txt` reads)

## Content

The file is exactly two bytes:

```text
char language[2];   // "ru" in the shipped Russian data
```

Both `Unpacked\tables\version.txt` and `Unpacked\PATCH\version.txt` contain
`ru`.

## Validation

- 2 bytes, ASCII; the Kaitai spec and `version.txt.bt` expose the code.
