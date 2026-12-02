Build 407 (38cb455), 2026-12-02T12:41:02.169Z

Build 407: 3 run(s)

| scenario | CPU mean | p95 | max | spikes/min | miss | sync gens | draws | top systems (ms/frame) |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| idle | 5.49 | 8.90 | 27.8 | 15.0 | 0% | 8.00 | 666 | Land.drawPass 0.66, Town.update 0.63, BigMap.sample 0.62, Walk.scene 0.43 |
| night | 4.48 | 7.30 | 15.2 | 0.00 | 0% | 3.00 | 840 | Land.drawPass 0.56, Walk.scene 0.42, Town.update 0.41, Town.draw 0.37 |
| drive | 56.9 | 123 | 189 | 25.0 | 80% | 132 | 240 | Land.gen 19.6⚠️, Land.lightTick 13.2⚠️, Land.lodData 9.51, Flora.draw 1.97 |
| flight | 134 | 280 | 679 | 14.6 | 90% | 83.0 | 73.0 | Land.gen 68.8⚠️, Land.lightTick 23.1⚠️, Folk.update 8.72, Land.lodData 7.12 |
| tunnel | 13.3 | 55.7 | 307 | 165 | 5% | 67.0 | 337 | Land.gen 2.41⚠️, Land.lightTick 1.92⚠️, Folk.update 1.31, Land.lodData 1.30 |
| taxi | 10.0 | 28.6 | 109 | 188 | 0% | 139 | 850 | Land.lodData 1.74, Land.gen 1.25⚠️, Town.update 1.05⚠️, Land.lightTick 0.92 |
| map | 41.5 | 140 | 172 | 112 | 0% | 21.0 | 420 | Land.lodData 17.1, Flora.draw 7.00, Land.gen 4.09⚠️, BigMap.sample 2.01 |

Over budget (ms/frame, budget): flight Land.gen 68.75 > 0 · flight Land.lightTick 23.11 > 1 · drive Land.gen 19.56 > 0 · drive Land.lightTick 13.23 > 1 · map Land.gen 4.09 > 0 · tunnel Land.gen 2.41 > 0 · taxi Land.gen 1.25 > 0 · tunnel Land.lightTick 1.92 > 1
