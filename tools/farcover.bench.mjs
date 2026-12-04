// How much of the land around the player has nothing to draw on a device as slow as a phone:
//   URL=file:///…/index.html THR=4 SPEED=60 FLY=30 REST=30 [SHOT=prefix] node tools/farcover.bench.mjs
// One worker (the memory budget of an iPhone), the page and the worker THR times slower, no drawing (a real GPU is not the limit).
import './chrome.mjs';
import puppeteer from 'puppeteer-core';
import { byCode, NODRAW, DRAW } from './shots/lib.mjs';
const E = process.env, URL = E.URL || new URL('../index.html', import.meta.url).href, THR = +(E.THR || 4), SP = +(E.SPEED || 60), FLY = +(E.FLY || 30), REST = +(E.REST || 30), Q = +(E.Q || 1.6), UPC = +(E.UP || 14), YAW = +(E.YAW || 0);
const CODE = E.CODE || '01550971093c00411c700090118149088108000200000000000000009204910180';
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const browser = await puppeteer.launch({ executablePath: '/opt/pw-browsers/chromium', headless: 'new', protocolTimeout: 0, args: ['--ignore-gpu-blocklist', '--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--window-size=393,760'] });
const page = await browser.newPage(); await page.setUserAgent(UA);
await page.setViewport({ width: 393, height: 760, deviceScaleFactor: 2, hasTouch: true, isMobile: false });
page.on('console', m => { const t = m.text(); if (/warn|error|held by nobody|worker/i.test(m.type() + t) && !/fallback to software|GroupMarker|GPU stall/.test(t)) console.log('[' + m.type() + ']', t.slice(0, 300)); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
const sleep = ms => new Promise(r => setTimeout(r, ms));
await page.goto(URL); await sleep(300);
if (E.LVL) { await page.evaluate(l => { const m = JSON.parse(localStorage.getItem('hsh.mem')); m.lvl = l; localStorage.setItem('hsh.mem', JSON.stringify(m)); }, +E.LVL); await page.reload(); await sleep(300); console.log('memory level', E.LVL, await page.evaluate('G.Mem ? G.Mem.budget : -1')); }
const run = async steps => { for (const s of steps) { let m;
  if ((m = /^wait:(\d+)$/.exec(s))) await sleep(+m[1]);
  else if ((m = /^until:(.+)$/.exec(s))) { let ok = false; for (let i = 0; i < 1200 && !ok; i++) { ok = await page.evaluate(m[1]).catch(() => false); if (!ok) await sleep(500); } }
  else if ((m = /^shot:(.+)$/.exec(s))) await page.screenshot({ path: m[1] });
  else await page.evaluate(s).catch(e => console.log('[eval]', e.message.slice(0, 200))); } };
await run([...byCode(CODE), NODRAW]);
// what covers a point: exact voxels all built, or a mesh tile of any level
const LIB = `window.cov = () => { const W = G.Walk, w = W.w, p = W.p, top = w.lodTop(), Rm = Math.min(w.farR(), top >= 3 ? w.lodR(3) : 1e9) * .96, S = [0, 1, 2].map(k => { const s = new Set(); for (const l of w.lods[k].values()) if (!l.f) s.add(l.x0 + ',' + l.z0); return s; });
  let n = 0, hole = 0, near = 0, nn = 0, c1 = 0, c2 = 0; const ring = [0, 0, 0], rn = [0, 0, 0], fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw); let ahead = 0, an = 0;
  for (let r = 16; r < Rm; r += Math.max(16, r * .06)) for (let a = 0; a < 48; a++) { const x = p.x + Math.cos(a * .1309) * r, z = p.z + Math.sin(a * .1309) * r, tx = Math.floor(x / 64), tz = Math.floor(z / 64);
    let c = w.fineReady(tx, tz), cl = 0; for (let k = 0; k < 3 && !c; k++) { const sz = 64 << k; c = S[k].has(Math.floor(x / sz) * sz + ',' + Math.floor(z / sz) * sz); cl = k; }
    const kr = r < w.lodR(1) ? 0 : r < w.lodR(2) ? 1 : 2, fw = (Math.cos(a * .1309) * fx + Math.sin(a * .1309) * fz) > .7;
    n++; rn[kr]++; if (!c) { hole++; ring[kr]++; } else if (cl > kr) { c1++; if (cl > kr + 1) c2++; } if (fw) { an++; if (!c) ahead++; } if (r < 200) { nn++; if (!c) near++; } }
  let fine = 0; const tx = Math.floor(p.x / 64), tz = Math.floor(p.z / 64); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (w.fineReady(tx + a, tz + b)) fine++;
  return { hole: +(100 * hole / n).toFixed(1), coarse: +(100 * c1 / n).toFixed(1), coarse2: +(100 * c2 / n).toFixed(1), ahead: +(100 * ahead / an).toFixed(1), ring: ring.map((v, i) => rn[i] ? Math.round(100 * v / rn[i]) : 0).join('/'), fine, lods: w.lods.slice(0, 4).map(m => m.size).join(','), out: w.lpend.size, rdy: w.lready.length, todo: w.ltodo.length, q: w.queue.length, gp: w.gpend.size, far: G.FarCache.rd, lodC: Math.round(w.lodC), fogR: Math.round(w.fogR), top, ws: G.LodPool.ws.length, z: Math.round(p.z) }; }; 1`.replace(/\n/g, ' ');
await run([LIB, `G.Quality.lock = ${Q}; 1`]);
const HOLD = `(()=>{ const W = G.Walk, p = W.p, w = W.w; W.night = false; W.dayT = 400; if (!p.fly) W.act('fly'); window.X0 = p.x; window.Z0 = p.z; window.gone = 0; window.go = 0; let last = performance.now();
  const ux = -Math.sin(${YAW}), uz = -Math.cos(${YAW});
  const tick = () => { const n = performance.now(), dt = Math.min(.25, (n - last) / 1000); last = n; if (window.go) window.gone += ${SP} * dt; p.x = X0 + ux * window.gone; p.z = Z0 + uz * window.gone; p.y = Math.max(w.T.at(p.x, p.z), 0) + ${UPC}; p.vy = 0; p.yaw = ${YAW}; p.pitch = -.3; requestAnimationFrame(tick); }; tick(); return 1 })()`.replace(/\n/g, ' ');
await run([HOLD]);
// the world settles at full speed first (as a phone would after a while at rest), then the device slows down
for (let i = 0; i < 120; i++) { const s = await page.evaluate('cov()'); if (!s.hole && !s.out && !s.todo && s.fine === 9 && i > 4) break; await sleep(1000); }
console.log('start', JSON.stringify(await page.evaluate('cov()')));
await page.evaluate(`(()=>{ const P = G.LodPool, d1 = P.done.bind(P); window.wk = { g: 0, gn: 0, l: [0,0,0,0], ln: [0,0,0,0], t0: performance.now() }; P.done = (w, m) => { const j = P.jobs.get(m.j); if (m.gen) { wk.g += m.ms || 0; wk.gn++; } else if (j) { const k = Math.min(3, j.k); wk.l[k] += m.ms || 0; wk.ln[k]++; } d1(w, m); }; return 1 })()`);
if (THR > 1) { const c = await page.createCDPSession(); await c.send('Emulation.setCPUThrottlingRate', { rate: THR });
  await page.evaluate(`(()=>{ const P = G.LodPool, d0 = P.done.bind(P), K = ${+(E.WTHR || THR)} - 1; window.wlate = 0; P.done = (w, m) => { const ms = m.ms || 0, n = performance.now(), t = Math.max(n, w.freeAt || 0) + ms * K; w.freeAt = t; if (t - n < 1) d0(w, m); else setTimeout(() => d0(w, m), t - n); }; return 1 })()`);
  console.log('slowed: the page ×' + THR + ' (CDP), the answers of', await page.evaluate('G.LodPool.ws.length'), 'worker(s) ×' + (E.WTHR || THR) + ' (each answer held back by its own time)'); }
await page.evaluate(`(()=>{ const w = G.Walk.w, lt = w.lodTile.bind(w); window.tk = { got: [0,0,0,0], del: [0,0,0,0], life: [0,0,0,0], dist: [0,0,0,0] }; w.lodTile = (d, k) => { tk.got[Math.min(3, k)]++; const l = lt(d, k); l.born = performance.now(); l.bd = Math.hypot((d.x0 + d.x1) / 2 - w.px, (d.z0 + d.z1) / 2 - w.pz); return l; };
  for (let k = 0; k < 3; k++) { const m = w.lods[k], del = m.delete.bind(m); m.delete = key => { const l = m.get(key); if (l && l.born) { tk.del[k]++; tk.life[k] += (performance.now() - l.born) / 1000; tk.dist[k] += l.bd; } return del(key); }; } return 1 })()`);
await page.evaluate('window.go = 1'); const t0 = Date.now(); let worst = 0, sum = 0, n = 0, wa = 0, cs = 0, cs2 = 0;
while (Date.now() - t0 < FLY * 1000) { await sleep(2000); const s = await page.evaluate('cov()'); worst = Math.max(worst, s.hole); wa = Math.max(wa, s.ahead); sum += s.hole; cs += s.coarse; cs2 += s.coarse2; n++; console.log('fly ' + ((Date.now() - t0) / 1000).toFixed(0).padStart(3), JSON.stringify(s)); }
if (E.SHOT) await run([DRAW, 'wait:4000', `shot:${E.SHOT}-fly.png`, NODRAW]);
await page.evaluate('window.go = 0'); const t1 = Date.now(); let filled = -1;
while (Date.now() - t1 < REST * 1000) { await sleep(2000); const s = await page.evaluate('cov()'); if (filled < 0 && !s.hole) filled = (Date.now() - t1) / 1000; console.log('rest' + ((Date.now() - t1) / 1000).toFixed(0).padStart(3), JSON.stringify(s)); if (!s.hole && !s.out && !s.todo && s.fine === 9) break; }
console.log('worker', await page.evaluate(`(()=>{ const T = (performance.now() - wk.t0) / 1000; return JSON.stringify({ secs: Math.round(T), cols: wk.gn, colMs: +(wk.g / Math.max(1, wk.gn)).toFixed(1), tiles: wk.ln.join('/'), tileMs: wk.l.map((v, i) => +(v / Math.max(1, wk.ln[i])).toFixed(1)).join('/'), busy: +((wk.g + wk.l.reduce((a, b) => a + b, 0)) / 1000 / T).toFixed(2), busyCols: +(wk.g / 1000 / T).toFixed(2) }) })()`));
console.log('tiles', await page.evaluate(`JSON.stringify({ got: tk.got, del: tk.del, life: tk.life.map((v, i) => +(v / Math.max(1, tk.del[i])).toFixed(1)), bornAt: tk.dist.map((v, i) => Math.round(v / Math.max(1, tk.del[i]))) })`));
console.log(`RESULT speed ${SP} thr ${THR}: holes mean ${(sum / n).toFixed(1)}% worst ${worst}% ahead worst ${wa}%, coarser than wanted mean ${(cs / n).toFixed(1)}% (two levels ${(cs2 / n).toFixed(1)}%), filled ${filled < 0 ? 'never in ' + REST + ' s' : filled.toFixed(0) + ' s'} after the stop`);
await browser.close();
