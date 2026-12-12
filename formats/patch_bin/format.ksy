meta:
  id: mafia_patch_bin
  title: Mafia script patch files
  application: "Mafia: The City of Lost Heaven"
  endian: le
  file-extension: bin
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  PATCH\a1.bin .. a4.bin, read by LoadPatchFile (C_program.cpp) and
  applied by TryChangeProgramData.  Each file is one C_chunk:
    u16 type = 0x64 (CT_PROG_CHANGES);
    u32 size;            // includes the 6-byte header, equals the file size
  then changes until the chunk ends.  A change has four length-prefixed
  strings: mission, program (empty in 1.2), frame and source.  Each byte
  of a change's strings is XORed with
    key = 0x85 + (change_index % 13).
  The Kaitai spec exposes the raw encrypted bytes; tools/patch.js decodes
  and lists them.
seq:
  - id: type
    type: u2
  - id: size
    type: u4
  - id: body
    type: changes
    size: size - 6

types:
  changes:
    seq:
      - id: entries
        type: change(_index)
        repeat: eos

  change:
    params:
      - id: index
        type: u4
        doc: change index, from 0, for the XOR key
    seq:
      - id: mission_len
        type: u4
      - id: mission
        size: mission_len
      - id: program_len
        type: u4
      - id: program
        size: program_len
      - id: frame_len
        type: u4
      - id: frame
        size: frame_len
      - id: source_len
        type: u4
      - id: source
        size: source_len
