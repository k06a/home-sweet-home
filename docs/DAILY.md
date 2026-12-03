# 📅 Daily world additions

Every day ten new things fill the world (Anton's standing ask, 2026-12-02). Each batch is one build: a generator, a test per item
and a screenshot of each item as an asset of the GitHub release of that build. Before picking a new batch, check this list,
[ROADMAP.md](ROADMAP.md) and the recent release notes so that nothing repeats.

## 2026-12-02 · build 383 · odds and ends of the land

One new level of the world generator: `src/game/33_odds.js` (GENV.gw 43), an 80-cell grid with at most one thing per cell, chosen by
the habitat. Test: `tools/odds.test.mjs`. Screenshots: `tools/shots/383.mjs`.

1. 🍄 Fairy ring: mushrooms in a circle of darker grass (meadows, autumn, sakura and mushroom woods)
2. 🐜 Anthill: a cone of needles in the forest
3. 🪨 Cairn: flat stones piled up on mountain passes and in the snow and dry lands
4. 🗿 Stone circle: standing stones with lintels, a fallen stone and an altar stone (open land, rare)
5. 🪣 Old well: a stone rim with water deep inside, a windlass, a bucket and a little roof
6. 🏚️ Ruined cottage: broken stone walls with windows and a doorway, the gable end and the chimney stack standing, moss, a fallen beam
7. 🔥 Old campfire: embers in a ring of stones, logs to sit on (forest edges and beaches)
8. ♨️ Hot spring: turquoise water in a rim of mineral crust (snow and mountains)
9. ⚓ Shipwreck: a wooden boat half sunk in the sand of a sea beach, its mast lying beside it (rare)
10. ⛩️ Torii gate: red posts and beams, a stone path and two stone lanterns (sakura lands)

## 2026-12-03 · build 516 · ten more odds and ends

The same level of the generator (`src/game/33_odds.js`), ten more kinds behind `ODDS2_GW` (GENV.gw 90), drawn by `Odds.draw2`.
The summit flags are the first kind that looks for its place: `Odds.summit` climbs from the middle of a grid cell to a top of the
land. Test: `tools/odds.test.mjs` (twenty kinds in four worlds). Screenshots: `tools/shots/516.mjs`.

1. 🧊 Igloo: a dome of snow blocks with an entrance tunnel, a bench with a fur and a lamp inside (open snow lands)
2. 🦴 Bones of an ancient beast: a cage of ribs under the spine, the tail on the sand, the skull with horns (deserts and savannas)
3. 🛕 Overgrown pyramid: three tiers, a stair cut into the front, a shrine with a roof comb and a golden idol, creepers and moss (jungle)
4. 🛖 Mushroom house: a hollow stalk with a door and windows under a spotted cap, a chimney, a lamp and a table inside (mushroom woods)
5. 🗿 Stone head: sunk to the neck and leaning, a brow, hollow eyes, a nose, long ears, moss on the crown (swamps, rarely the jungle)
6. 🪜 Hunter's high seat: a cabin on four braced legs with a parapet, a slit to look out of, a lean-to roof and a ladder (forest edges)
7. ☄️ Meteorite crater: a scorched bowl with a raised rim, the stone in the middle with glowing veins, splinters around (open dry land, rare)
8. 🪓 Woodcutter's glade: stumps, a stack of logs between stakes, a sawhorse with a saw, an axe in the block, a felled trunk (forests)
9. 🚩 Summit flags: a pile of stones, a pole and strings of coloured flags down to pegs (the tops of mountains)
10. 🏰 Sandcastle: walls with battlements, corner towers, a keep with a flag, a moat with a plank, the bucket and the spade (beaches)
