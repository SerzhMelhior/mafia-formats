meta:
  id: pe32
  title: PE32 image
  application: Windows PE32
  endian: le
  license: CC-BY-4.0
  ks-version: "0.10"
doc: |
  Generic PE32 image.  The parser assumes the target binaries' import and
  export tables live in sections whose RVA equals their file offset (the
  Mafia DLLs and setup use SectionAlignment = FileAlignment = 0x1000 for
  .text/.rdata/.data).  Resources and relocations are left as data
  directories; imports, exports, sections and the debug directory are
  decoded.

seq:
  - id: dos_header
    type: dos_header

instances:
  pe:
    pos: dos_header.e_lfanew
    type: pe_header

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
      exports:
        pos: optional.data_directories[0].virtual_address
        type: export_directory
      debug:
        pos: optional.data_directories[6].virtual_address
        type: debug_directory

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
