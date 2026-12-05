# DTA archive

Status: **partial**.

Encrypted archive with a file table and metadata.

Sources:

- 010: dta.bt
- legacy template: `../../dta.bt`

Kaitai note: the archive body is encrypted with a custom two-key scheme and LZ coding. The spec exposes only the envelope; decode the table with dta.bt or a reference parser.
