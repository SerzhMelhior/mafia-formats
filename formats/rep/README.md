# Cutscene recording

Status: **verified**.

Cutscene recording: header, actor entries, records, camera keys, tracks.

Sources:

- 010: rep.bt
- legacy template: `../../rep.bt`

Kaitai note: the spec decodes the header, animation names, actor entries, every actor's record block (human/car/actor/actor_shot payloads selected by `recordSizes`), camera keys, camera target keys, lists (speed/overlay/program/sound) and tracks (dubbing/subtitle/morph). Checked on all 93 shipped files: 1245 record blocks, 33991 records, no trailing bytes.
