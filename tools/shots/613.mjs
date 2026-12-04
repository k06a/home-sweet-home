// build 613: inside a frame the plan of a settlement is read, never made (Settle.plan, src/game/34_settle.js), and the makers have clocks
// of their own (PERF_MAKE, src/game/98_perf.js). One stretch twice: forty frames of the town's systems run by hand with the profiler on,
// and before the thirty-first the plan of the town is forgotten.
// - makers: run outside a frame of the game, where a plan is made at once, as it was made inside one before this build: that frame makes
//   the plan again, with the census and the walking grid of its people, and the line of the stretch names the longest frame and what
//   grew in it, the making by its own name (Settle.make, Folk.pop, Folk.nav), not the system that asked first.
// - planfact: the same as frames of the game (Land.fr): the frame asks a worker and goes on, and the line has no long frame. The picture
//   is taken when the worker's plan has come: the town with its people, and under the line the plan that was taken.
// In headless Chrome the numbers are a cloud machine's.
import { game, TOWN, LOAD } from './lib.mjs';
export default {
  scenes: [
    { id: 'makers', start: [...game({ ...TOWN }, 20261129)], shots: [
      { name: 'perf-makers', note: 7, title: 'a stretch of ?perf with the plan of the town made again inside one frame: the report names the longest frame and the making in it (Settle.make, Folk.pop, Folk.nav)',
        steps: ["(() => { const P = G.Perf, W = G.Walk, w = W.w, p = W.p, near = () => { let b = null, bd = 1e9; for (let dz = -1600; dz <= 1600; dz += 160) for (let dx = -1600; dx <= 1600; dx += 160) { const q = G.Settle.at(w.T, p.x + dx, p.z + dz); if (q && q.plan) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = q; } } } return b; }, s = near(); if (s) { p.fly = true; p.x = s.x + .5; p.z = s.z + .5; p.y = s.y + 40; p.vy = 0; p.pitch = -.5; } P.page = 1; P.live = null; P.hook(); P.begin('makers'); for (let i = 0; i < 40; i++) { P.fb(performance.now()); if (i === 30 && s) { s.plan = null; G.Settle.lru = G.Settle.lru.filter(q => q !== s); } G.Town.update(1 / 60, p); P.fe(); } const r = P.end(); P.log = []; P.say(P.line(r)); return s ? s.name || 1 : 0; })()", LOAD, 'wait:800'] },
    ] },
    { id: 'planfact', start: [...game({ ...TOWN }, 20261129)], shots: [
      { name: 'plan-from-worker', note: 1, title: 'the same stretch as frames of the game: the frame that needs the plan of the town asks a worker for it and no frame is long; the plan comes with the census and the walking grid of the town',
        steps: ["(() => { const P = G.Perf, W = G.Walk, w = W.w, p = W.p, near = () => { let b = null, bd = 1e9; for (let dz = -1600; dz <= 1600; dz += 160) for (let dx = -1600; dx <= 1600; dx += 160) { const q = G.Settle.at(w.T, p.x + dx, p.z + dz); if (q && q.plan) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = q; } } } return b; }, s = near(); if (s) { p.fly = true; p.x = s.x + .5; p.z = s.z + .5; p.y = s.y + 40; p.vy = 0; p.pitch = -.5; } P.page = 1; P.live = null; P.hook(); P.begin('plan from a worker'); const Land = w.constructor; window.__ps = s; for (let i = 0; i < 40; i++) { P.fb(performance.now()); if (i === 30 && s) { s.plan = null; G.Settle.lru = G.Settle.lru.filter(q => q !== s); } Land.fr = 1; try { G.Town.update(1 / 60, p); } finally { Land.fr = 0; } P.fe(); } const r = P.end(); window.__pl = P.line(r) + (s && !s.plan ? ' · the plan of ' + s.name + ' is asked of a worker' : ''); return s ? s.name || 1 : 0; })()", LOAD, 'until:!!(window.__ps && window.__ps.plan)', "(() => { const P = G.Perf, s = window.__ps, Q = s.plan; P.log = []; P.say(window.__pl); P.say('taken from a worker: ' + s.name + ', ' + (Q.folk ? Q.folk.length : 0) + ' people in its census, walking grid ' + (Q.nav ? 'there' : 'missing') + ', ' + Q.bld.length + ' buildings'); return 1; })()", 'wait:800'] },
    ] },
  ],
};
