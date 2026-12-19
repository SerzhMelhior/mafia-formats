meta:
  id: pe32
  title: PE32 image
  application: Windows PE32
  endian: le
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Generic PE32 image.  The parser decodes the DOS/COFF/optional headers,
  sections, imports, exports, debug directory, the complete resource
  directory tree (named and id entries, language levels and data entries
  with their bytes) and the base relocation blocks and entries.  Resource
  and relocation RVAs are translated through the section table, so .rsrc
  and .reloc may have RVA != file offset (as in Game.exe, LS3DF.dll and
  setup.exe).  Import/export/debug addresses keep the target files'
  RVA == file offset assumption; those tables live in .rdata/.data where
  the Mafia binaries satisfy it.

seq:
  - id: dos_header
    type: dos_header
  - id: dos_stub_padding
    size: "dos_header.e_lfanew > 64 ? dos_header.e_lfanew - 64 : 0"
    doc: bytes between the 64-byte DOS header and the PE signature
  - id: pe
    type: pe_header
  - id: overlay
    size-eos: true
    doc: section raw data and any overlay after the section table

types:
  dos_header:
    seq:
      - id: e_magic
        type: u2
      - id: e_cblp
        type: u2
      - id: e_cp
        type: u2
      - id: e_crlc
        type: u2
      - id: e_cparhdr
        type: u2
      - id: e_minalloc
        type: u2
      - id: e_maxalloc
        type: u2
      - id: e_ss
        type: u2
      - id: e_sp
        type: u2
      - id: e_csum
        type: u2
      - id: e_ip
        type: u2
      - id: e_cs
        type: u2
      - id: e_lfarlc
        type: u2
      - id: e_ovno
        type: u2
      - id: e_res
        type: u2
        repeat: expr
        repeat-expr: 4
      - id: e_oemid
        type: u2
      - id: e_oeminfo
        type: u2
      - id: e_res2
        type: u2
        repeat: expr
        repeat-expr: 10
      - id: e_lfanew
        type: u4

  pe_header:
    seq:
      - id: signature
        type: u4
      - id: machine
        type: u2
      - id: number_of_sections
        type: u2
      - id: time_date_stamp
        type: u4
      - id: pointer_to_symbol_table
        type: u4
      - id: number_of_symbols
        type: u4
      - id: size_of_optional_header
        type: u2
      - id: characteristics
        type: u2
      - id: optional
        type: optional_header
      - id: sections
        type: section
        repeat: expr
        repeat-expr: number_of_sections
    instances:
      imports:
        pos: optional.data_directories[1].virtual_address
        type: import_table
        if: optional.number_of_rva_and_sizes > 1 and optional.data_directories[1].size > 0
      exports:
        pos: optional.data_directories[0].virtual_address
        type: export_directory
        if: optional.number_of_rva_and_sizes > 0 and optional.data_directories[0].size > 0
      debug:
        pos: optional.data_directories[6].virtual_address
        type: debug_directory
        if: optional.number_of_rva_and_sizes > 6 and optional.data_directories[6].size > 0
      resource_rva:
        value: optional.data_directories[2].virtual_address
      reloc_rva:
        value: optional.data_directories[5].virtual_address
      resource_dir_offset:
        value: >
          (resource_rva >= sections[0].virtual_address and resource_rva < sections[0].virtual_address + sections[0].virtual_size) ?
            sections[0].pointer_to_raw_data + (resource_rva - sections[0].virtual_address) :
          (number_of_sections > 1 and resource_rva >= sections[1].virtual_address and resource_rva < sections[1].virtual_address + sections[1].virtual_size) ?
            sections[1].pointer_to_raw_data + (resource_rva - sections[1].virtual_address) :
          (number_of_sections > 2 and resource_rva >= sections[2].virtual_address and resource_rva < sections[2].virtual_address + sections[2].virtual_size) ?
            sections[2].pointer_to_raw_data + (resource_rva - sections[2].virtual_address) :
          (number_of_sections > 3 and resource_rva >= sections[3].virtual_address and resource_rva < sections[3].virtual_address + sections[3].virtual_size) ?
            sections[3].pointer_to_raw_data + (resource_rva - sections[3].virtual_address) :
          (number_of_sections > 4 and resource_rva >= sections[4].virtual_address and resource_rva < sections[4].virtual_address + sections[4].virtual_size) ?
            sections[4].pointer_to_raw_data + (resource_rva - sections[4].virtual_address) :
          (number_of_sections > 5 and resource_rva >= sections[5].virtual_address and resource_rva < sections[5].virtual_address + sections[5].virtual_size) ?
            sections[5].pointer_to_raw_data + (resource_rva - sections[5].virtual_address) :
          (number_of_sections > 6 and resource_rva >= sections[6].virtual_address and resource_rva < sections[6].virtual_address + sections[6].virtual_size) ?
            sections[6].pointer_to_raw_data + (resource_rva - sections[6].virtual_address) :
          (number_of_sections > 7 and resource_rva >= sections[7].virtual_address and resource_rva < sections[7].virtual_address + sections[7].virtual_size) ?
            sections[7].pointer_to_raw_data + (resource_rva - sections[7].virtual_address) :
          -1
      reloc_dir_offset:
        value: >
          (reloc_rva >= sections[0].virtual_address and reloc_rva < sections[0].virtual_address + sections[0].virtual_size) ?
            sections[0].pointer_to_raw_data + (reloc_rva - sections[0].virtual_address) :
          (number_of_sections > 1 and reloc_rva >= sections[1].virtual_address and reloc_rva < sections[1].virtual_address + sections[1].virtual_size) ?
            sections[1].pointer_to_raw_data + (reloc_rva - sections[1].virtual_address) :
          (number_of_sections > 2 and reloc_rva >= sections[2].virtual_address and reloc_rva < sections[2].virtual_address + sections[2].virtual_size) ?
            sections[2].pointer_to_raw_data + (reloc_rva - sections[2].virtual_address) :
          (number_of_sections > 3 and reloc_rva >= sections[3].virtual_address and reloc_rva < sections[3].virtual_address + sections[3].virtual_size) ?
            sections[3].pointer_to_raw_data + (reloc_rva - sections[3].virtual_address) :
          (number_of_sections > 4 and reloc_rva >= sections[4].virtual_address and reloc_rva < sections[4].virtual_address + sections[4].virtual_size) ?
            sections[4].pointer_to_raw_data + (reloc_rva - sections[4].virtual_address) :
          (number_of_sections > 5 and reloc_rva >= sections[5].virtual_address and reloc_rva < sections[5].virtual_address + sections[5].virtual_size) ?
            sections[5].pointer_to_raw_data + (reloc_rva - sections[5].virtual_address) :
          (number_of_sections > 6 and reloc_rva >= sections[6].virtual_address and reloc_rva < sections[6].virtual_address + sections[6].virtual_size) ?
            sections[6].pointer_to_raw_data + (reloc_rva - sections[6].virtual_address) :
          (number_of_sections > 7 and reloc_rva >= sections[7].virtual_address and reloc_rva < sections[7].virtual_address + sections[7].virtual_size) ?
            sections[7].pointer_to_raw_data + (reloc_rva - sections[7].virtual_address) :
          -1
      resources:
        pos: resource_dir_offset
        type: resource_dir(resource_dir_offset, resource_rva)
        if: optional.number_of_rva_and_sizes > 2 and optional.data_directories[2].size > 0 and resource_dir_offset >= 0
      relocations:
        pos: reloc_dir_offset
        type: relocation_table(reloc_dir_offset, optional.data_directories[5].size)
        if: optional.number_of_rva_and_sizes > 5 and optional.data_directories[5].size > 0 and reloc_dir_offset >= 0

  optional_header:
    seq:
      - id: magic
        type: u2
      - id: major_linker_version
        type: u1
      - id: minor_linker_version
        type: u1
      - id: size_of_code
        type: u4
      - id: size_of_initialized_data
        type: u4
      - id: size_of_uninitialized_data
        type: u4
      - id: address_of_entry_point
        type: u4
      - id: base_of_code
        type: u4
      - id: base_of_data
        type: u4
      - id: image_base
        type: u4
      - id: section_alignment
        type: u4
      - id: file_alignment
        type: u4
      - id: major_os_version
        type: u2
      - id: minor_os_version
        type: u2
      - id: major_image_version
        type: u2
      - id: minor_image_version
        type: u2
      - id: major_subsystem_version
        type: u2
      - id: minor_subsystem_version
        type: u2
      - id: win32_version_value
        type: u4
      - id: size_of_image
        type: u4
      - id: size_of_headers
        type: u4
      - id: checksum
        type: u4
      - id: subsystem
        type: u2
      - id: dll_characteristics
        type: u2
      - id: size_of_stack_reserve
        type: u4
      - id: size_of_stack_commit
        type: u4
      - id: size_of_heap_reserve
        type: u4
      - id: size_of_heap_commit
        type: u4
      - id: loader_flags
        type: u4
      - id: number_of_rva_and_sizes
        type: u4
      - id: data_directories
        type: data_directory
        repeat: expr
        repeat-expr: number_of_rva_and_sizes

  data_directory:
    seq:
      - id: virtual_address
        type: u4
      - id: size
        type: u4

  section:
    seq:
      - id: name
        type: str
        size: 8
        encoding: ASCII
      - id: virtual_size
        type: u4
      - id: virtual_address
        type: u4
      - id: size_of_raw_data
        type: u4
      - id: pointer_to_raw_data
        type: u4
      - id: pointer_to_relocations
        type: u4
      - id: pointer_to_linenumbers
        type: u4
      - id: number_of_relocations
        type: u2
      - id: number_of_linenumbers
        type: u2
      - id: characteristics
        type: u4

  import_table:
    seq:
      - id: descriptors
        type: import_descriptor
        repeat: until
        repeat-until: _.name_rva == 0

  import_descriptor:
    seq:
      - id: original_first_thunk
        type: u4
      - id: time_date_stamp
        type: u4
      - id: forwarder_chain
        type: u4
      - id: name_rva
        type: u4
      - id: first_thunk
        type: u4
    instances:
      name:
        pos: name_rva
        type: strz
        encoding: ASCII
        if: name_rva != 0

  export_directory:
    seq:
      - id: characteristics
        type: u4
      - id: time_date_stamp
        type: u4
      - id: major_version
        type: u2
      - id: minor_version
        type: u2
      - id: name_rva
        type: u4
      - id: base
        type: u4
      - id: number_of_functions
        type: u4
      - id: number_of_names
        type: u4
      - id: address_of_functions
        type: u4
      - id: address_of_names
        type: u4
      - id: address_of_name_ordinals
        type: u4
    instances:
      dll_name:
        pos: name_rva
        type: strz
        encoding: ASCII
      names:
        pos: address_of_names
        type: export_name
        repeat: expr
        repeat-expr: number_of_names
      functions:
        pos: address_of_functions
        type: u4
        repeat: expr
        repeat-expr: number_of_functions
      ordinals:
        pos: address_of_name_ordinals
        type: u2
        repeat: expr
        repeat-expr: number_of_names

  export_name:
    seq:
      - id: name_rva
        type: u4
    instances:
      text:
        pos: name_rva
        type: strz
        encoding: ASCII

  debug_directory:
    seq:
      - id: entries
        type: debug_entry
        repeat: expr
        repeat-expr: _parent.optional.data_directories[6].size / 28

  debug_entry:
    seq:
      - id: characteristics
        type: u4
      - id: time_date_stamp
        type: u4
      - id: major_version
        type: u2
      - id: minor_version
        type: u2
      - id: type
        type: u4
      - id: size_of_data
        type: u4
      - id: address_of_raw_data
        type: u4
      - id: pointer_to_raw_data
        type: u4

  resource_name_string:
    seq:
      - id: length
        type: u2
        doc: number of UTF-16 code units
      - id: text
        type: str
        size: length * 2
        encoding: UTF-16LE

  resource_data_entry:
    params:
      - id: base_offset
        type: u4
      - id: base_rva
        type: u4
    seq:
      - id: offset_to_data
        type: u4
        doc: RVA of the resource data
      - id: size
        type: u4
      - id: code_page
        type: u4
      - id: reserved
        type: u4
    instances:
      data_offset:
        value: base_offset + (offset_to_data - base_rva)
      data:
        pos: data_offset
        size: size
        if: size > 0 and offset_to_data >= base_rva

  resource_entry:
    params:
      - id: base_offset
        type: u4
      - id: base_rva
        type: u4
    seq:
      - id: name
        type: u4
        doc: high bit set = offset to a UTF-16 name, else an integer id
      - id: offset_to_data
        type: u4
        doc: high bit set = offset to a subdirectory, else to a data entry
    instances:
      name_id:
        value: name & 0x7fffffff
      name_string:
        pos: base_offset + (name & 0x7fffffff)
        type: resource_name_string
        if: (name & 0x80000000) != 0
      subdir:
        pos: base_offset + (offset_to_data & 0x7fffffff)
        type: resource_dir(base_offset, base_rva)
        if: (offset_to_data & 0x80000000) != 0
      data_entry:
        pos: base_offset + (offset_to_data & 0x7fffffff)
        type: resource_data_entry(base_offset, base_rva)
        if: (offset_to_data & 0x80000000) == 0

  resource_dir:
    params:
      - id: base_offset
        type: u4
      - id: base_rva
        type: u4
    seq:
      - id: characteristics
        type: u4
      - id: time_date_stamp
        type: u4
      - id: major_version
        type: u2
      - id: minor_version
        type: u2
      - id: number_of_named_entries
        type: u2
      - id: number_of_id_entries
        type: u2
      - id: entries
        type: resource_entry(base_offset, base_rva)
        repeat: expr
        repeat-expr: number_of_named_entries + number_of_id_entries

  relocation_entry:
    seq:
      - id: data
        type: u2
        doc: high 4 bits type, low 12 bits offset
    instances:
      type:
        value: data >> 12
      offset:
        value: data & 0xfff

  relocation_block:
    seq:
      - id: page_rva
        type: u4
      - id: block_size
        type: u4
      - id: entries
        type: relocation_entry
        repeat: expr
        repeat-expr: (block_size - 8) / 2
        if: block_size >= 8

  relocation_table:
    params:
      - id: start
        type: u4
      - id: total_size
        type: u4
    seq:
      - id: blocks
        type: relocation_block
        repeat: until
        repeat-until: _io.pos >= start + total_size
        if: total_size >= 8
