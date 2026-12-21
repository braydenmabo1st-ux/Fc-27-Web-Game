# Visual overhaul

The renderer uses the original cloned GLB skeleton and attaches the procedural hair pack in head-bone space. The pack exposes 34 presets through `HairPack.buildHairMesh(style, colorHex)` after the GLB loads. Facial hair uses surface-projected meshes with a feathered canvas alpha mask.

`generateTeamKitTexture(teamKit, { role, player })` creates 1024-pixel kit artwork. The renderer adds woven normal and roughness maps, surface-fitted sponsor artwork, and team crests. Back names and numbers are drawn in the jersey texture.

The crest catalog contains 108 team matches. Image URLs and attribution are recorded in `assets/crests/SOURCES.json`. Review applicable artwork and trademark rights before commercial distribution.

The available kit data does not describe every official season's home and away design. Unspecified patterns use a subdued procedural fabric design, and sponsor lettering is available for a subset of teams. These designs need season-specific art review. The shared base facial mesh also limits individual likeness accuracy. The browser checks do not establish zero clipping at every animation pose.

Validation covered five players in Day/Night Showcase views, all 34 hair presets for finite geometry, and the existing roster-flow and pipeline tests. The browser checks used Chrome and WebGL 2.
