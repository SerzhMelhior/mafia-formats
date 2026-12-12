meta:
  id: mafia_version_txt
  title: Mafia data language
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: txt
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  tables\version.txt: the data's language as two ASCII letters ("ru" in the
  shipped Russian data).  Main.cpp reads it after tables\version.txt and
  patch\version.txt and uses the letters for the text database.
seq:
  - id: language
    type: str
    size: 2
    encoding: ASCII
