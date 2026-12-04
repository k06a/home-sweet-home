// Inside a frame the plan of a settlement is never made: it comes from a worker. node tools/planfact.test.mjs
// An iPhone's drive on build 548 had Folk.update 208 ms in one frame; with the makers on clocks of their own (PERF_MAKE) the same drive
// in the cloud named what was in it: the first frame near a town made its plan on the page (158 to 420 ms in one piece), then the walking
// grid of its people (54 to 144) and their census (15 to 47). The worker that builds the columns of the town has made the plan already.
// So a plan is a fact of its cell (Facts 'plan', src/game/34_settle.js): a frame that reads it asks a worker and goes on without it, the
// worker answers with the plan, the census and the walking grid, and the page takes it with the block ids turned into its own.
// In a new game beside a town (the world of the town shots):
// 1. flying into a town the page holds no plan of: no frame makes a plan, a census or a walking grid; the plan comes from a worker, and
//    then the town has its people;
// 2. the plan taken is the plan the page makes itself, field by field (compared in the page at the moment it is taken: block ids of
//    the worker's numbering would show here, tools/planx.test.mjs does the same for 27 towns without a browser);
// 3. the plan of the town the player stands in is not let go while other towns are planned;
// 4. a worker that fails is answered with nothing, the failure has a name in the report, and the page makes the plan itself;
// 5. outside a frame and in the land's own scopes a plan is made at once, as ever (a tool, a column the page builds itself).
import './chrome.mjs';   // Chrome as shipped in cloud containers (see there)
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { differ } from './plandiff.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = { type: 'cottage', floors: 2, beds: 3, baths: 2, size: 1, garage: 1, garden: 2, pool: 0, trees: 2, flowers: 1, terrace: 1, fence: 1, furnish: 1, roof: 'any', style: 'any', site: 'town', biome: 'meadow', town: 2, pets: 1 }, SEED = 20261129;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/opt/pw-browsers/chromium'), headless: 'new', protocolTimeout: 0,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0; const pass = t => console.log('ok ' + ++ok + ' ' + t);
try {
  const page = await browser.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.setViewport({ width: 400, height: 300, deviceScaleFactor: 1 });
  // every making of a plan on the page: inside a frame or not, inside an own scope of the land or not, how long; every census and walking
  // grid made inside a frame; every plan taken from a worker, compared at once with the plan the page makes for the same town
  await page.evaluateOnNewDocument(`window.PF = { made: [], pop: 0, nav: 0, taken: [], cmp: 1 }; window.DIFFER = ${differ.toString()};
    { const iv = setInterval(() => {
      if (!window.G || !G.Settle || !G.Folk || G.Settle.__pf) return; clearInterval(iv); const S = G.Settle, F = G.Folk, mk = S.make, tk = S.take, pop = F.pop, nav = F.nav; S.__pf = 1; let quiet = 0;
      const fr = L => L && L.constructor.fr ? 1 : 0;
      S.make = function (L, s) { const t = performance.now(), f = fr(L), sg = L.sg | 0; try { return mk.apply(this, arguments); } finally { if (!quiet) PF.made.push({ fr: f, sg, ms: Math.round(performance.now() - t), n: s.name, game: L === G.Walk.w, at: f ? String(new Error().stack).split('\\n').slice(2, 9).map(l => l.trim().replace(/^at /, '').replace(/ \\(.*$/, '')).join(' < ') : '' }); } };   // (at: who asked, for a making inside a frame)
      F.pop = function (P) { if (!quiet && !P.folk && fr(P.L) && !P.L.sg) PF.pop++; return pop.apply(this, arguments); };
      F.nav = function (P) { if (!quiet && !P.nav && fr(P.L) && !P.L.sg) PF.nav++; return nav.apply(this, arguments); };
      S.take = function (L, s, P, map) {
        const PT = tk.apply(this, arguments), o = { n: s.name, gx: s.gx, gz: s.gz, folk: !!PT.folk, nav: !!PT.nav, own: PT.L === L && s.plan === PT, d: null }; PF.taken.push(o);
        if (PF.cmp) { quiet = 1; try { S.lru = S.lru.filter(q => q !== s); s.plan = null; const PM = S.make(L, s); if (PT.folk) F.pop(PM, s); if (PT.nav) F.nav(PM); o.d = DIFFER(PM, PT, 'P', new Map()); S.lru = S.lru.filter(q => q !== s); s.plan = PT; S.kept(s); } catch (e) { o.d = 'the comparison threw: ' + e.message; } finally { quiet = 0; } }
        return PT; };
      // the flight of part 1, in the game's own time (a software renderer's frames are long, and the game's clock, by which the town's
      // systems look ahead, runs by frames): 150 cells a second towards the middle of the town FS, held f.hold cells outside it until
      // its plan is there, and four times as fast from then on (the rest of the way is not what is measured)
      const T = G.Town, tu = T.update; T.update = function (dt) { const f = PF.fly, p = G.Walk.p, s = window.FS;
        if (f && !f.done) { f.n++; const k = G.Facts.key('plan', s.gx, s.gz), out = f.d - s.R; if (f.asked < 0 && (G.Facts.ask.has(k) || s.plan)) f.asked = out; if (f.came < 0 && s.plan) f.came = out;
          if (out > f.hold || s.plan) f.d = Math.max(0, f.d - (s.plan ? 600 : 150) * Math.min(dt, .1)); else f.held += dt; p.x = s.x + .5 + Math.cos(f.a) * f.d; p.z = s.z + .5 + Math.sin(f.a) * f.d; p.y = s.y + 30; p.vy = 0; if (f.d <= f.to) f.done = 1; }
        return tu.apply(this, arguments); }; }, 2); }`);
  await page.goto('file://' + (process.env.PAGE || path.join(ROOT, 'index.html')), { timeout: 120000 });
  const ev = js => page.evaluate(js);
  const until = async (js, what, n = 600) => { for (let i = 0; i < n; i++) { if (await ev(js).catch(() => false)) return; await sleep(500); } throw new Error('timed out: ' + what); };
  await until('typeof G !== "undefined" && G.Lib.done && G.Lib.loaded >= G.Lib.total', 'the library');
  await ev(`localStorage.setItem('hsh.lang', JSON.stringify('en')); Object.assign(G.P, ${JSON.stringify(P)}); G.UIStart.setSeed(${SEED}); G.Game.play(); 1`); await until('!!G.Walk.w && !!G.Walk.hud && !G.Walk.arr', 'the world'); await sleep(8000);
  assert.ok(await ev('G.LodPool.ok && !!G.Walk.w.pid && !!G.Facts.kinds.plan'), 'the game runs with workers and plans are a kind of fact');
  // a frame that makes a plan, a census or a walking grid, from here on
  const inFrame = () => ev('JSON.stringify({ made: PF.made.filter(m => m.game && m.fr && !m.sg), pop: PF.pop, nav: PF.nav })').then(JSON.parse);
  const s0 = await inFrame(); console.log('the start', JSON.stringify(s0), JSON.stringify(await ev('PF.made')), JSON.stringify(await ev('PF.taken')));
  // 1. into a town the page holds no plan of: the nearest one that is not the home town, approached from beyond the distance at which
  // its plan is asked for (ST_AHEAD, 1200 cells from its disc) at the speed of a car on a highway (150 cells a second, 108 km/h).
  // Outside the town the flight waits for the plan, and the log says how long before the town's edge it came: a plan that comes
  // after the player is made by the page itself, with the column under the player's body (the land's own scope), and that is the
  // one making the rule leaves; this test is about a frame, not about how fast a loaded machine's worker is
  const far = JSON.parse(await ev(`(() => { const W = G.Walk, w = W.w, p = W.p, S = G.Settle, seen = new Set(); let b = null, bd = 1e9;
    for (let dz = -6000; dz <= 6000; dz += 200) for (let dx = -6000; dx <= 6000; dx += 200) { const q = S.at(w.T, p.x + dx, p.z + dz); if (!q || seen.has(q) || q.plan || q.gx == null) continue; seen.add(q); const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > q.R + 1500 && d < bd) { bd = d; b = q; } }
    if (!b) return 'null'; window.TS = b; const a = Math.atan2(p.z - b.z, p.x - b.x), d0 = b.R + 1300; p.fly = true; p.x = b.x + Math.cos(a) * d0; p.z = b.z + Math.sin(a) * d0; p.y = b.y + 30; p.vy = 0; W.syncButtons();
    return JSON.stringify({ n: b.name, kind: b.kind, R: b.R, gx: b.gx, gz: b.gz, x: b.x, z: b.z, y: b.y, a, d0 }); })()`));
  assert.ok(far, 'a town without a plan within 6000 cells of the start');
  const m0 = await ev('PF.made.length'), t0 = await ev('PF.taken.length');
  const fly = async (what, o) => { await ev(`PF.fly = Object.assign({ asked: -1, came: -1, held: 0, done: 0, n: 0, hold: 400, to: 0 }, ${JSON.stringify(o)}); 1`);
    for (let i = 0; ; i++) { const f = JSON.parse(await ev('JSON.stringify(PF.fly)')); if (f.done) return f; if (i % 40 === 39) console.log(`  ${what}: ${Math.round(f.d)} cells to go, asked ${Math.round(f.asked)}, the plan ${f.came < 0 ? 'not there' : 'there'}, held ${f.held.toFixed(1)} s, frame ${f.n}`); if (i > 1800) throw new Error('timed out: ' + what + ' ' + JSON.stringify(f)); await sleep(500); } };
  await ev('window.FS = TS; 1'); const fl = await fly('the flight into the town', { a: far.a, d: far.d0 }), asked = Math.round(fl.asked), came = Math.round(fl.came);
  await until('G.Folk.s === TS && G.Folk.P === TS.plan && G.Folk.list.length > 0', 'the people of the town', 240);
  const s1 = await inFrame(), made1 = JSON.parse(await ev(`JSON.stringify(PF.made.slice(${m0}))`)), taken1 = JSON.parse(await ev(`JSON.stringify(PF.taken.slice(${t0}))`)), folk1 = await ev('G.Folk.list.length');
  console.log('the town', JSON.stringify(far), 'made on the page', JSON.stringify(made1), 'taken', JSON.stringify(taken1), 'people in sight', folk1, `asked ${asked} cells from its disc, the plan came ${came} cells from it (${(asked - came) / 150 | 0} s of the game after), the flight waited ${fl.held.toFixed(1)} s for it`);
  assert.ok(asked > 800, `the plan is asked for well ahead of the town: ${asked} cells from its disc`);
  assert.deepEqual(made1.filter(m => m.game), [], 'the page makes no plan on the way into the town, in a frame or out of one');
  assert.equal(s1.pop - s0.pop, 0, 'no frame makes the census of the town'); assert.equal(s1.nav - s0.nav, 0, 'no frame makes the walking grid of the town');
  const tk = taken1.find(t => t.gx === far.gx && t.gz === far.gz);
  assert.ok(tk && tk.own && tk.folk && tk.nav, `the plan of ${far.n} was taken from a worker, with its census and walking grid, and hangs on the page's own land and settlement: ${JSON.stringify(tk)}`);
  pass(`flying into ${far.n} (kind ${far.kind}, radius ${far.R}): asked of a worker ${asked} cells ahead, its plan there ${came} cells ahead; no frame makes its plan, census or walking grid; the worker's plan is taken and ${folk1} people are in sight`);
  // 2. every plan taken is the plan the page makes
  const all = JSON.parse(await ev('JSON.stringify(PF.taken)')), off = all.filter(t => t.d !== '');
  assert.deepEqual(off, [], 'a plan taken from a worker is the plan the page makes for the same town');
  pass(`${all.length} plans taken from workers (${all.map(t => t.n).join(', ')}), each the plan the page makes itself, block ids and all`);
  // 3. the plan in use stays: twenty other towns are planned (outside a frame: made here), the player's town keeps its plan and its people
  const lru = JSON.parse(await ev(`(() => { const W = G.Walk, w = W.w, S = G.Settle, seen = new Set([TS]), P0 = TS.plan; let n = 0; PF.cmp = 0;
    for (let r = 1; r < 40 && n < 20; r++) for (let dz = -r; dz <= r && n < 20; dz++) for (let dx = -r; dx <= r && n < 20; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const c = S.cell(w.T, TS.gx + dx, TS.gz + dz), q = c && c.s; if (!q || seen.has(q)) continue; seen.add(q); S.own(w, q); S.plan(w, TS); n++; }
    return JSON.stringify({ n, kept: S.lru.filter(q => q.plan).length, same: TS.plan === P0, len: S.lru.length }); })()`));
  await sleep(1500); const folk3 = await ev('G.Folk.s === TS && G.Folk.P === TS.plan ? G.Folk.list.length : -1');
  console.log('twenty more towns', JSON.stringify(lru), 'people', folk3);
  assert.ok(lru.n === 20 && lru.same && lru.kept <= 14 && lru.len <= 14, `after ${lru.n} more towns the list keeps ${lru.kept} plans and the plan of the player's town is the same one: ${JSON.stringify(lru)}`);
  assert.ok(folk3 > 0, 'the people of the town are still there: ' + folk3);
  pass(`${lru.n} more towns planned: ${lru.kept} plans kept, the plan of the town the player stands in among them, its ${folk3} people still there`);
  // 4. a worker that fails: the next town is approached, its plan is asked for, the answer is a failure, and the page makes the plan
  // itself (the frame that reads it, or the column under the player's body)
  const fail = JSON.parse(await ev(`(() => { const W = G.Walk, w = W.w, p = W.p, S = G.Settle, F = G.Facts; let b = null, bd = 1e9;
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) { const c = S.cell(w.T, TS.gx + dx, TS.gz + dz), q = c && c.s; if (!q || q.plan || q === TS) continue; const d = Math.hypot(q.x - TS.x, q.z - TS.z); if (d < bd) { bd = d; b = q; } }
    if (!b) return 'null'; window.TF = window.FS = b; const f = G.LodPool.fact; window.FJ = []; G.LodPool.fact = function (L, kind, gx, gz) { if (kind !== 'plan') return f.apply(this, arguments); const j = 9e8 + FJ.length; FJ.push({ j, gx, gz }); return j; }; window.FREST = () => { G.LodPool.fact = f; };
    return JSON.stringify({ n: b.name, R: b.R, gx: b.gx, gz: b.gz, a: Math.atan2(TS.z - b.z, TS.x - b.x) }); })()`));
  assert.ok(fail, 'another town without a plan');
  const m4 = await ev('PF.made.length'); await fly('to the next town', { a: fail.a, d: fail.R + 500, hold: 0, to: fail.R + 500 });
  await ev('PF.fly = Object.assign(PF.fly, { done: 0, hold: 500, to: -1 }); G.Town.lotT = 0; 1');   // (stands there, 500 cells from its disc; the town's systems look ahead in their next frame)
  await until(`FJ.some(q => q.gx === ${fail.gx} && q.gz === ${fail.gz})`, 'the plan of the next town is asked of a worker', 600);
  await sleep(3000); assert.ok(await ev(`!TF.plan && PF.made.length === ${m4}`), 'while the worker has not answered there is no plan, and nobody makes it');
  await ev(`(() => { const q = FJ.find(q => q.gx === ${fail.gx} && q.gz === ${fail.gz}); G.Facts.took({ fact: 1, k: 'plan', j: q.j, id: G.Walk.w.pid, gx: q.gx, gz: q.gz, r: null, err: 'planfact.test: the worker did not answer' }, null); FREST(); PF.fly.hold = 1e9; PF.fly.to = 0; PF.fly.d = ${fail.R + 200}; G.Town.lotT = 0; })()`);   // (and on to the edge of the town, where its people are looked for)
  await until('!!TF.plan', 'the plan the page makes itself after a failure', 600);
  const made4 = JSON.parse(await ev(`JSON.stringify(PF.made.slice(${m4}))`)), named = await ev(`[...G.Guard.errs.values()].some(e => /Facts\\.plan/.test(JSON.stringify(e)))`);
  console.log('after a failure', JSON.stringify(made4), 'named', named);
  assert.ok(made4.some(m => m.game && m.n === fail.n), 'the page made the plan itself: ' + JSON.stringify(made4));
  assert.ok(named, 'the failure has a name in the report (Facts.plan)');
  await ev('PF.fly.hold = 0; 1'); await until('PF.fly.done === 1 && G.Folk.s === TF && G.Folk.list.length > 0', 'the people of the town after a failure', 600);
  pass(`a worker's failure for ${fail.n}: no plan while it is awaited, then the page makes it itself (${made4.map(m => m.ms + ' ms').join(', ')}), the failure is named and the town has its people`);
  // 5. outside a frame, and in an own scope of the land inside one, a plan is made at once
  const out = JSON.parse(await ev(`(() => { const w = G.Walk.w, S = G.Settle, Land = w.constructor, o = {}, pick = () => { for (let r = 1; r < 60; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const c = S.cell(w.T, TF.gx + dx, TF.gz + dz), q = c && c.s; if (q && !q.plan) return q; } return null; };
    const a = pick(); o.out = !!(a && S.plan(w, a)); const b = pick(), fr0 = Land.fr; Land.fr = 1;
    try { w.sg++; try { o.own = !!(b && S.plan(w, b)); } finally { w.sg--; } const c = pick(); o.asked = c ? S.plan(w, c) === null && G.Facts.ask.has(G.Facts.key('plan', c.gx, c.gz)) : false; o.made = c ? S.own(w, c) === c.plan && !!c.plan : false; } finally { Land.fr = fr0; }
    return JSON.stringify(o); })()`));
  assert.deepEqual(out, { out: true, own: true, asked: true, made: true }, 'outside a frame and in an own scope a plan is made at once; a read in a frame asks and waits; Settle.own makes it in a frame too');
  pass('outside a frame and in the land\'s own scopes a plan is made at once; Settle.own makes it wherever it is called');
  assert.deepEqual(errs, [], 'no page errors');
  console.log(`ok: ${ok} checks`);
} finally { await browser.close(); }
