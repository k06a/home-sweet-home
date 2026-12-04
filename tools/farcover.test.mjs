// No holes in the land while it loads:  node tools/farcover.test.mjs
// Reported on builds 516 to 523 from an iPhone (Anton, 2026-12-03): white bands across the fields by the house, sky through the land on
// a taxi ride. They fill in by themselves after seconds. The phone had no worker threads (memory budget 90 MB) and built a far tile a
// frame on its only thread: the land came slower than the player moved, and slower than a new place wants it. Two causes, both in the
// plan of the far tiles (Land.lodPlan), neither in the picture:
//   · on the move a coarse tile was dropped as soon as the finer ring had moved over it, whether the finer tiles of its place had come
//     or not. Where they had not, the place stood empty. Here: the 0.4 and 0.8 m levels are held back ("on their way"), the player
//     flies FAR cells and stops. Every place within the mesh rings must be shown by something (the 1.6 m level stands in), and a frame
//     drawn with a magenta sky from above must have no magenta in it. When the levels are let go the stand-ins must go too.
//   · at rest every level grew from the inner edge of its own ring at once, so rings of land and of sky took turns at 1 : 2 : 4 from
//     the player until the last tile came. Here: a jump to a new place, and while it loads no stretch of sky along the view may have
//     land beyond it (measured in tiles of the level the stretch starts in; a tile or two of jitter is the order the workers answer in).
//     The same jump on the move: the coarsest mesh level goes first and closes the place from the player outwards, also nearer than its
//     own ring, and the plan must say so (holes before refinements, the coarsest level first).
// Not here, because it measures the machine: a device four times slower than this one in flight (tools/farcover.bench.mjs: one worker,
// the page and the worker slowed down; build 516 showed nothing on 7% of the land, 20% at worst; now 0.1% and 0.6%).
// URL=file:///…/old.html runs it on another build, LOG=1 prints every step, SHOT=file.png keeps the picture with the magenta sky.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { byCode, NODRAW, DRAW } from './shots/lib.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CODE = '01550971093c00411c700090118149088108000200000000000000009204910180';
const FAR = 700, SPEED = 60, JUMP = 30000, BAND = 2.5;   // cells flown with the fine levels held back, cells a second; the jump to a new place; the widest stretch of sky with land beyond it, in tiles of its level
// (hold: the player held at a place over the ground, moved along -z at window.go cells a second)
// What shows a place: the exact voxels of its tile when all of it is built, or a mesh tile of any level over it (Land.drawPass gives
// every place one owner among them). cov: the share of the land within the mesh rings that nothing shows, and that something coarser
// than its ring shows. band: along the rays of the view, the widest run of bare land that has shown land beyond it.
export const LIB = `(()=>{ const F = window.fc = {}, W = G.Walk;
  F.mt = () => { const w = W.w; return w.lodMesh ? w.lodMesh() : Math.min(w.lodTop(), 2); };
  F.sets = () => { const w = W.w, mt = F.mt(), S = []; for (let k = 0; k <= mt; k++) { const s = new Set(); for (const l of w.lods[k].values()) if (!l.f) s.add(l.x0 + ',' + l.z0); S.push(s); } return S; };
  F.lvl = (S, x, z) => { const w = W.w; if (w.fineReady(Math.floor(x / 64), Math.floor(z / 64))) return 0; for (let k = 0; k < S.length; k++) { const sz = 64 << k; if (S[k].has(Math.floor(x / sz) * sz + ',' + Math.floor(z / sz) * sz)) return k; } return -1; };
  F.rm = () => { const w = W.w, mt = F.mt(); return Math.min(w.farR(), w.lodR(mt + 1)) * .96; };
  F.ring = r => { const w = W.w, mt = F.mt(); let k = 0; while (k < mt && r >= w.lodR(k + 1)) k++; return k; };
  F.cov = () => { const w = W.w, p = W.p, S = F.sets(), Rm = F.rm(); let n = 0, hole = 0, coarse = 0;
    for (let r = 16; r < Rm; r += Math.max(16, r * .06)) for (let a = 0; a < 48; a++) { const c = F.lvl(S, p.x + Math.cos(a * .1309) * r, p.z + Math.sin(a * .1309) * r); n++; if (c < 0) hole++; else if (c > F.ring(r)) coarse++; }
    return { hole: +(100 * hole / n).toFixed(2), coarse: +(100 * coarse / n).toFixed(1), lods: w.lods.slice(0, 4).map(m => m.size).join(','), todo: w.ltodo.length + w.lloc.length, out: w.lpend.size, rdy: w.lready.length, idle: !!w._idle, lodC: Math.round(w.lodC), ws: G.LodPool.ws ? G.LodPool.ws.length : 0 }; };
  F.band = () => { const w = W.w, p = W.p, S = F.sets(), Rm = F.rm(); let best = { r: 0 };
    for (let i = -4; i <= 4; i++) { const a = p.yaw + i * .17, ux = -Math.sin(a), uz = -Math.cos(a); let run = 0, at = 0;
      for (let r = 8; r < Rm; r += 8) { const c = F.lvl(S, p.x + ux * r, p.z + uz * r); if (c < 0) { if (!run) at = r; run += 8; } else { if (run) { const q = run / (64 << F.ring(at)); if (q > best.r) best = { r: +q.toFixed(2), from: at, cells: run, level: F.ring(at) }; } run = 0; } } }
    return best; };
  F.watch = () => { clearInterval(F.iv); F.w = { band: 0, at: null, n: 0, t0: performance.now(), first: 0 }; F.iv = setInterval(() => { const b = F.band(), c = F.cov(); F.w.n++; if (b.r > F.w.band) { F.w.band = b.r; F.w.at = b; F.w.sec = +((performance.now() - F.w.t0) / 1000).toFixed(1); } F.w.hole = c.hole; if (!c.hole && !F.w.first) F.w.first = +((performance.now() - F.w.t0) / 1000).toFixed(1); }, 250); };
  F.hold = (up, pitch) => { F.up = up; F.pitch = pitch; if (F.on) return; F.on = 1; const p = W.p; W.night = false; W.dayT = 400; if (!p.fly) W.act('fly'); F.x = p.x; F.z = p.z; F.far = 0; window.go = 0; let last = performance.now();
    const tick = () => { const n = performance.now(), dt = Math.min(.25, (n - last) / 1000), w = W.w; last = n; if (window.go) { F.far += window.go * dt; if (F.lim && F.far >= F.lim) { F.far = F.lim; window.go = 0; F.lim = 0; window.T1 = n; } }
      p.x = F.x; p.z = F.z - F.far; p.y = Math.max(w.T.at(p.x, p.z), 0) + F.up; p.vy = 0; p.yaw = 0; p.pitch = F.pitch; requestAnimationFrame(tick); }; tick(); };
  return 1 })()`.replace(/\n/g, ' ');
const IDLE = `(()=>{ const w = G.Walk.w; return !!w._idle && !w.ltodo.length && !w.lpend.size && !w.lready.length })()`;
// the levels 0 and 1 held back from here on, as if they were still on their way (the plan asks for them, nobody builds them); every
// plan made on the move is kept as it was made (window.plans: level and "over a hole" of each tile, the most wanted first)
const HOLD = lv => `(()=>{ const w = G.Walk.w, lp = Object.getPrototypeOf(w).lodPlan, H = [${lv}]; window.plans = [];
  w.lodPlan = function () { lp.call(this); if (this.vs > 12 && this.ltodo.length > 20 && plans.length < 40) plans.push(this.ltodo.slice().reverse().map(t => [t[0], this.lodHole(t[0], t[1], t[2]) ? 1 : 0, Math.round(Math.hypot((t[1] + .5) * (64 << t[0]) - this.px, (t[2] + .5) * (64 << t[0]) - this.pz))]));
    if (H.length) { this.ltodo = this.ltodo.filter(t => !H.includes(t[0])); this.lloc = this.lloc.filter(t => !H.includes(t[0])); } }; w.lplan = null; return 1 })()`.replace(/\n/g, ' ');
const FREE = `(()=>{ const w = G.Walk.w; delete w.lodPlan; w.lplan = null; return 1 })()`;
// frames with a magenta sky, looked at from above: what nothing draws stays magenta (the game draws them itself: a frame asked
// for from here leaves the loop of the game dead)
const SKY = `(()=>{ const R = G.Render, gl = G.dbg.gl, sky = R.sky; R.sky = () => { gl.clearColor(1, 0, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); }; window.skyBack = () => { R.sky = sky; };
  window.fr = 0; const f = () => { window.fr++; if (window.skyBack) requestAnimationFrame(f); }; requestAnimationFrame(f); return 1 })()`.replace(/\n/g, ' ');
const SKYPX = `(()=>{ const rt = G.Render.rt, gl = G.dbg.gl; gl.finish(); gl.bindFramebuffer(gl.FRAMEBUFFER, rt.fbo2); const a = new Uint8Array(rt.w * rt.h * 4); gl.readPixels(0, 0, rt.w, rt.h, gl.RGBA, gl.UNSIGNED_BYTE, a); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  let m = 0; for (let i = 0; i < a.length; i += 4) if (a[i] > 180 && a[i + 2] > 180 && a[i + 1] < 90) m++;
  return 'SKY ' + JSON.stringify({ px: rt.w * rt.h, magenta: m, y: Math.round(G.Walk.p.y), aloft: !!G.Walk.w.noX, frames: window.fr }) })()`.replace(/\n/g, ' ');
// the stand-ins left nearer than their ring allows although finer land shows all of their place
const LEFT = `(()=>{ const w = G.Walk.w, mt = fc.mt(); let n = 0; for (let k = 1; k <= mt; k++) { const rin = w.lodR(k); for (const l of w.lods[k].values()) if (!l.f && Math.hypot(Math.max(w.px - l.x0, l.x1 - w.px), Math.max(w.pz - l.z0, l.z1 - w.pz)) < rin * .6) n++; } return n })()`;
const JUMPTO = go => `(()=>{ fc.x += ${JUMP}; fc.far = 0; fc.lim = 0; window.go = ${go}; fc.watch(); window.TJ = performance.now(); return 1 })()`;
const LOADED = `(()=>{ const c = fc.cov(), t = performance.now() - TJ; return t > 90000 || t > 3000 && !c.hole && (window.go ? t > (fc.w.first + 4) * 1000 : c.idle && !c.todo && !c.out && !c.rdy) })()`;   // (on the move: four seconds more after the first moment with no hole)
const WATCHED = tag => `(()=>{ clearInterval(fc.iv); const c = fc.cov(); return '${tag} ' + JSON.stringify(Object.assign({ sec: +((performance.now() - TJ) / 1000).toFixed(1), end: c }, fc.w)) })()`;
const PLANS = `'PLANS ' + JSON.stringify(window.plans.slice(0, 12))`;
const steps = [...byCode(CODE), LIB, NODRAW, `fc.hold(40, -.3); 1`, 'until:' + IDLE, `'START ' + JSON.stringify(fc.cov())`,
  // 1. the fine levels on their way, a flight, a stop
  HOLD('0, 1'), `(()=>{ fc.lim = ${FAR}; window.T1 = 0; window.go = ${SPEED}; return 1 })()`, 'until:!!window.T1', 'wait:4000', `'HELD ' + JSON.stringify(fc.cov())`,
  `fc.hold(120, -.75); 1`, 'wait:3000', `'HELD2 ' + JSON.stringify(fc.cov())`, DRAW, SKY, 'until:window.fr >= 4', SKYPX];
if (process.env.SHOT) steps.push('wait:9000', 'shot:' + process.env.SHOT);
steps.push('skyBack(); window.skyBack = null; 1', NODRAW, `fc.hold(40, -.3); 1`, FREE, 'wait:2000', 'until:' + IDLE, `(()=>{ const w = G.Walk.w; w.lplan = null; return 1 })()`, 'wait:1500', 'until:' + IDLE, `'FREE ' + JSON.stringify(Object.assign(fc.cov(), { left: ${LEFT} }))`,
  // 2. a new place at rest  3. a new place on the move
  HOLD(''), JUMPTO(0), 'until:' + LOADED, WATCHED('REST'), JUMPTO(SPEED), 'until:' + LOADED, WATCHED('MOVE'), PLANS);
// (LOG=1 prints the answers of the page as they come: a run that hangs shows where)
const out = await new Promise(done => { let o = ''; const c = spawn('node', [path.join(ROOT, 'tools/shot.mjs'), ...steps], { stdio: ['ignore', 'pipe', 'inherit'] });
  c.stdout.on('data', d => { o += d; if (process.env.LOG) process.stdout.write(String(d).replace(/=> PLANS .*/, '=> PLANS …')); }); c.on('close', () => done(o)); });
const pick = tag => { const m = new RegExp('=> ' + tag + ' ([\\[{].*[\\]}])').exec(out); return m ? JSON.parse(m[1]) : null; };
const S0 = pick('START'), H = pick('HELD'), H2 = pick('HELD2'), K = pick('SKY'), F = pick('FREE'), R = pick('REST'), M = pick('MOVE'), P = pick('PLANS'); let bad = 0;
const ok = (c, msg) => { console.log((c ? '✓ ' : '✗ ') + msg); if (!c) bad++; };
if (!S0 || !H || !H2 || !K || !F || !R || !M || !P) { console.log(out.slice(-3000)); console.log('✗ farcover: the page gave no answer'); process.exit(1); }
console.log('  start:', JSON.stringify(S0)); console.log('  held:', JSON.stringify(H), JSON.stringify(H2)); console.log('  sky:', JSON.stringify(K)); console.log('  free:', JSON.stringify(F));
console.log('  rest:', JSON.stringify(R)); console.log('  move:', JSON.stringify(M));
ok(S0.hole === 0 && S0.coarse === 0, `at home, loaded: every place is shown, by its own level (${S0.hole}% bare, ${S0.coarse}% coarser)`);
ok(H.hole === 0 && H2.hole === 0, `the 0.4 and 0.8 m levels on their way, ${FAR} cells flown at ${SPEED} cells a second: nothing is bare (${H.hole}% of the land within the mesh rings, ${H2.hole}% seen from above); a coarser level shows ${H.coarse}% of it meanwhile`);
ok(H.coarse > 10, `the test holds the fine levels back (${H.coarse}% of the land is shown by a coarser level than its ring wants)`);
ok(!K.aloft && K.magenta <= K.px * .0005, `a frame with a magenta sky from ${K.y} cells up has ${K.magenta} magenta pixels of ${K.px}: the land has no holes`);
ok(F.hole === 0 && F.coarse === 0 && F.left === 0, `the levels let go: every place gets its own level back (${F.coarse}% coarser, ${F.hole}% bare) and no stand-in stays nearer than its ring (${F.left})`);
ok(R.end.hole === 0 && R.sec < 90, `a new place ${JUMP} cells away, at rest: all of it is shown after ${R.first || R.sec} s`);
ok(R.band <= BAND, `while it loads the land grows from the player as one piece: the widest stretch of sky with land beyond it is ${R.band} tiles of its level${R.at ? ` (${R.at.cells} cells from ${R.at.from} cells out, level ${R.at.level}, ${R.sec} s after the jump)` : ''}, at most ${BAND}`);
ok(M.band <= BAND, `the same on the move at ${SPEED} cells a second: ${M.band} tiles${M.at ? ` (${M.at.cells} cells from ${M.at.from} cells out, level ${M.at.level}, ${M.sec} s after the jump)` : ''}, all shown after ${M.first || M.sec} s`);
// the plans made on the move right after the jump: tiles over holes first, the coarsest mesh level before the finer
{ const pl = P.filter(p => p.some(t => t[1])); let order = 0, near = 0, n = 0;
  for (const p of pl) { n++; let last = 9, seenRef = false, good = true; for (const t of p) { if (!t[1] || t[0] > 2) { seenRef = true; continue; } if (seenRef || t[0] > last) { good = false; break; } last = t[0]; } if (good) order++; if (p.some(t => t[0] === 2 && t[1] && t[2] < 400)) near++; }
  ok(n > 0 && order === n, `${n} plans made on the move with holes in them: in ${order} the tiles over holes come first, the 1.6 m level before the 0.8 m and the 0.4 m`);
  ok(near > 0, `the 1.6 m level is asked for under the player too, nearer than its ring (${near} of ${n} plans): one tile closes what sixteen of the finest would`); }
console.log(bad ? `✗ farcover: ${bad} failed` : '✓ farcover ok');
process.exit(bad ? 1 : 0);
