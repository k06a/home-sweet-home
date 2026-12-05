Build 612 (e3deb78), 2026-12-05T09:22:10.438Z

Build 612: 3 run(s)

| scenario | CPU mean | p95 | max | slow/min | spikes/min | miss | sync gens | read gens | draws | mem MB | top systems (ms/frame) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| idle | 6.89 | 13.2 | 39.3 | 0.00 | 30.0 | 0% | 0.00 | 0.00 | 387 | 94.5 | Town.update 1.66⚠️, Land.drawPass 0.84, Town.draw 0.40, BigMap.sample 0.39 |
| night | 5.58 | 8.70 | 25.1 | 0.00 | 18.0 | 0% | 0.00 | 0.00 | 368 | 94.9 | Town.update 1.27⚠️, Land.drawPass 0.70, Town.draw 0.43, BigMap.sample 0.34 |
| drive | 29.6 | 66.6 | 173 | 230 | 99.8 | 16% | 73.0 | 0.00 | 158 | 89.3 | Land.lightTick 9.23⚠️, Land.gen 4.15⚠️, Land.meshChunk 2.10⚠️, BigMap.sample 1.48 |
| flight | 10.3 | 22.9 | 258 | 55.0 | 145 | 0% | 0.00 | 0.00 | 81.0 | 106 | BigMap.sample 1.65, Land.lodData 1.40, Plane.update 1.03, Sp.draw 0.59 |
| tunnel | 10.9 | 32.4 | 64.0 | 30.0 | 175 | 0% | 0.00 | 0.00 | 299 | 172 | Land.lightTick 1.93⚠️, Town.update 1.35⚠️, Land.meshChunk 1.21⚠️, Land.drawPass 0.92 |
| taxi | 10.4 | 24.9 | 98.9 | 20.0 | 152 | 0% | 120 | 0.00 | 491 | 136 | Town.update 2.14⚠️, Land.gen 1.10⚠️, Land.drawPass 0.81, Land.lightTick 0.72 |
| cold | 7.97 | 18.1 | 138 | 30.0 | 40.0 | 7% | 1.00 | 0.00 | 203 | 114 | Navi.step 1.37, Land.meshChunk 1.00, BigMap.sample 0.59, Land.drawPass 0.54 |
| map | 10.6 | 35.2 | 114 | 44.9 | 75.0 | 0% | 0.00 | 0.00 | 211 | 128 | BigMap.sample 4.27, Rail.roads 0.91, BigMap.focus 0.43, Town.update 0.42 |

Over budget (ms/frame, budget): drive Land.lightTick 9.23 > 1 · drive Land.gen 4.15 > 0 · taxi Town.update 2.14 > 1 · drive Land.meshChunk 2.10 > 1 · taxi Land.gen 1.10 > 0 · tunnel Land.lightTick 1.93 > 1 · idle Town.update 1.66 > 1 · tunnel Town.update 1.35 > 1
