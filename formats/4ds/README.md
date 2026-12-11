# 4DS model

Status: **verified** for Mafia versions 27 and 29.

Model and mesh format: frames, geometry, materials and textures.  The
Kaitai spec decodes every Mafia layout part: materials and texture names,
all LODs and face groups, vertices/normals/UVs, singlemesh and morph data,
lights, sectors, dummies, targets, joints, occluders, portals, mirrors,
lenses, projectors and billboards.

Checked on all **3329** shipped Mafia files: **129348 nodes**, every file
consumes exactly to EOF.  Eight models have one trailing zero byte; one
model (`zaclon01.4ds`) stores frame type 39, which the engine refuses
(`FRAME_LAST` is 18) and the spec keeps as raw.

HD2/Chameleon are out of scope.

Sources:

- 010: 4ds.bt
- legacy template: `../../4ds.bt`
