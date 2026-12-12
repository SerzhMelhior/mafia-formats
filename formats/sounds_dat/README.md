# Sound table (`sounds.dat`)

Status: **verified**.

`tables\sounds.dat` is the game's sound table.  `C_sound_table::LoadTables`
accepts version 2 only and reads the groups (skipping their names) and the
sounds.

Sources:

- 010: `sounds.dat.bt`
- behaviour: `marvis-re:game/tools.cpp` (`C_sound_table::LoadTables`,
  `SaveTables`, `ConstructSound`), `marvis-re:game/tools.h`
  (`S_sound_group`, `S_sound_table`, `S_sound_param`)

## Layout

```text
u32 version;             // 2
u32 next_group_id;
u32 next_sound_id;
u32 num_groups;
S_sound_group groups[num_groups];   // 0x24 each
u32 num_sounds;
S_sound sounds[num_sounds];
```

`S_sound_group` is `char name[32]; int id;`.  The game reads the count but
seeks over the group bytes; the names are the editor's.

A sound is a variable-length record:

```text
u32 name_len;  char name[name_len];
s32 id;
s32 group;
u8  num_files;
u8  num_params;
for each file:
  u32 file_len; char file[file_len];
  s32 probability;           // cumulative chance in percent
for each param:
  u8 type;                   // SOUNDPARAM_*
  u8 padding[3];
  f32 near_range, far_range, mid, mid_vol;
  f32 in_angle, out_angle, volume, out_vol;
```

The parameter set is 0x24 bytes: a type byte, three alignment bytes and eight
floats.  `ConstructSound` picks a file by its chances and a parameter set at
random.

The shipped file is 39760 bytes: 26 groups, 311 sounds; file counts 0..6 and
parameter counts 0..2.  Strings are Windows-1250 (Czech names such as
`Fyzika - palka`).  The first group is `Fyzika - palka`, then `Weapons`,
`Steps`, `Reload`, ...; the first sound is `Explosion` (id 18, group 4, one
file `expl1.wav` at 100%, one parameter).

## Validation

- LoadTables reaches EOF exactly with 26 groups and 311 sounds.
- The Kaitai spec and `sounds.dat.bt` decode every record.
