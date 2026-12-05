meta:
  id: mafia_dta
  title: Mafia DTA archive
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: dta
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  DTA archive.  Magic "ISD0" (Mafia) or "ISD1" (Chameleon), then a
  custom-encrypted header and file table.  Kaitai cannot run the two-key
  decryption and the LZ code; this spec exposes the envelope and keeps
  the encrypted body as raw bytes.  Use the legacy dta.bt or a reference
  parser to decode the table.

seq:
  - id: magic
    type: str
    size: 4
    encoding: ASCII
  - id: encrypted_body
    size-eos: true
