Build 515 (825ef79), 2026-12-03T03:59:12.532Z

Build 515: 3 run(s)

| scenario | CPU mean | p95 | max | slow/min | spikes/min | miss | sync gens | read gens | draws | top systems (ms/frame) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| idle | 12.0 | 24.0 | 95.6 | 7.49 | 22.5 | 0% | 0.00 | 0.00 | 368 | Town.update 1.84⚠️, Land.drawPass 1.03, Land.meshChunk 0.86, Town.draw 0.78 |
| night | 6.75 | 11.2 | 39.5 | 0.00 | 12.0 | 0% | 0.00 | 0.00 | 368 | Town.update 0.99, Land.drawPass 0.83, Town.draw 0.51, BigMap.sample 0.39 |
| drive | 64.0 | 139 | 557 | 451 | 9.92 | 88% | 67.0 | 0.00 | 97.0 | Land.lightTick 25.8⚠️, Land.gen 5.68⚠️, Lift.update 3.87, Town.update 3.54⚠️ |
| flight | 21.3 | 59.3 | 996 | 89.9 | 204 | 0% | 3.00 | 0.00 | 43.0 | Folk.update 3.66, Herd.update 1.67, BigMap.sample 1.58, Nest.update 1.50 |
| tunnel | 24.0 | 68.9 | 436 | 153 | 150 | 7% | 0.00 | 0.00 | 193 | Land.lightTick 4.60⚠️, Town.update 1.94⚠️, Sp.draw 1.65, Folk.update 1.54 |
| taxi | 21.3 | 51.3 | 170 | 108 | 87.9 | 0% | 131 | 0.00 | 411 | Town.update 3.73⚠️, Land.gen 2.61⚠️, Land.lightTick 1.71⚠️, Land.lodData 1.48 |
| cold | 8.06 | 15.1 | 281 | 33.1 | 42.8 | 4% | 2.00 | 0.00 | 196 | Land.meshChunk 0.81, BigMap.sample 0.68, Land.drawPass 0.65, Aqua.step 0.48 |
| map | 26.7 | 88.0 | 566 | 45.0 | 59.0 | 0% | 5.00 | 0.00 | 145 | BigMap.focus 12.0, BigMap.sample 5.93, BigMap.roads 1.63, Land.gen 0.99⚠️ |

Over budget (ms/frame, budget): drive Land.lightTick 25.76 > 1 · drive Land.gen 5.68 > 0 · tunnel Land.lightTick 4.60 > 1 · taxi Town.update 3.73 > 1 · taxi Land.gen 2.61 > 0 · drive Town.update 3.54 > 1 · drive Land.meshChunk 2.74 > 1 · map Land.gen 0.99 > 0
