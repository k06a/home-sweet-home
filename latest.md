Build 579 (2797107), 2026-12-04T02:19:02.296Z

Build 579: 3 run(s)

| scenario | CPU mean | p95 | max | slow/min | spikes/min | miss | sync gens | read gens | draws | mem MB | top systems (ms/frame) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| idle | 10.5 | 26.5 | 60.9 | 15.0 | 52.4 | 0% | 0.00 | 0.00 | 395 | 89.7 | Town.update 2.71⚠️, Land.drawPass 0.80, Town.draw 0.67, Land.meshChunk 0.64 |
| night | 8.59 | 14.1 | 51.8 | 5.99 | 36.0 | 0% | 0.00 | 0.00 | 384 | 89.8 | Town.update 1.69⚠️, Land.drawPass 0.89, Town.draw 0.69, BigMap.sample 0.52 |
| drive | 52.9 | 115 | 322 | 454 | 9.98 | 81% | 60.0 | 0.00 | 117 | 73.5 | Land.lightTick 16.0⚠️, Land.gen 7.21⚠️, Town.update 2.53⚠️, Land.meshChunk 2.53⚠️ |
| flight | 20.8 | 51.4 | 471 | 84.9 | 160 | 0% | 0.00 | 0.00 | 62.0 | 92.7 | Land.lodData 3.79, Plane.update 2.54, Nest.update 1.73, BigMap.sample 1.59 |
| tunnel | 19.9 | 56.2 | 108 | 109 | 163 | 0% | 1.00 | 0.00 | 276 | 113 | Land.lightTick 3.39⚠️, Town.update 2.20⚠️, Land.meshChunk 1.82⚠️, BigMap.sample 1.31 |
| taxi | 24.8 | 59.7 | 183 | 148 | 95.8 | 0% | 196 | 0.00 | 422 | 126 | Town.update 4.24⚠️, Land.gen 3.72⚠️, Land.lightTick 2.26⚠️, Land.lodData 1.79 |
| cold | 13.6 | 23.5 | 992 | 27.4 | 41.2 | 5% | 2.00 | 0.00 | 204 | 103 | Plane.update 1.79, Fix.update 1.57, Navi.step 1.50, Land.update 1.03⚠️ |
| map | 20.8 | 80.9 | 219 | 67.5 | 93.8 | 0% | 2.00 | 0.00 | 157 | 96.3 | BigMap.sample 4.51, BigMap.focus 3.82, Rail.roads 2.36, Town.update 1.53⚠️ |

Over budget (ms/frame, budget): drive Land.lightTick 16.01 > 1 · drive Land.gen 7.21 > 0 · taxi Land.gen 3.72 > 0 · taxi Town.update 4.24 > 1 · tunnel Land.lightTick 3.39 > 1 · idle Town.update 2.71 > 1 · drive Town.update 2.53 > 1 · drive Land.meshChunk 2.53 > 1
