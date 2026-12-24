# Cellar materials

These 1024 × 1024 JPEG textures are from [Poly Haven](https://polyhaven.com/), released under [CC0 1.0](https://polyhaven.com/license). They are included locally in `public/materials`. The renderer adds color variation, wear and lighting at run time.

| Source | Artist | Local files |
|---|---|---|
| [Factory Brick](https://polyhaven.com/a/factory_brick) | Rob Tuytel | `factory_brick.jpg`, `factory_brick_nor_gl.jpg` |
| [Worn Tile Floor](https://polyhaven.com/a/worn_tile_floor) | Dimitrios Savva | `worn_tile_floor.jpg`, `worn_tile_floor_nor_gl.jpg` |
| [Rough Wood](https://polyhaven.com/a/rough_wood) | Rob Tuytel | `rough_wood.jpg` |

Each source supplies a diffuse color texture. The files ending in `_nor_gl.jpg` are tangent-space OpenGL normal maps. The window glass, masonry weathering, cast iron and door fittings use procedural details.

## Long cellar

Additional 1K colour scans by Rob Tuytel from Poly Haven, also CC0.

- [Concrete Floor Damaged 01](https://polyhaven.com/a/concrete_floor_damaged_01) supplies the uneven wear on the separately jointed floor flags in `paving.jpg`.
- [Rough Plaster Brick 04](https://polyhaven.com/a/rough_plaster_brick_04) supplies the chalky wall surface and the coarse texture on metal in `lime.jpg`.

The large foeder heads share a canvas atlas built from Rough Wood. The game draws the individual staves, stencil, chalk and drip marks. Iron bands, fittings, inspection covers and timber supports are meshes.


## Market lane

Adèle Maes is a fictional visitor. Her portrait (`public/materials/adele.png`) was generated for Coolship with OpenAI image generation. The street, stall, fruit, plaques, signs and bottle board are drawn in the game. Prints in the family album capture the live Three.js view.


## The De Smet family

The winter brewery courtyard and portraits of the three fictional family members (`dusk.webp` and `founders.webp`) were created for this game with OpenAI image generation. The portraits follow the family medallions already in the game. `Dawn.mp4` and the four `quiet*.jpg` stills were rendered from Coolship’s Three.js world. The opening uses the original score from the brewery tour.

The brewhouse and taproom windows sample the courtyard as you move. The family portraits appear in the taproom and in conversations. Coolship night uses an animated Three.js surface, steam, and sound synthesized in the browser. The Allagash references informed the design. No visitor footage or recorded sound is included.

## Open Doors

The six adult visitors in public/materials/guests97.webp are original fictional characters, generated with OpenAI image generation for this game. The portraits are an illustration of a fictional October 1997 outing. The case, labels, tasting glass and brass plates are rendered by door-stage.js using the existing game materials.

## Harvest Before Rain

The orchard portrait of fictional grower Léa and the glass of kriek at the farmhouse window are original images made with OpenAI image generation for Coolship. Both are stored as WebP in public/materials. The moving sorting table, fruit and wooden crates are rendered in harvest-stage.js.

## Saturday Rush

The photograph-style background of a rainy evening at the inn (public/materials/saturday.webp) is an original scene generated with OpenAI image generation for Coolship. The fictional visitors from Open Doors return here. The table, coasters and moving glasses are rendered by inn-stage.js.

## Many Hands

The shared barrel hall (public/materials/valley.webp) is an original fictional Belgian cellar image created with OpenAI image generation for this game. The three casks, brass taps, measure, jug, stream and serving glasses in hands-stage.js are rendered in the game. Portraits reuse the visitors from Open Doors.

## The Bottle Run

The winter village, enamel signs, ground, tracks, three kinds of cargo and vehicle are original Three.js geometry and procedural textures in `run-village.js`, `run-stage.js` and `run-van.js`. The two fallback images, `materials/run-valley.webp` and `materials/run-van.webp`, are renders of those models made by `run-bake.mjs`. The buildings and vehicle are fictional.

## Bottling Night

The bottle, glass shader, bubbles, family label, embossed hop seal, filling tap, cork press, workbench, shelf and supper table are original geometry and procedural artwork in `shift-bottle.js`, `shift-press.js` and `shift-supper.js`. The stills `shift-press.webp`, `shift-table.webp` and `shift-shelf.webp` in `materials` are fallback backgrounds rendered from the same scenes by `shift-bake.mjs` and `shift-supper-bake.mjs`. The fallback draws the moving bottle, lever and ram separately. Jeanne reuses her portrait from the existing guest artwork.

## The Lost Blend

The 1989 cellar and table use original Three.js geometry, hand-drawn chalk silhouettes and shaders in `lost-cellar.js` and `lost-table.js`. The room reuses the masonry and oak textures above. The table uses the family bottle and the inn from Bottling Night. The images `lost-aisle.webp` and `lost-table.webp` were rendered from these scenes for non-WebGL displays. The two oak knocks are synthesised in the game.

## Sunday at Rosa’s

The café, barrel, serving pitcher, glasses, place settings and lighting are original Three.js geometry and procedural materials in `rosa-stage.js`. The interactive fallback uses `materials/rosa-bar.webp`, an atlas rendered from the same models. The room reuses `saturday.webp`, `rough_wood.jpg`, `guests97.webp` and `lea.webp`. The chair and jug cues are synthesised in the game.

## The Valley

The four stops, fields, trees, painted landscapes, bridges, lane curves, nameplates and river in `valley-stage.js` are original Three.js geometry and procedural artwork. `valley-bake.mjs` renders the same scene and van into `materials/valley-drive.webp` for the interactive non-WebGL view. The chapter reuses the delivery van in `run-van.js`, the landscape in `valley.webp`, the `guests97.webp` portrait sheet and the 1997 Open Doors case. The van and bell are synthesised in the game.

## The Leaking Cask

The working cellar, oak foeders, hand cart, hose, crates, reflections and dripping beer are original Three.js models and effects in `rescue-model.js` and `rescue-stage.js`. They use the existing `rough_wood.jpg`, `lime.jpg`, `paving.jpg` and `factory_brick.jpg` textures. `rescue-bake.mjs` renders the same models into `materials/rescue.webp` for the interactive overhead view on devices without WebGL. Wheel, wood and water cues use the existing game sound system.

## One Night, Two Barrels

The cellar, taps, split filling line, chalk textures, coins, glasses and light effects are original Three.js work in `twin-model.js` and `twin-stage.js`, using the same four material textures as The Leaking Cask. `twin-bake.mjs` renders the models for the alternative touch view in `materials/twins.webp`. The bench and the dawn tasting share the glass and bottle models from The Lost Blend and Bottling Night. All sound cues come from the existing game.

## The Last Cherry Trees

The orchard, late sunlight, farmhouse, cherry clusters, hand-painted signs, graft and marked oak are original Three.js work in `grove-model.js` and `grove-stage.js`. The scene uses the existing local wood and lime textures. `grove-bake.mjs` renders the orchard and its interactive parts for `materials/grove.webp` on devices without WebGL. The café and tasting use the glass models from The Lost Blend with new cherry colours and the existing game cues.

## The Long Table

The orchard yard, working doorway, café, case, chairs and lamp lighting are original Three.js scenery in `feast-yard.js` and `feast-stage.js`. The light renderer uses the same scene baked into `materials/feast.webp` by `feast-bake.mjs`. The game reuses its own orchard geometry helpers, local surface textures and sound cues. The glasses, pouring bottles, checked tablecloth, place cards, chalkboard and corks in `feast-pour.js` were created for this chapter. Léa’s portrait and the three visitors from Open Doors reuse `lea.webp` and `guests97.webp`.

## The Family Reserve

The three-cask rack extends the existing cellar in `twin-model.js` and `twin-stage.js`. The new signs, ribbons, bottle cases, chalk and placards are made in `reserve-stage.js`. The lighter renderer uses the same scene baked by `reserve-bake.mjs` into `materials/reserve.webp`. The blending table, trial bottles, labels, glasses and pours are original game geometry and procedural art in `reserve-bench.js`. The invitation reuses the café and orchard portraits.

## Across the Ocean

The packing table, crate, straw, lid, bottle geometry, labels and wax are original game art in `ocean-case.js`, with the existing rough wood texture. The Maine light, scene, glass, beer, pouring bottle, reflections, foam and stream are original procedural art and Three.js geometry in `ocean-pour.js`. Both scenes include a lighter canvas renderer. The game reuses the existing cellar sound cues.

## The First Frost

The Maine barn and harbour, timber and fittings, painted shutters, chalked oak, crate, lighthouse, coolship, perforated hop basket, pipe, moving wort, steam and reflections are original procedural geometry, canvas textures and shaders in `frost-barn.js`, `frost-pan.js` and `frost-stage.js`. They reuse Three.js and the existing game fonts, including Caveat.

## Behind the barn door

The Maine ageing cellar, open doorway, brick and timber, beams, weathered casks, chalk, spigots, bottles, tasting glasses and moving liquid are original procedural art in `timber-art.js`, `frost-barn.js` and `timber-room.js`. The connected walk uses Three.js and the existing game fonts, including Caveat.

## The open house

The Maine taproom, harbour windows, visitor entrance, bottle tilt, liquid, glasses, service slates, lights and textures are original geometry and procedural art in `tap-art.js`, `frost-barn.js` and `tap-room.css`. The opening uses returning guest portraits from the game's existing lea.webp and guests97.webp. Both the Three.js renderer and the fallback use the same room geometry.
