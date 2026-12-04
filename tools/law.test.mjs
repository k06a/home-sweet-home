// The police (src/game/79_law.js) in the built game: node tools/law.test.mjs
// 1. the player's own house and lot are theirs: the pickaxe all over the lot and full-power dynamite at its corners and fences call nobody;
// 2. a pickaxe hole in the neighbours' house calls nobody either, their wall broken by the player's car does, a tree, a pole or a fence knocked
// down by the car does not (Anton: only a house wall broken by a car or a blast, or a tree set on fire); 3. the patrol cars set out from the police station and drive the roads (never appear next to the
// player); 4. an officer has to hold on to the player for two seconds before the arrest; 5. a player who drives off is followed by the cars
// and caught once they stop; 6. a swimmer gets a police boat that comes over the water from far away and takes them; 7. a player on a dragon
// gets a helicopter that keeps close behind them; 8. dynamite at the neighbours' only brings the police when somebody saw the charge being set
// or saw the player alone near the blast; 9. so does a car blown up (not the player's own); 10. caught by the SWAT team, the player is flown
// to the station in their helicopter. 4b: a reload brings back the arrest, the cell with the time left, the ride home and the parole.
// 11–14. the arrest is the work of the police together: the handcuffs from behind, the player walked on their own feet (by the gate of a
// lot, round a house) to the car that comes along the road for them, in by the door of a back seat, the officers by theirs (Drive.board),
// the car stands until its crew is in; where no walk leads, a black moment. 15–16. a ride that cannot go on (deep water ahead: no driver
// rolls into it; the car under water: the player is out once) is cut, and the player is never put back above a sunk car.
// 17. what a vehicle does is the deed of whoever is at its wheel: a passenger (a taxi, a bus, somebody's car) answers for nothing.
// 18. caught in a vehicle, the player gets out by the door of their seat on their own feet, and the handcuffs wait for it. 19. the cars of a
// station stand at its kerb (a street, never the door), come out one after another (none inside another or in a wall), and a driver of the
// game that is in blocks is never lifted onto a roof.
// @parts LAW=a,b,c,d,e
import './chrome.mjs';   // Chrome as shipped in cloud containers (see there)
import assert from 'node:assert';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = { type: 'cottage', floors: 2, beds: 3, baths: 2, size: 1, garage: 1, garden: 2, pool: 0, trees: 2, flowers: 1, terrace: 1, fence: 1, furnish: 1, roof: 'any', style: 'any', site: ['town'], biome: 'meadow', town: 2, pets: 1 };
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/opt/pw-browsers/chromium'), headless: 'new', protocolTimeout: 0,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
try {
  const page = await browser.newPage(), sleep = ms => new Promise(r => setTimeout(r, ms)), errs = [];
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 1, hasTouch: true, isMobile: false });
  await page.goto('file://' + path.join(ROOT, 'index.html'));
  const until = async (js, what) => { for (let i = 0; i < 600; i++) { if (await page.evaluate(js).catch(() => false)) return; await sleep(500); } throw new Error('timed out: ' + what); };
  const ev = js => page.evaluate(js);
  await until('typeof G !== "undefined" && G.Lib.done && G.Lib.loaded >= G.Lib.total', 'the library');
  await ev(`localStorage.setItem('hsh.lang', JSON.stringify('en')); Object.assign(G.P, ${JSON.stringify(P)}); G.UIStart.setSeed(20261129); G.Game.play(); 1`); await until('!!G.Walk.w && !!G.Walk.hud', 'the world'); await sleep(8000);
  await ev(`(() => {
    const W = G.Walk, w = W.w, T = w.T, L = G.Law;
    window.run = (s, cond) => { for (let i = 0; i < s * 30; i++) { W.update(1 / 30); if (cond && cond()) break; } return L.st; };
    window.NEED = (c, len) => len / (.4 * G.Vcls.get(c).top);   // the seconds a way of len cells needs: at two fifths of the top speed of the car's class (parts 3 and 5)
    window.gy = (x, z) => { let y = Math.floor(T.at(x, z)) + 3; while (!w.get(x, y - 1, z)) y--; return y; };
    window.put = (x, z, n) => { const y = gy(x, z) - 1; W.setMode('boom'); G.Boom.setPow(n); G.Boom.last = 0; G.Build.tap({ x, y, z, nx: 0, ny: 1, nz: 0, id: w.get(x, y, z) }); W.setMode('look'); return G.Boom.list.length; };
    window.dig = (x, z, h) => { const g = Math.floor(T.at(x, z)), c = []; for (let y = g + 1; y < g + (h || 5); y++) if (w.get(x, y, z)) c.push([x, y, z, 0]); if (!c.length) return 0; W.setMode('del'); G.Build.setBlocks(c); W.setMode('look'); return c.length; };
    window.called = () => L.st || (L.alarm ? 1 : 0);
    return 1; })()`);
  const on = k => !process.env.LAW || process.env.LAW.split(',').includes(k);   // @parts: a = 1–4b, b = 5–7, c = 8–10, d = 11–16, e = 17–19 (each its own job)
  if (on('a')) {
  // 1. the own lot
  {
    const n = await ev('(() => { const T = G.Walk.w.T; let n = 0; for (let x = 0; x < T.lx; x += 5) for (let z = 0; z < T.lz; z += 5) n += dig(x, z) ? 1 : 0; return n })()');
    assert(n > 20, 'something was dug on the own lot: ' + n);
    assert.equal(await ev('run(10)'), 0, 'the pickaxe on the own lot calls nobody'); assert.equal(await ev('called()'), 0);
    const T = await ev('[G.Walk.w.T.lx, G.Walk.w.T.lz]');
    for (const [x, z] of [[T[0] >> 1, 30], [2, 6], [T[0] - 3, 6], [2, T[1] >> 1], [T[0] - 3, T[1] >> 1], [T[0] >> 1, 1], [2, T[1] - 3], [T[0] - 3, T[1] - 3]]) {
      await ev(`(() => { G.Law.reset(G.Walk.w); return put(${x}, ${z}, 8) })()`); const st = await ev('run(16)');
      assert.equal(st + await ev('called()'), 0, `full-power dynamite at ${x},${z} on the own lot calls nobody`);
      await ev('G.Build.undoLast(); 1');
    }
    console.log(`own lot: ${n} pickaxe holes and 8 blasts, no police`);
  }
  }
  let b;
  if (on('a')) {
  // 2. the neighbours' house
  {
    // a wall of the house itself (from z 32 on; posts of a porch in front of it are not walls)
    b = await ev(`(() => { const w = G.Walk.w, T = w.T, L = G.Law, ok = (x, y, z) => { const id = w.get(x, y, z); return id && !L.nat.includes(w.pm[id]) && w.transp[id] !== 2 && L.born(x, y, z, id); };
      for (let x = -30; x > -170; x--) for (let z = 31; z < 60; z++) { const g = Math.floor(T.at(x, z)); let wall = true; for (let y = g + 1; y < g + 4 && wall; y++) if (!ok(x, y, z)) wall = false; if (wall) return [x, z]; } return null })()`);
    assert(b, 'a neighbours\' house');
    // Anton: a pickaxe calls nobody; a wall broken by the player's car (Crash → harm 'crash') does
    await ev(`(() => { G.Law.reset(G.Walk.w); window.H0 = G.Hist.at; return dig(${b[0]}, ${b[1]}) })()`);
    assert.equal(await ev('run(12)') + await ev('called()'), 0, 'a pickaxe hole in the neighbours\' house calls nobody');
    await ev('(() => { while (G.Hist.at > H0) G.Build.undoLast(); return 1 })()');
    // a tree, a pole, a fence, a lamp knocked down by the car: built by the world, but not a house, so nobody's business
    const np = await ev(`(() => { const w = G.Walk.w, T = w.T, L = G.Law, out = []; L.reset(w);
      const ok = (x, y, z) => { const id = w.get(x, y, z); return id && !L.nat.includes(w.pm[id]) && w.transp[id] !== 2 && L.born(x, y, z, id); };
      for (let x = -10; x > -400 && out.length < 6; x -= 1) for (let z = 1; z < 120 && out.length < 6; z += 1) { if (L.house(x, z)) continue; const g = Math.floor(T.at(x, z)), c = [];
        for (let y = g + 1; y < g + 4; y++) if (ok(x, y, z)) c.push(x, y, z, w.get(x, y, z)); if (c.length < 8) continue; out.push([x, z, w.pm[c[3]], L.harm(c, 4, 'crash')]); x -= 6; }
      return out })()`);
    assert(np.length, 'something built that is not a house: ' + JSON.stringify(np));
    assert(np.every(o => !o[3]), 'a car knocking down what is not a house calls nobody: ' + JSON.stringify(np));
    assert.equal(await ev('run(10)') + await ev('called()'), 0, 'no police for knocking down trees and poles');
    // a town: its buildings are houses, its trees and lamps are not
    const tw = await ev(`(() => { const w = G.Walk.w, T = w.T, L = G.Law, p = G.Walk.p; let s = null; for (let r = 0; r < 4000 && !s; r += 200) for (let a = 0; a < 6.28 && !s; a += .3) { const q = G.Settle.at(T, p.x + r * Math.cos(a), p.z + r * Math.sin(a)); if (q && q.R > 60 && G.Settle.plan(w, q).bld.length > 5) s = q; }
      if (!s) return null; const P = G.Settle.plan(w, s), bl = P.bld, tr = P.trees.filter(t => Math.hypot(t.x - s.x, t.z - s.z) < s.R - 4);
      return { b: bl.length, bh: bl.filter(b => { const v = b.vols[0]; return L.house(v.x0, (v.z0 + v.z1) >> 1) && L.house((v.x0 + v.x1) >> 1, v.z1); }).length, t: tr.length, th: tr.filter(t => L.house(t.x, t.z)).length } })()`);
    assert(tw && tw.b > 5 && tw.bh === tw.b, 'every wall of a town building is a house: ' + JSON.stringify(tw));
    assert(!tw.t || tw.th <= tw.t * .1, 'town trees are not houses: ' + JSON.stringify(tw));
    const cr = await ev(`(() => { const w = G.Walk.w, T = w.T, L = G.Law, x = ${b[0]}, z = ${b[1]}, g = Math.floor(T.at(x, z)), c = []; L.reset(w);
      for (let y = g + 1; y < g + 4; y++) c.push(x, y, z, w.get(x, y, z)); return [L.house(x, z), L.harm(c, 4, 'crash')] })()`);
    assert.deepEqual(cr, [true, true], 'the wall is a house and a car through it is an offence');
    assert.equal(await ev('run(12, () => G.Law.st)'), 1, 'a car through the neighbours\' house brings the police');
    console.log(`neighbours' house at ${b}: a pickaxe calls nobody, a car through the wall calls the police; ${np.length} trees/poles/fences knocked down: nobody; town ${JSON.stringify(tw)}`);
  }
  // 3. the cars come from the station along the roads
  {
    // the station is where the world has it (in this one 2450 cells away, 8400 by road), so the time the car has is the time its way
    // needs: NEED of a way is its length at two fifths of the top speed of the car's class (a car that keeps to the bends of a road
    // makes about two thirds of its top; one that is stuck makes nothing). 90 s for the call and the search of the way before that.
    const r = await ev(`(() => { const L = G.Law, p = G.Walk.p, S = L.sta; let first = null, far = 0, t = 0, t0 = -1, cap = 90, len = 0;
      for (; t < cap && !(L.cars[0] && L.cars[0].lg && L.cars[0].lg.done); t += 1 / 30) { G.Walk.update(1 / 30); const c = L.cars[0]; if (c && !c.hid && !first) first = [c.x, c.z];
        if (c && c.lg && c.lg.l) { far = Math.max(far, c.lg.l.pts.length); if (t0 < 0) t0 = t; len = Math.max(len, c.lg.l.L); cap = t0 + NEED(c, len) + 10; } }
      const c = L.cars[0]; return { S: S && [S.x, S.z], first, t: Math.round(t - t0), cap: Math.round(cap - t0), len: Math.round(len), d0: first && Math.hypot(first[0] - p.x, first[1] - p.z), dS: first && S && Math.hypot(first[0] - S.x, first[1] - S.z), road: far, done: c && c.lg && c.lg.done, at: c && [c.x, c.y, c.z].map(Math.round), v: c && +c.v.toFixed(1), s: c && c.lg && Math.round(c.lg.s), L: c && c.lg && c.lg.l && Math.round(c.lg.l.L), hid: c && c.hid, hit: c && c.hit, in: c && G.Town.cars.indexOf(c) >= 0, ld: c && G.Town.loaded(c.x, c.z), me: [p.x, p.y, p.z].map(Math.round) } })()`);
    assert(r.S && r.first, 'a station and a car: ' + JSON.stringify(r));
    assert(r.dS < 60, 'the car sets out from the station: ' + JSON.stringify(r)); assert(r.d0 > 300, 'not next to the player');
    assert(r.road > 4, 'its way follows the roads'); assert(r.done, 'it arrives in the time its way needs: ' + JSON.stringify(r));
    console.log(`the car set out ${Math.round(r.d0)} cells away at the station and came along ${r.road} points of road: ${r.len} cells in ${r.t} s (its way had ${r.cap} s)`);
  }
  // 4. two seconds to arrest
  {
    const r = await ev(`(() => { const L = G.Law, p = G.Walk.p; run(30, () => L.cops.length && !L.cops[0].brd);   /* out of the car by the door first (Drive.board) */ const o = L.cops[0]; if (!o) return null;
      const hold = () => { o.x = p.x + 1; o.z = p.z; o.y = p.y; o.cl = null; }; const a = []; for (let i = 0; i < 45; i++) { hold(); G.Walk.update(1 / 30); } a.push(L.st);
      for (let i = 0; i < 25 && L.st === 1; i++) { hold(); G.Walk.update(1 / 30); } a.push(L.st); return a })()`);
    assert(r, 'officers out'); assert.equal(r[0], 1, 'not yet after 1.5 s'); assert.equal(r[1], 2, 'arrested after 2 s');
    console.log('arrest after two seconds');
  }
  // 4b. a reload keeps it all: handcuffed → on the back seat to the station, the cell with the time that was left, the ride home, the parole
  // (the restore waits for the town around the player and the station: real seconds while the land loads, hence `until`)
  {
    await ev(`(() => { const W = G.Walk, L = G.Law, w = W.w, K = G.Ent.kinds.law; window.R4 = {}; window.reload = () => { const rows = JSON.parse(JSON.stringify(K.save(w))); if (W.ride) { L.let = 1; G.Drive.exit(true); L.let = 0; } L.reset(w); K.load(rows, K.v, w); return rows[0] && rows[0].s; }; return 1 })()`);
    const R = k => ev(`(() => { const W = G.Walk, L = G.Law; return { st: L.st, t: Math.round(L.t), ride: !!(W.ride && L.car && W.ride.car === L.car), k: L.car && L.car.lg && L.car.lg.k } })()`);
    // a ride is driven the whole way (no black moment): run it in short steps with real time between them, for the land to load on the way
    const drive = async (st, what) => { const t = Date.now(); while (await ev(`run(3, () => G.Law.st === ${st})`) !== st) { if (Date.now() - t > 1200000) throw new Error('timed out: the ride ' + what + ' ' + await ev(`(() => { const L = G.Law, c = L.car, p = G.Walk.p, l = c && c.lg; return JSON.stringify({ st: L.st, p: [p.x, p.z].map(Math.round), c: c && { x: Math.round(c.x), z: Math.round(c.z), v: +c.v.toFixed(1), phy: c.phy, k: l && l.k, s: l && l.l && Math.round(l.s), L: l && l.l && Math.round(l.l.L), done: l && l.done, bk: c.bk, stN: c.stN, blkT: c.blkT, hid: c.hid }, gate: L.gate().map(Math.round) }) })()`)); await sleep(250); } };
    const st0 = await ev('G.Law.st'); assert.equal(st0, 2, 'handcuffed before the reload');
    await ev('reload()'); await until('!G.Law.pend', 'the restore of the arrest'); const r2 = await R();
    assert(r2.st === 3 && r2.ride && r2.k === 'go', 'handcuffed: after a reload on the back seat to the station ' + JSON.stringify(r2));
    await drive(4, 'to the cell'); await sleep(3000); await ev('run(3)'); const t0 = await ev('G.Law.t');
    assert.equal(await ev('G.Law.st'), 4, 'in the cell');
    await ev('reload()'); await until('!G.Law.pend', 'the restore of the cell'); const r4 = await R(), inCell = await ev('(() => { const C = G.Law.cell(), p = G.Walk.p; return C ? Math.hypot(p.x - C.x, p.z - C.z) / C.r : -1 })()');   // (the share of the way from the middle of the cell to its bars)
    assert(r4.st === 4 && Math.abs(r4.t - t0) <= 3 && inCell >= 0 && inCell < 1.05, 'the cell after a reload, the same time left ' + JSON.stringify({ r4, t0, inCell }));
    await ev('G.Law.t = .5; run(10, () => G.Law.st === 5)'); assert.equal(await ev('G.Law.st'), 5, 'out of the cell into the car');
    await ev('reload()'); await until('!G.Law.pend', 'the restore of the ride home'); const r5 = await R();
    assert(r5.st === 5 && r5.ride && r5.k === 'home', 'the ride home after a reload ' + JSON.stringify(r5));
    await drive(6, 'home'); assert.equal(await ev('G.Law.st'), 6, 'home on parole');
    await ev('G.Law.t = 123; reload()'); await until('!G.Law.pend', 'the restore of the parole'); const r6 = await R();
    assert(r6.st === 6 && Math.abs(r6.t - 123) <= 1, 'the parole after a reload ' + JSON.stringify(r6));
    // a save of an older build (Ent 'law' v1: no station in it) brings back the ride too, not a parole
    await ev(`(() => { const W = G.Walk, L = G.Law, w = W.w, K = G.Ent.kinds.law; L.reset(w); K.load([{ s: 3 }], 1, w); return 1 })()`); await until('!G.Law.pend', 'the restore of an old save'); const r1 = await R();
    assert(r1.st === 3 && r1.ride && r1.k === 'go', 'an old save: on the way to the station ' + JSON.stringify(r1));
    // the player's own story: it is no part of the world sent to a guest, and comes back by itself when the surroundings are rebuilt
    const mine = await ev(`(() => { const E = G.Ent, w = G.Walk.w, m = E.mine(E.pack(w)); return { own: Object.keys(m), law: m.law && m.law.r[0] && m.law.r[0].s, now: E.mineNow().law.r[0].s } })()`);
    assert(mine.own.includes('law') && mine.law === 3 && mine.now === 3, 'the police are the player\'s own: ' + JSON.stringify(mine));
    console.log('reload: handcuffed, the cell (' + Math.round(t0) + ' s left), the ride home and the parole all come back as they were; an old save too');
  }
  }
  if (on('b')) {
  // 5. the chase by car: the officers get back in, the car follows the player at the wheel, they are caught once they stop
  {
    const r = await ev(`(() => { const W = G.Walk, L = G.Law, w = W.w; if (W.ride) { L.let = 1; G.Drive.exit(true); L.let = 0; } L.reset(w);
      const [gx, gz] = L.gate(), c = G.Drive.own('car_sport', null, gx, G.Ground.road(gx, gz), gz, Math.PI / 2, 0); G.Town.place(c, 0); G.Drive.enter({ u: c, n: 0, now: 1 }); L.wanted(); L.next = 1;
      let chase = 0, best = 1e9; const wet = () => { const R = W.ride && W.ride.car || c; for (let d = 0; d <= 60; d += 10) { const x = R.x + Math.sin(R.yaw) * d, z = R.z + Math.cos(R.yaw) * d; if (w.T.at(x, z) < w.T.wl + .5) return true; } return false; };   // (it brakes before the water: a chase by car, not by boat)
      for (let i = 0; i < 120 * 30 && !(chase && i > 30 * 30); i++) { const R = W.ride && W.ride.car || c; G.Drive.tank = 1, W.joy = [0, !wet() ? -1 : R.v > .5 ? 1 : 0]; W.update(1 / 30); for (const q of L.cars) if (q.lg && q.lg.k === 'chase') chase = 1; }
      G.Drive.tank = 1, W.joy = [0, 0]; window.HC = c; window.HB = best; window.HG = [gx, gz]; window.HF = chase; window.HN = 0; return { chase } })()`);
    // stopped: the cars come up in short steps with real time between them (the land where the player drove to loads meanwhile). A car
    // still far away on its way from the station keeps that way while it ends near enough to the player (Law.pursue: within three tenths
    // of what is left of it) and takes a way after them when it does not: so "a car follows them" is seen any time until they are caught,
    // and the time the cars have is 120 s and what the longest of their ways needs (NEED, as in part 3)
    for (let k = 0; k * 2 < 120 + await ev('HN') && await ev('G.Law.st') === 1; k++) { await ev(`(() => { const L = G.Law; for (let i = 0; i < 60 && L.st === 1; i++) { G.Walk.update(1 / 30);
      for (const q of L.cars) { if (!q.hid) HB = Math.min(HB, Math.hypot(q.x - HC.x, q.z - HC.z)); if (q.lg && q.lg.k === 'chase') HF = 1; if (q.lg && q.lg.l && !q.boat) HN = Math.max(HN, NEED(q, q.lg.l.L)); } } return 1 })()`); await sleep(250); }
    Object.assign(r, await ev(`(() => { const L = G.Law; return { chase: HF, need: Math.round(HN), m: L.m, st: L.st, best: Math.round(HB), far: Math.round(Math.hypot(HC.x - HG[0], HC.z - HG[1])) } })()`));
    assert(r.far > 300, 'the player drove off: ' + JSON.stringify(r)); assert(r.chase, 'a car follows them'); assert.equal(r.st, 2, 'caught after they stop: ' + JSON.stringify(r));
    console.log(`drove ${r.far} cells away: followed and caught (a car came within ${r.best})`);
  }
  // 6. a police boat after a swimmer
  {
    const r = await ev(`(() => { const W = G.Walk, L = G.Law, w = W.w, T = w.T, p = W.p; if (W.ride) { L.let = 1; G.Drive.exit(true); L.let = 0; } L.reset(w);
      let at = null; for (let r = 20; r < 900 && !at; r += 10) for (let a = 0; a < 64; a++) { const x = Math.round(40 + Math.sin(a / 64 * 6.283) * r), z = Math.round(-40 + Math.cos(a / 64 * 6.283) * r); if (T.wl - T.at(x, z) > 6) { at = [x, z]; break; } }
      if (!at) return null; p.x = at[0] + .5; p.z = at[1] + .5; T.at(p.x, p.z); p.y = T.wl - 2; p.vy = 0; run(1); L.wanted(); L.next = 1; let d0 = 0, b = null;
      for (let i = 0; i < 60 * 30 && L.st === 1; i++) { W.update(1 / 30); const c = L.cars.find(c => c.boat); if (c && !b) { b = c; d0 = Math.hypot(c.x - p.x, c.z - p.z); } }
      return { at, where: L.m, boat: !!b, d0: Math.round(d0), cars: L.cars.filter(c => !c.boat).length, st: L.st } })()`);
    assert(r, 'deep water near home'); assert.equal(r.where, 'water', 'swimming: ' + JSON.stringify(r)); assert(r.boat && r.d0 > 100, 'a boat comes from far away: ' + JSON.stringify(r));
    assert(r.st >= 2, 'it takes the swimmer: ' + JSON.stringify(r));
    console.log(`swimming at ${r.at}: a police boat set out ${r.d0} cells away and took them`);
    await ev('run(4); 1');
  }
  // 7. a helicopter after a dragon rider
  {
    const r = await ev(`(() => { const W = G.Walk, L = G.Law, w = W.w, p = W.p; L.reset(w); p.fly = false; p.x = 60; p.z = -3; p.y = gy(60, -3) + 1; run(1);
      const b = G.Fauna.make(G.Lib.byId.dragon, p.x + 2, p.y + 12, p.z + 9, 2.4), u = G.Drive.mount(b); G.Drive.enter({ u, n: 0, now: 1 }); run(1);
      W.keys = { KeyW: true }; p.pitch = .5; run(4); L.wanted(); L.next = 1; let d = 1e9; const tr = [];   // (tr: where the first helicopter was every 5 s, for a failure)
      for (let i = 0; i < 40 * 30; i++) { W.keys = { KeyW: true }; p.yaw += .006; p.pitch = p.y - G.Ground.road(p.x, p.z) < 70 ? .15 : -.05; W.update(1 / 30); if (i > 30 * 30) for (const h of L.air) d = Math.min(d, Math.hypot(h.x - p.x, h.z - p.z)); const h = L.air[0]; if (h && i % 150 === 0) tr.push([Math.round(h.x - p.x), Math.round(h.y - p.y), Math.round(h.z - p.z), Math.round(h.v), +(h.blk || 0).toFixed(1)]); }
      W.keys = {}; return { m: L.m, n: L.air.length, d: Math.round(d), cars: L.cars.length, tr } })()`);
    assert.equal(r.m, 'air', 'flying: ' + JSON.stringify(r)); assert(r.n >= 1 && r.d < 150, 'a helicopter keeps close: ' + JSON.stringify(r)); assert.equal(r.cars, 0, 'no cars after a dragon');
    console.log(`on a dragon: ${r.n} helicopter(s), the nearest within ${r.d} cells`);
  }
  }
  if (on('c')) {
    if (!b) { b = await ev(`(() => { const w = G.Walk.w, T = w.T, L = G.Law, ok = (x, y, z) => { const id = w.get(x, y, z); return id && !L.nat.includes(w.pm[id]) && w.transp[id] !== 2 && L.born(x, y, z, id); };
      for (let x = -30; x > -170; x--) for (let z = 31; z < 60; z++) { const g = Math.floor(T.at(x, z)); let wall = true; for (let y = g + 1; y < g + 4 && wall; y++) if (!ok(x, y, z)) wall = false; if (wall) return [x, z]; } return null })()`); assert(b, 'a neighbours\' house'); }
  // 8. dynamite: who saw what (the people around are stubbed: L.folks)
  {
    const r = await ev(`(() => { const W = G.Walk, w = W.w, L = G.Law, p = W.p, f0 = L.folks, out = {}; if (W.ride) { L.let = 1; G.Drive.exit(true); L.let = 0; } W.keys = {};
      const b = ${JSON.stringify(b)}, one = (k, wit0, wit1, far, other) => { L.reset(w); G.Evt.reset(); let wit = wit0, oth = []; L.folks = (x, z, r) => [...wit, ...oth].filter(c => Math.hypot(c.x - x, c.z - z) < r);
        const h0 = G.Hist.at; p.fly = false; p.x = b[0] + 12.5; p.z = b[1] + .5; p.y = gy(b[0] + 12, b[1]); run(.5); let y = gy(b[0], b[1]) - 1; while (w.get(b[0], y + 1, b[1]) && y < gy(b[0], b[1]) + 40) y++; G.Boom.last = -1e9; G.Boom.setPow(3); G.Boom.put({ x: b[0], y, z: b[1], nx: 0, ny: 1, nz: 0, id: w.get(b[0], y, b[1]) }); out[k + 'Set'] = G.Boom.list.length; wit = wit1; if (other) oth = [{ x: b[0] + 5, z: b[1] + 5, name: 'Other' }]; if (far) p.x += 200; run(14); out[k] = called(); while (G.Hist.at > h0) G.Build.undoLast(); };
      const P = () => [{ x: b[0] + 72, z: b[1], name: 'Witness' }];
      one('nobody', [], [], 0, 0); one('setSeen', P(), [], 1, 0); one('aloneSeen', [], P(), 0, 0); one('notAlone', [], P(), 0, 1); one('farUnseen', [], P(), 1, 0);
      L.folks = f0; L.reset(w); return out })()`);
    assert.equal(r.nobody, 0, 'nobody around: no police ' + JSON.stringify(r)); assert(r.setSeen, 'seen setting the charge: police ' + JSON.stringify(r));
    assert(r.aloneSeen, 'seen alone near the blast: police ' + JSON.stringify(r)); assert.equal(r.notAlone, 0, 'somebody else near the blast: no police ' + JSON.stringify(r));
    assert.equal(r.farUnseen, 0, 'far from the blast and nobody saw the charge: no police ' + JSON.stringify(r));
    console.log('dynamite: police only when the charge was seen being set or the player was seen alone near the blast');
  }
  // 9. a car blown up (Anton: destroying a car is a crime when somebody sees it): a witness by the player setting the charge phones; nobody
  // around: nothing; the player's own car is theirs to blow up
  {
    const r = await ev(`(() => { const W = G.Walk, w = W.w, L = G.Law, p = W.p, f0 = L.folks, out = {}; if (W.ride) { L.let = 1; G.Drive.exit(true); L.let = 0; } W.keys = {};
      const [gx, gz] = L.gate(), x = gx - 60.5, z = gz + .5, y = G.Ground.road(x, z);
      const one = (k, wit0, mine) => { L.reset(w); G.Evt.reset(); let wit = wit0; L.folks = (a, b, r) => wit.filter(c => Math.hypot(c.x - a, c.z - b) < r);
        const TC = G.Town.cars, away = TC.filter(o => Math.hypot(o.x - x, o.z - z) < 80); for (const o of away) TC.splice(TC.indexOf(o), 1);   // passing traffic stays out of it
        const h0 = G.Hist.at, c = mine ? G.Drive.own('car', null, x, y, z, Math.PI / 2, 0) : G.Town.build('car', x, z, Math.PI / 2, { solo: 1, seed: 7 }); if (G.Town.cars.indexOf(c) < 0) G.Town.cars.push(c); c.y = y; c.mode = 'park'; c.v = 0; G.Town.place(c, 0);
        p.fly = false; p.x = x + 14; p.z = z; p.y = gy(x + 14, z); run(.5); const bx = Math.floor(x) + 3, by = gy(bx, Math.floor(z)) - 1;
        G.Boom.last = -1e9; G.Boom.setPow(6); G.Boom.put({ x: bx, y: by, z: Math.floor(z), nx: 0, ny: 1, nz: 0, id: w.get(bx, by, Math.floor(z)) }); wit = []; p.x += 200; run(30, () => called());   // the fuse, the blast, the call (the phone may take a while)
        out[k] = called(); out[k + 'Dmg'] = +(c.dmg || 0).toFixed(2); while (G.Hist.at > h0) G.Build.undoLast(); const i = TC.indexOf(c); if (i >= 0) TC.splice(i, 1); TC.push(...away.filter(o => TC.indexOf(o) < 0)); };
      const P = () => [{ x: x + 20, z, name: 'Witness' }];
      const car0 = L.wreck; out.log = []; L.wreck = function (c, D, a, b) { const r = car0.call(this, c, D, a, b); out.log.push([!!c.own, !!(D && D.seen), r, L.st, !!L.alarm]); return r; };   // (what the blasts told the police, for a failure)
      one('seen', P(), 0); one('nobody', [], 0); one('mine', P(), 1); L.wreck = car0;
      L.folks = f0; L.reset(w); return out })()`);
    assert(r.seenDmg >= .6 && r.nobodyDmg >= .6 && r.mineDmg >= .6, 'the cars are destroyed ' + JSON.stringify(r));
    assert(r.seen, 'a car blown up in front of a witness: police ' + JSON.stringify(r)); assert.equal(r.nobody, 0, 'nobody saw: no police ' + JSON.stringify(r));
    assert.equal(r.mine, 0, 'the player\'s own car: no police ' + JSON.stringify(r));
    console.log('a car blown up: police when somebody saw it, never for the player\'s own car ' + JSON.stringify(r));
  }
  // 10. caught by the SWAT team (Anton): their helicopter takes the player up the rope, flies them to the station and lands there; no car,
  // no jump. (The helicopter is put in its orbit over the player and one of its team next to them: the arrest itself is case 4)
  {
    await ev(`(() => { const W = G.Walk, L = G.Law, w = W.w, p = W.p; if (W.ride) { L.let = 1; G.Drive.exit(true); L.let = 0; } L.reset(w); W.keys = {};
      const [gx, gz] = L.gate(); p.fly = false; p.x = gx + 6; p.z = gz; p.y = G.Ground.road(p.x, p.z) + 1; run(1); L.wanted(); L.sta = L.station(p.x, p.z); L.next = 1e9;
      const H = L.copter('orbit'); L.H = H; H.x = p.x + 40; H.z = p.z; H.y = G.Ground.road(p.x, p.z) + 115; H.a = 0; L.swat(H, 0); const o = H.sw.pop(); o.x = p.x + 1; o.z = p.z; o.y = G.Ground.road(o.x, o.z); L.cops.push(o);
      window.M10 = { up: 0, inH: 0, cars: 0, land: null, sta: L.sta && [L.sta.x, L.sta.z], g0: [p.x, p.z] }; const l0 = window.L0 = L.landed; L.landed = function (h) { M10.land = [h.x, h.z, h.y - G.Ground.road(h.x, h.z), G.Walk.p.x, G.Walk.p.z]; return l0.call(this, h); };
      L.arrest(o); return 1 })()`);
    const t0 = Date.now();
    while (await ev(`(() => { const L = G.Law, p = G.Walk.p; for (let i = 0; i < 90; i++) { G.Walk.update(1 / 30); M10.up = Math.max(M10.up, p.y - G.Ground.road(p.x, p.z)); M10.inH = M10.inH || L.inH; if (L.car && !M10.land) M10.cars++; if (L.st === 4) break; } return L.st })()`) !== 4) {
      if (Date.now() - t0 > 900000) throw new Error('timed out: the helicopter ride ' + JSON.stringify(await ev('M10')) + ' st ' + await ev('G.Law.st') + ' H ' + await ev('G.Law.H && [G.Law.H.k, Math.round(G.Law.H.x), Math.round(G.Law.H.z), Math.round(G.Law.H.y)]'));
      await sleep(200);
    }
    const r = await ev('(() => { const L = G.Law, C = L.cell(); M10.cell = C && +C.r.toFixed(1); L.landed = L0; return M10 })()');
    assert(r.cell >= 5.5, 'the holding cell is the big one (Anton: four times the floor; the old one let the player walk 3.2 cells): ' + JSON.stringify(r));
    assert(r.inH && r.up > 40, 'up the rope and on board, high over the ground: ' + JSON.stringify(r)); assert.equal(r.cars, 0, 'no patrol car on the way: ' + JSON.stringify(r));
    assert(r.land && r.sta && Math.hypot(r.land[0] - r.sta[0], r.land[1] - r.sta[1]) < 55 && r.land[2] < .5, 'it lands on open ground by the station: ' + JSON.stringify(r));
    assert(Math.hypot(r.land[3] - r.land[0], r.land[4] - r.land[1]) < 8, 'with the player on board: ' + JSON.stringify(r));
    console.log('caught by the SWAT team: up the rope, flown ' + Math.round(Math.hypot(r.sta[0] - r.g0[0], r.sta[1] - r.g0[1])) + ' cells to the station, landed, the cell (walk ' + r.cell + ' cells around its middle)');
  }
  }
  if (on('d')) {
  // 11–16. An arrest is the work of the police together (Law.caught / escort / meet / board), and the player's body has one law at a time.
  // The scene of each case: a patrol car is made on the street, its two officers get out, one of them stands face to face with the player
  // (as at the end of a chase) and arrests them. Measured from there to the ride: when the handcuffs go on and from where, the walk of the
  // player on their own feet, the black moments, where the lot is left, the car on its way to them, the door they get in by, the officers
  // at their doors, the car standing until its crew is in, and the player inside the body of the car on the way
  await ev(`(() => { const W = G.Walk, L = G.Law, D = G.Drive, w = W.w, p = W.p;
    window.place = (at, hi) => { run(3); if (W.ride) { L.let = 1; D.exit(true); L.let = 0; } for (const q of L.cars.slice()) L.drop(q); L.reset(w); W.keys = {}; p.fly = false;
      p.x = at[0]; p.z = at[1]; p.y = G.Ground.at(p.x, p.z, hi || 67) ?? G.Ground.road(p.x, p.z) + 1; p.vy = 0; p.yaw = 0; return 1; };
    window.arrestAt = (carAt, T) => { const Tn = w.T, m = w.lot.meta, out = {}; run(1); L.wanted(); L.sta = L.station(p.x, p.z); L.next = 1e9;
      const c = L.make('car_police', carAt[0], carAt[1], -Math.PI / 2); if (!c) return null; G.Spawn.way(c, 'must');
      // (the scene of a case is the one it names: when the living street has taken the place of the car, the case waits and sets it up again)
      if (Math.hypot(c.x - carAt[0], c.z - carAt[1]) > 3) { const i = G.Town.cars.indexOf(c); if (i >= 0) G.Town.cars.splice(i, 1); return { taken: [Math.round(c.x), Math.round(c.z)] }; }
      L.cars.push(c); const u = c.units[0];
      L.out(c); run(6, () => L.cops.length === 2 && !L.cops.some(o => o.brd)); const o = L.cops[0]; if (!o || L.cops.length !== 2) return { out: L.cops.length };
      o.x = p.x + Math.sin(p.yaw) * 2.2; o.z = p.z + Math.cos(p.yaw) * 2.2; o.y = p.y; out.stood = [G.Town.stood(c)]; L.arrest(o);
      const was = new Set(), x0 = p.x, z0 = p.z, cx0 = c.x, cz0 = c.z; let t = 0, far = 0, cuffT = null;
      Object.assign(out, { d0: Math.round(Math.hypot(c.x - p.x, c.z - p.z)), fade: 0, walked: 0, step: 0, gate: null, off: 0, drove: 0, by: 0, door: [0, 0], moved: 0 });
      const frame = () => { const px = p.x, pz = p.z, kx = c.x, kz = c.z; W.update(1 / 30); t++; if (L.fade) out.fade = 1; const d = Math.hypot(p.x - px, p.z - pz); out.drove += Math.hypot(c.x - kx, c.z - kz);
        for (const q of L.cops) if (q.brd && !was.has(q)) { was.add(q); const e = D.doorP(u, q.brd.via); far = Math.max(far, Math.hypot(q.brd.at[0] - e[0], q.brd.at[2] - e[1])); out.by++; (out.via = out.via || []).push([q.brd.seat, q.brd.via, D.walkIn(u, q.brd.via, q.brd.at[0], q.brd.at[2])]); }
        if (t % 10 === 0 && Math.abs(c.v) > 1 && G.Town.cars.indexOf(c) >= 0) { const B = G.Roads.snap(Tn, c.x, c.z, 60); out.off = Math.max(out.off, B ? B.d : 99); }
        if (t % 60 === 0) (out.tr = out.tr || []).push([Math.round(c.x), Math.round(c.z), Math.round(c.v), c.lg ? c.lg.k : '-']);
        if (L.fade && !out.fdbg) { const E = L.esc || {}, r = v => +v.toFixed(1); out.fdbg = { t: r(t / 30), p: [r(p.x), r(p.z)], o: [r(o.x), r(o.z)], blk: E.blk && r(E.blk), lag: E.lag && r(E.lag), sp: E.sx != null && [r(E.sx), r(E.sz)], ld: [G.Town.loaded(c.x, c.z), G.Town.loaded(p.x, p.z), G.Nav.loaded(Math.floor(c.x), Math.floor(c.z))], near: G.Town.cars.filter(k => Math.hypot(k.x - o.x, k.z - o.z) < 60).map(k => [k.id || k.kind, r(k.x), r(k.z), r(k.v || 0), k.mode || 0, r(k.yaw)]), bs: E.bs, fp: E.fp && [E.fp.i, E.fp.p.length, !!E.fp.p.shut], tr: E.tr.length }; }
        return [px, pz, d]; };
      // to the door
      for (; t < T * 30 && L.st === 2;) { const [px, pz, d] = frame(); if (L.st !== 2) break; out.walked += d; out.step = Math.max(out.step, d);
        if (d > .9 && !out.jump) { const r = v => +v.toFixed(1); out.jump = { t: r(t / 30), from: [r(px), r(pz)], to: [r(p.x), r(p.z)], o: [r(o.x), r(o.z)], pull: W.pull && W.pull.map(r), gr: !!p.ground, near: G.Town.cars.filter(k => Math.hypot(k.x - p.x, k.z - p.z) < 30).map(k => [k.id || k.kind, r(k.x), r(k.z), r(k.v || 0), k.mode || 0, r(k.lo || 0)]) }; }
        if (cuffT == null && L.cuff) { cuffT = t / 30; const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw); out.cuff = { t: +cuffT.toFixed(1), behind: (o.x - p.x) * fx + (o.z - p.z) * fz < 0, reach: +Math.hypot(o.x - p.x, o.z - p.z).toFixed(1), stood: +Math.hypot(p.x - x0, p.z - z0).toFixed(1), who: G.Nav.bodies.slice(0, G.Nav.bn).map(e => e.o).filter(q => q && q !== o && q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 6).map(q => [+(q.x - p.x).toFixed(1), +(q.z - p.z).toFixed(1), q.cop ? 'cop' : q.it ? q.it.id : q.fam ? 'kin' : '?']) }; }
        if (px > -2 && px < Tn.lx + 2) { if (pz > 0 !== p.z > 0) out.gate = Math.max(out.gate || 0, Math.abs(p.x - m.spawn.x)); if (m.back != null && pz > Tn.lz !== p.z > Tn.lz) out.gate = Math.max(out.gate || 0, Math.abs(p.x - m.back - 2)); } }
      out.st = L.st; out.t = +(t / 30).toFixed(1); if (L.st !== 3) { const E = L.esc || {}, r = v => +v.toFixed(1); out.dbg = { p: [r(p.x), r(p.y), r(p.z)], o: [r(o.x), r(o.y), r(o.z)], c: [r(c.x), r(c.z), r(c.v)], k: E.k, rdy: E.rdy, bs: E.bs, sp: E.sx != null && [r(E.sx), r(E.sz)], blk: E.blk && r(E.blk), lag: E.lag && r(E.lag), fp: E.fp && [E.fp.i, E.fp.p.length, !!E.fp.p.part], crew: u.crew.filter(q => q.cop).length, lg: c.lg && [c.lg.k, !!c.lg.done, !!c.lg.l], ld: [G.Town.loaded(c.x, c.z), G.Town.loaded(p.x, p.z), G.Nav.loaded(Math.floor(c.x), Math.floor(c.z))] }; return out; }
      { const e = D.doorP(u, L.bs), h = D.beside(u, L.bs, .5); out.reach = +Math.hypot(p.x - e[0], p.z - e[1]).toFixed(1); out.seat = L.bs; out.open = [0, 1, -1].every(k => G.Nav.pass(p.x + Math.sin(u.yaw) * k, p.z + Math.cos(u.yaw) * k, Math.floor(u.y + .01), h[0] + Math.sin(u.yaw) * k, h[1] + Math.cos(u.yaw) * k, { up: 1, dn: 2, hh: 8 }) >= 0); out.fence = [-2, -1, 0, 1, 2].map(z => { let n = 0; for (let y = Math.floor(u.y); y < Math.floor(u.y) + 8; y++) if (w.solid(Math.floor(p.x), y, z)) n++; return n; }); out.cz = +c.z.toFixed(1); out.need = +Math.hypot(e[0] - x0, e[1] - z0).toFixed(0); }
      out.at = { k: c.lg && c.lg.k, v: +c.v.toFixed(1), near: +Math.hypot(c.x - p.x, c.z - p.z).toFixed(0) }; const sx = c.x, sz = c.z, t3 = t;
      // the officers to their doors, the car stands
      for (; t < t3 + 45 * 30 && u.crew.filter(q => q.cop).length < 2;) { frame(); const dr = u.inst.dr || []; out.door[0] = Math.max(out.door[0], dr[0] || 0); out.door[1] = Math.max(out.door[1], dr[1] || 0); out.moved = Math.max(out.moved, Math.hypot(c.x - sx, c.z - sz)); }
      out.wait = +((t - t3) / 30).toFixed(1); out.far = +far.toFixed(2); { const hx = c.x, hz = c.z; run(15, () => W.ride === u && Math.hypot(c.x - hx, c.z - hz) > 8); out.left = +Math.hypot(c.x - hx, c.z - hz).toFixed(1); }
      // the ride: inside the car
      let ins = 0, n = 0, lo = 9, hi = -9; for (let i = 0; i < 120; i++) { W.update(1 / 30); if (W.ride !== u) continue; const [a, b] = D.local(u, p.x, p.z); n++; if (Math.abs(a) < u.len / 2 && Math.abs(b) < u.wid / 2) ins++; lo = Math.min(lo, p.y - u.y); hi = Math.max(hi, p.y - u.y); }
      out.ride = { n, ins, seat: W.seat, y: [+lo.toFixed(1), +hi.toFixed(1)], top: +(u.veh.h || 0) };
      out.stood.push(L.stands(c) || !u.occ[0]); out.after = { y: [+c.y.toFixed(1), +p.y.toFixed(1), +u.y.toFixed(1)], in: G.Town.cars.indexOf(c) >= 0, dep: !!L.dep, crew: u.crew.filter(q => q.cop).length, seats: u.crew.filter(q => q.cop).map(q => q.seat).sort().join(), k: c.lg && c.lg.k, v: +c.v.toFixed(1), st: L.st };
      return out; };
    // water over the street round the car of the ride: \`deep\` cells of it from a0 to a1 cells ahead of the car, the whole width of the street
    // and more, but for a box round the car (hole: half length, half width). Standing water, as the world makes it: the water engine is
    // mute while it is put and taken away (Flood.mute, as for an undo). Put through it, a block of water with open sides is drops that
    // run (Flood.hang), into the box round the car first: a flood that rises round a standing car is case 16, not this scene
    window.wet = []; window.flood = (a0, a1, deep, hole) => { const c = L.car, u = c.units[0], g = Math.floor(c.y + .01); let id = 0; for (let i = 1; i < 256 && !id; i++) if (w.transp[i] === 2) id = i;
      G.Flood.mute++; try { for (let a = a0; a <= a1; a += .5) for (let b = -46; b <= 46; b += .5) { if (hole && Math.abs(a) < hole[0] && Math.abs(b) < hole[1]) continue; const [x, z] = D.world(u, a, b), X = Math.floor(x), Z = Math.floor(z); for (let y = g; y < g + deep; y++) if (!w.get(X, y, Z)) { w.set(X, y, Z, id); wet.push([X, y, Z]); } } } finally { G.Flood.mute--; } return wet.length; };
    window.dry = () => { G.Flood.mute++; try { for (const [x, y, z] of wet) if (w.transp[w.get(x, y, z)] === 2) w.set(x, y, z, 0); } finally { G.Flood.mute--; } wet.length = 0; return 1; };
    // how deep the water stands at (x, z) over the ground the car is on, and how many of the cells put are still water
    window.depth = (x, z, y) => { let n = 0; for (let k = -2; k < 9; k++) if (w.transp[w.get(Math.floor(x), Math.floor(y) + k, Math.floor(z))] === 2) n++; return n; };
    // (flips: in and out of the car during the ride itself; the black moment that ends it takes them out once more)
    window.watch = (s, end) => { const c = L.car, u = c.units[0], out = { flips: 0, sunk: 0, st: [L.st], v0: +c.v.toFixed(1) }; let last = W.ride === u, t = 0;
      for (; t < s * 30; t++) { W.update(1 / 30); const r = W.ride === u; if (r !== last) { if (L.st === 3 && !L.fade) out.flips++; last = r; } if (G.Town.cars.indexOf(c) >= 0 && D.sunk(u)) out.sunk++; { const A = L.stl; out.stl = Math.max(out.stl || 0, A ? +A[2].toFixed(1) : 0); if (L.fade) out.fadeN = (out.fadeN || 0) + 1; if (L.dep) out.depN = (out.depN || 0) + 1; if (c.lg && c.lg.done) out.doneN = (out.doneN || 0) + 1; if (!A) out.noA = (out.noA || 0) + 1; } if (out.st[out.st.length - 1] !== L.st) out.st.push(L.st); if (t % 15 === 0) (out.tr = out.tr || []).push([+(t / 30).toFixed(1), Math.round(c.x), Math.round(c.z), +c.v.toFixed(1), c.lg ? Math.round(c.lg.s) : -1, (c.tm ? 'M' + c.tm.i + (c.tm.moves[c.tm.i] ? (c.tm.moves[c.tm.i].dir > 0 ? '+' : '-') : '') : c.tj ? 'J' : c.bk > 0 ? 'B' : '-') + (D.brink(c, c.x, c.z, c.yaw, 1) ? 'DEEP' : '') + (G.Pilot.edge(c, 1) ? 'f' : '') + (G.Pilot.edge(c, -1) ? 'b' : ''), +c.yaw.toFixed(2), +c.y.toFixed(1), c.phy ? 1 : 0, depth(c.x, c.z, c.y), D.brink(c, c.x, c.z, c.yaw, 1, 1)]); if (L.st === end) break; }
      out.t = +(t / 30).toFixed(1); out.v = +c.v.toFixed(1); out.ride = W.ride === u; out.E = [...G.Guard.errs.values()].map(e => e.sys + ': ' + e.msg + ' ×' + e.n).slice(0, 4); out.lg = c.lg ? [c.lg.k, +(c.lg.l ? c.lg.l.L : -1).toFixed(0), c.stN || 0] : null; return out; };
    return 1; })()`);
  const gate = await ev('G.Law.gate()'), lot = await ev('[G.Walk.w.T.lx, G.Walk.w.T.lz]');
  const arrest = async (at, car, T, hi) => { for (let k = 0; ; k++) { await ev(`place(${JSON.stringify(at)}, ${hi || 0})`); await until('G.Town.loaded(G.Walk.p.x, G.Walk.p.z) && G.Town.ready()', 'the land at home'); await sleep(1500);
    { const q = `(() => { const p = G.Walk.p, bad = []; for (let x = Math.max(p.x - 112, Math.min(p.x, ${car[0]}) - 48); x <= Math.min(p.x + 112, Math.max(p.x, ${car[0]}) + 48); x += 16) for (let z = -64; z <= ${lot[1]} + 32; z += 16) if (!G.Town.loaded(x, z)) bad.push([x >> 4, z >> 4]); return bad; })()`, b0 = await ev(q); if (b0.length) console.log('  (land not made yet: ' + J(b0.slice(0, 12)) + ')'); await until(q + '.length === 0', 'the land of the scene'); }
    const r = await ev(`arrestAt(${JSON.stringify(car)}, ${T})`); if (!r || !r.taken || k >= 5) return r;
    console.log('  (the place of the car is taken, it would stand at ' + J(r.taken) + ': once more in a while)'); await ev('run(5)'); } };
  const J = JSON.stringify, want = n => !process.env.ONLY || process.env.ONLY.split(',').includes(n);   // ONLY=13,13b: these cases of the part alone
  // what every arrest on foot must show
  const walked = (r, what) => {
    assert(r && r.st === 3, what + ': the arrest ends in the car: ' + J(r) + ' ' + J(errs.slice(0, 2)));
    assert(r.cuff && r.cuff.t >= 1 && r.cuff.t < 5 && r.cuff.behind && r.cuff.reach < 3.6 && r.cuff.stood < 1, what + ': the handcuffs go on after a moment, from behind, within reach, the player standing where they were caught: ' + J(r));
    assert(!r.fade, what + ': no black moment on the way: ' + J(r));
    assert(r.reach < 4.5, what + ': the player is at the door of the seat when they get in (walked there, not drawn in from afar): ' + J(r));
    assert(r.walked > r.need - r.reach - 2 && r.step < 1, what + ': and they went the way on their own feet, step by step: ' + J(r));
    assert(r.seat >= 2 && r.ride.n > 60 && r.ride.ins === r.ride.n && r.ride.seat >= 2, what + ': on the way the player is on a back seat inside the body of the car: ' + J(r) + ' ' + J(errs.slice(0, 2)));
    assert(r.by >= 1 && r.far < 2.5, what + ': each officer gets in from beside the door of their seat (Drive.board): ' + J(r));
    assert(r.open, what + ': the place by the door has a free walk to it (no fence or wall between them): ' + J(r));
    assert(r.stood && r.stood[0] === true && r.stood[1] === false, what + ': for the traffic the car stands for good while its crew is out (Town.stood: they go round it), and no longer on its way: ' + J(r));
    assert((r.via || []).every(v => v[2]), what + ': so has the place each officer gets in from (Drive.via: the door across the row where their own is shut in): ' + J(r));
    assert(r.moved < .5 && r.wait < 31, what + ': the car stands until its crew is in, and not for ever: ' + J(r));
    assert(r.after.crew === 2 && r.after.seats === '0,1' && r.after.st === 3 && (r.after.k === 'go' || r.after.k === 'home') && r.left > 6, what + ': then it leaves with both officers in the front seats: ' + J(r));
  };
  // 13b (first: on a street nobody has held up yet). The car stands off its lane, along the fence of the lot (a car that found its place
  // taken stands there). A door is a way in only where a walk leads to it: nobody gets in across the fence. On foot the lot is left by
  // its gate and the door is one on the street side; both officers get in by the free front door, one of them across the seat. On a
  // street full of traffic a car may pull up alongside and shut the walk in: then the black moment of an escort that gets nowhere ends
  // it (LAW.stuck), and that puts them at a door with a free walk to it too
  if (want('13b')) {
    const r = await arrest([gate[0] + 14, 12], [gate[0] + 34, -6], 90), far = r && r.fade;
    assert(r && r.st === 3 && r.cuff && r.cuff.behind && r.cz > -9, 'a car by the fence of the lot: the arrest ends in the car: ' + J(r));
    assert(r.open === true && (r.via || []).every(v => v[2]), 'a car by the fence of the lot: the player and the officers get in by doors with a free walk to them, never across the fence: ' + J(r));
    assert(r.seat >= 2 && r.ride.n > 60 && r.ride.ins === r.ride.n && r.after.crew === 2 && r.left > 6, 'a car by the fence of the lot: the ride, inside the car, with its crew: ' + J(r));
    if (!far) { walked(r, 'car by the fence');
      assert(r.gate != null && r.gate < 4.5, 'a car by the fence of the lot: on foot the lot is left by its gate: ' + J(r));
      assert(r.by === 2 && r.via.some(v => v[0] !== v[1]) && r.wait < 25, 'both officers get in on the free side of the car, one of them across the seat, and nobody comes on board unseen: ' + J(r)); }
    console.log(`arrest with the car along the fence (z ${r.cz}): ` + (far ? `the street was shut by traffic, a black moment after ${r.fdbg ? r.fdbg.t : '?'} s, then in by seat ${r.seat} with a free walk to its door` : `out by the gate, ${r.walked.toFixed(0)} cells on foot, in by seat ${r.seat} with a free walk to its door, the driver across the seat`));
  }
  // 11. on the own lawn behind the fence, the car on the street 40 cells away: out by the gate of the lot
  if (want('11')) {
    const r = await arrest([gate[0] + 14, 12], [gate[0] + 34, gate[1]], 60); walked(r, 'lawn');
    assert(r.gate != null && r.gate < 4.5, 'the lot is left by its gate, never over the fence: ' + J(r));
    assert(r.door[0] > .95 || r.door[1] > .95, 'a door of the front seats opens for the officer who gets in: ' + J(r));
    console.log(`arrest on the lawn: cuffs after ${r.cuff.t} s from behind, ${r.walked.toFixed(0)} cells on foot through the gate (${r.gate.toFixed(1)} from its middle), in at ${r.reach} from the door after ${r.t} s`);
  }
  // 12. the car is far along the street: it comes along the road to them and waits, they walk the last steps
  if (want('12')) {
    const r = await arrest([gate[0] + 6, -6], [gate[0] + 400, gate[1]], 90); walked(r, 'far car');
    assert(r.d0 > 300 && r.drove > 250 && r.off < 16, 'the car of the arrest drove to them, along the road: ' + J(r));
    console.log(`arrest with the car ${r.d0} cells away: it drove ${r.drove.toFixed(0)} cells (off the road line ${r.off.toFixed(1)} at most), in after ${r.t} s`);
  }
  // 13. in the back yard: round the house and out by a gate
  if (want('13')) {
    const r = await arrest([lot[0] / 2 + 8, lot[1] - 14], [gate[0] + 34, gate[1]], 120); walked(r, 'back yard');
    assert(r.gate != null && r.gate < 4.5 && r.walked > 100, 'out of the yard by a gate of the lot: ' + J(r));
    console.log(`arrest in the back yard: ${r.walked.toFixed(0)} cells on foot, out by a gate, in after ${r.t} s`);
  }
  // 14. where no walk leads to the car (set down on the roof terrace): nothing lasts for ever, a black moment and they are at the door
  if (want('14')) {
    const r = await arrest([8, 95], [gate[0] + 34, gate[1]], 60, 90);
    assert(r && r.st === 3 && r.fade && r.t < 40 && r.ride.ins === r.ride.n && r.ride.n > 60, 'no way on foot: a black moment, then the ride, inside the car: ' + J(r));
    console.log(`arrest with no way on foot: the black moment after ${r.t} s`);
  }
  // 14b. the walk round a vehicle that stands (Law.round): from any side to a door on any side, a walker who steps towards the point it
  // gives gets to the door, never through the ring Nav.crowd keeps walkers out of, and not by much more than the way round is long
  if (want('14b')) {
    const r = await ev(`(() => { const L = G.Law, D = G.Drive, bad = []; let n = 0, worst = 0;
      for (const yaw of [0, .7, -1.57, 2.4]) { const u = { x: 300, z: -200, yaw, len: 22, wid: 11.5 }, [B, A] = L.box(u);
        for (const [ga, gb] of [[1.2, 7.15], [1.2, -7.15], [-2.6, 7.15], [-2.6, -7.15]]) for (const [sa, sb] of [[-5, 8.9], [-5, -8.9], [20, 3], [-20, -2], [14.5, 8.8], [14.5, -8.8], [-14.5, 8.8], [0, 30], [3, -9]]) {
          let [x, z] = D.world(u, sa, sb); const [gx, gz] = D.world(u, ga, gb), d0 = Math.hypot(gx - x, gz - z); let len = 0, deep = 0, ok = 0; n++;
          for (let i = 0; i < 600; i++) { const [wx, wz] = L.round(u, x, z, gx, gz), dx = wx - x, dz = wz - z, d = Math.hypot(dx, dz); if (Math.hypot(gx - x, gz - z) < .4) { ok = 1; break; } const s = Math.min(.3, d); if (d > 1e-6) { x += dx / d * s; z += dz / d * s; len += s; }
            const [a, b] = D.local(u, x, z); if (Math.hypot(a - ga, b - gb) > 2.2) for (let j = 0; j < 2; j++) if (Math.hypot(a - ((j + .5) / 2 * u.len - u.len / 2), b) < B - 1.2) { deep++; break; } }   // (the ring: two discs along a body of this length, Town.update)
          worst = Math.max(worst, len - d0); if (!ok || deep || len > d0 + 2 * (A + B) + 12) bad.push([yaw, ga, gb, sa, sb, ok, deep, +len.toFixed(0), +d0.toFixed(0)]); } }
      return { n, bad: bad.slice(0, 6), nb: bad.length, worst: +worst.toFixed(0) }; })()`);
    assert(r.n === 144 && r.nb === 0, 'round a standing car to any of its doors: ' + J(r));
    console.log(`round a standing car: ${r.n} walks to its doors, none through its ring, the longest ${r.worst} cells more than straight`);
  }
  // 15. deep water all round the ride, the car itself in a puddle: no driver rolls on to where the water is up to the seats (Pilot.edge:
  // a car with its wheels in the water already still keeps out of the deep), the player stays inside, and a ride that does not get on
  // is cut after LAW.stall: the cell
  if (want('15')) {
    const r = await arrest([gate[0] + 6, -6], [gate[0] + 34, gate[1]], 60); assert(r && r.st === 3 && r.left > 6, 'a ride to flood: ' + J(r));
    // 15a. a car before the start of its way (it backed off what stood in its way with a way round that starts where it was, Law.detour
    // and c.bk; a way that starts a little ahead of it): the way goes straight on past its ends and the driver's place is out there,
    // while the ride keeps its own place within the way. The car is on its wheels all the same. (It was taken for one whose way was
    // moved under it and slid along the way for a second with no physics: in this very scene, one run in four, into the deep water
    // with the player inside.) Here: a straight way that starts seven cells ahead of the car, for a second and a half
    const k = await ev(`(() => { const L = G.Law, W = G.Walk, c = L.car, N = G.Navi, g = c.lg, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), x0 = c.x, z0 = c.z; c.tm = null; c.tj = null;
      c.gen = (c.gen || 0) + 1; c.lg = Object.assign({}, g, { l: N.line([[x0 + fx * 7, z0 + fz * 7], [x0 + fx * 60, z0 + fz * 60]]), s: 0, done: 0, tq: 0 });
      const out = { phy: 1, pk: 0, ps: 0, s: [] }; for (let i = 0; i < 45; i++) { W.update(1 / 30); if (!c.phy) out.phy = 0; out.pk = Math.max(out.pk, c.pk || 0); if (c.ps != null) out.ps = Math.min(out.ps, c.ps); if (i % 11 === 0) out.s.push(+c.lg.s.toFixed(1), c.ps == null ? null : +c.ps.toFixed(1)); }
      out.ps = +out.ps.toFixed(1); out.tm = !!(c.tm || c.tj); out.st = L.st; c.gen++; c.lg = g; c.plw = null; c.tm = null; c.tj = null; return out; })()`);
    assert(k && k.ps < -3.2 && !k.tm, 'the car of the ride is more than three cells before the start of its way: ' + J(k));
    assert(k.phy === 1 && !(k.pk > 0) && k.st === 3, 'a car before the start of its way stays on its wheels (not one whose way was moved under it): ' + J(k));
    console.log(`before the start of its way (${k.ps} cells along it): on its wheels all the time`);
    const f = await ev(`(() => { const L = G.Law, c = L.car, D = G.Drive, v = Math.abs(c.v), ds = Math.ceil(v * .5 + v * v / 50 + 16), n = flood(-ds, ds, 1) + flood(-110, 110, 7, [ds, 10]); const b = [D.brink(c, c.x, c.z, c.yaw), D.brink(c, c.x, c.z, c.yaw, 1)]; return Object.assign(watch(60, 4), { n, b }); })()`);
    assert(f.b[0] && !f.b[1], 'the car stands in the puddle, not in the deep: ' + J(f));
    assert(f.sunk === 0 && f.flips === 0, 'the driver does not roll on into the water up to the seats, and the player stays inside: ' + J(f));
    assert(f.st.join() === '3,4' && f.t < 55, 'a ride that does not get on is cut (LAW.stall: 40 s with no place left behind, and a moment): the black moment and the cell: ' + J(f));
    await ev('dry()'); console.log(`deep water ahead of the ride: the car stopped in the puddle, the ride was cut after ${f.t} s`);
  }
  // 16. the car of the ride goes under water: Drive puts the player out (once), Law does not put them back in, the ride is cut at once
  if (want('16')) {
    const r = await arrest([gate[0] + 6, -6], [gate[0] + 34, gate[1]], 60); assert(r && r.st === 3 && r.left > 6, 'a ride to sink: ' + J(r));
    const f = await ev(`(() => { const n = flood(-30, 30, 7); return Object.assign(watch(12, 4), { n }); })()`);
    assert(f.flips <= 1 && !f.ride && f.st.join() === '3,4' && f.t < 6, 'out of the sunk car once, never put back above it, and the cell: ' + J(f));
    await ev('dry()'); console.log(`the car of the ride under water: the player out once, the ride cut after ${f.t} s`);
  }
  }
  if (on('e')) {
  const J = JSON.stringify, gate = await ev('G.Law.gate()');
  await ev(`(() => { const W = G.Walk, L = G.Law, D = G.Drive, w = W.w, p = W.p;
    window.fresh = (x, z) => { run(2); if (W.ride) { L.let = 1; D.exit(true); L.let = 0; } for (const q of L.cars.slice()) L.drop(q); for (const q of (window.MADE || [])) { const i = G.Town.cars.indexOf(q); if (i >= 0) G.Town.cars.splice(i, 1); } window.MADE = []; L.reset(w); W.keys = {}; p.fly = false;
      p.x = x; p.z = z; p.y = G.Ground.at(x, z, 67) ?? G.Ground.road(x, z) + 1; p.vy = 0; p.yaw = 0; run(1); return 1; };
    // a car somebody else drives, standing on the street beside the player (its two people in the front seats)
    window.other = (x, z, mode) => { const c = L.make('car_police', x, z, -Math.PI / 2); if (!c || !G.Spawn.way(c, 'must')) return null; c.mode = mode; MADE.push(c); return c; };
    return 1; })()`);
  // 17. the deed of a vehicle belongs to its driver
  {
    await ev(`fresh(${gate[0] + 6}, ${gate[1] + 12})`);
    const r = await ev(`(() => { const W = G.Walk, L = G.Law, D = G.Drive, w = W.w, T = w.T, p = W.p, out = {};
      const ok = (x, y, z) => { const id = w.get(x, y, z); return id && !L.nat.includes(w.pm[id]) && w.transp[id] !== 2 && L.born(x, y, z, id); };
      let b = null; for (let x = -30; x > -170 && !b; x--) for (let z = 31; z < 60 && !b; z++) { const g = Math.floor(T.at(x, z)); let wall = true; for (let y = g + 1; y < g + 4 && wall; y++) if (!ok(x, y, z)) wall = false; if (wall) b = [x, z]; }
      if (!b) return { b }; const g = Math.floor(T.at(b[0], b[1])), cells = []; for (let y = g + 1; y < g + 4; y++) cells.push(b[0], y, b[1], w.get(b[0], y, b[1]));
      const c = other(p.x, p.z - 12, 'taxi'); if (!c) return { car: 0 }; const u = c.units[0], h0 = L.harm; let n = 0; L.harm = function () { n++; return h0.apply(this, arguments); };
      const smash = () => { const H0 = G.Hist.at, n0 = n; L.reset(w); G.Crash.cur = null; G.Crash.smash(c, cells.slice(), b[0], b[1], 0, 1, 12, false, 100, false); run(8); const r = [n - n0, called()]; while (G.Hist.at > H0) G.Build.undoLast(); return r; };
      D.enter({ u, n: 2, now: 1 }); out.taxi = [D.mine(c), W.seat, ...smash()];                       // on the back seat of a taxi
      c.mode = 'lane'; out.pax = [D.mine(c), ...smash()];                                              // … of a car of the traffic
      c.mode = 'you'; out.back = [D.mine(c), ...smash()];                                              // … of a car that is driven from another seat
      L.let = 1; D.exit(true); L.let = 0; c.mode = 'park'; D.enter({ u, n: 0, now: 1 }); out.wheel = [D.mine(c), W.seat, c.mode, ...smash()];   // at the wheel
      L.harm = h0; L.let = 1; D.exit(true); L.let = 0; return out; })()`);
    assert(r.taxi && r.taxi[0] === false && r.taxi[1] === 2 && r.taxi[2] === 0 && r.taxi[3] === 0, 'a passenger of a taxi answers for nothing the taxi breaks: ' + J(r));
    assert(r.pax[0] === false && r.pax[1] === 0 && r.pax[2] === 0 && r.back[0] === false && r.back[1] === 0, 'nor a passenger of any car: ' + J(r));
    assert(r.wheel[0] === true && r.wheel[1] === 0 && r.wheel[2] === 'you' && r.wheel[3] === 1 && r.wheel[4], 'the one at the wheel does: the police are called: ' + J(r));
    console.log('a house wall broken by a car: nobody is called for a passenger (taxi, traffic, back seat), the police for the one at the wheel');
  }
  // 18. caught in a vehicle: out by the door on their own feet, the handcuffs after that
  {
    await ev(`fresh(${gate[0] + 6}, ${gate[1] + 12})`);
    const r = await ev(`(() => { const W = G.Walk, L = G.Law, D = G.Drive, w = W.w, p = W.p, out = {};
      const t = other(p.x, p.z - 12, 'taxi'); if (!t) return { car: 0 }; const u = t.units[0]; D.enter({ u, n: 2, now: 1 }); run(1); out.in = W.ride === u && W.seat === 2;
      L.wanted(); L.sta = L.station(p.x, p.z); L.next = 1e9;
      const c = L.make('car_police', t.x + 40, t.z, -Math.PI / 2); if (!c || !G.Spawn.way(c, 'must')) return { cop: 0 }; L.cars.push(c); L.out(c); run(6, () => L.cops.length === 2 && !L.cops.some(o => o.brd)); const o = L.cops[0]; if (!o) return { cops: 0 };
      const [bx, bz] = D.beside(u, 2, 3.5); o.x = bx; o.z = bz; o.y = t.y; const s0 = [p.x, p.y, p.z];
      L.arrest(o); out.st = L.st; out.tr = D.tr && D.tr.k; out.ride0 = W.ride === u; out.jump0 = +Math.hypot(p.x - s0[0], p.z - s0[2]).toFixed(2); out.v = t.v;
      let step = 0, tOut = null, cuffIn = 0, moved = 0, k = 0; const tx = t.x, tz = t.z;
      for (; k < 30 * 14 && !L.cuff; k++) { const px = p.x, pz = p.z; W.update(1 / 30); step = Math.max(step, Math.hypot(p.x - px, p.z - pz)); moved = Math.max(moved, Math.hypot(t.x - tx, t.z - tz)); if (W.ride || D.tr) { if (L.cuff) cuffIn = 1; } else if (tOut == null) { tOut = k / 30; const e = D.doorP(u, 2); out.door = +Math.hypot(p.x - e[0], p.z - e[1]).toFixed(1); out.dy = +(p.y - t.y).toFixed(1); } }
      Object.assign(out, { step: +step.toFixed(2), tOut, cuffIn, cuffT: +(k / 30).toFixed(1), cuff: L.cuff, moved: +moved.toFixed(2), behind: (o.x - p.x) * Math.sin(p.yaw) + (o.z - p.z) * Math.cos(p.yaw) < 0 });
      return out; })()`);
    assert(r.in && r.st === 2 && r.tr === 'out' && r.ride0 && r.jump0 < .01, 'the arrest opens the door of their seat: nobody is taken out of a car at once: ' + J(r));
    assert(r.tOut != null && r.tOut > .4 && r.tOut < 3 && r.step < 1 && r.door < 3 && Math.abs(r.dy) < 2, 'they step down beside their door on their own feet: ' + J(r));
    assert(!r.cuffIn && r.cuff && r.cuffT > r.tOut + .5 && r.cuffT < 12 && r.behind, 'the handcuffs come after that, from behind: ' + J(r));
    assert(r.moved < .5, 'the car they get out of stands meanwhile: ' + J(r));
    console.log(`caught on the back seat of a taxi: out by the door in ${r.tOut.toFixed(1)} s (${r.door} cells from it), the handcuffs at ${r.cuffT} s`);
  }
  // 19. the station: its cars stand at the kerb of a street, leave it one after another, and nothing is lifted onto its roof
  {
    await ev(`fresh(${gate[0] + 6}, ${gate[1] + 12})`);
    const S = await ev(`(() => { const L = G.Law, p = G.Walk.p, S = window.S = L.station(p.x, p.z); return S && { x: S.x, z: S.z, yaw: S.yaw, kerb: S.kerb, lane: S.lane, sh: [S.sh.x, S.sh.y, S.sh.z], d: [S.dx, S.dz] }; })()`);
    assert(S && S.kerb === 1 && S.lane > 0, 'a police station on a street: ' + J(S));
    await ev(`(() => { const p = G.Walk.p; p.fly = true; p.x = ${S.x} + ${S.d[0]} * 30; p.z = ${S.z} + ${S.d[1]} * 30; p.y = ${S.sh[1]} + 60; run(.3); return 1; })()`);
    const q = `(() => { run(.3); for (let a = -96; a <= 96; a += 16) for (let b = -96; b <= 96; b += 16) if (!G.Town.loaded(${S.x} + a, ${S.z} + b)) return false; return G.Town.ready(); })()`;
    await until(q, 'the land at the station'); await sleep(1500); await until(q, 'the land at the station');
    const g = await ev(`(() => { const L = G.Law, D = G.Drive, w = G.Walk.w, S = window.S, c = L.make('car_police', S.x, S.z, S.yaw); if (!c) return null; c.y = G.Spawn.level(c, S.x, S.z);
      const out = { kerb: D.buried(c, S.x, S.z, S.yaw, 1), road: +(G.Ground.road(S.x, S.z) - S.sh.y).toFixed(1), wall: Math.abs((S.x - S.sh.x) * S.dx + (S.z - S.sh.z) * S.dz) };
      // a driver of the game inside the building: out to a free pose of its level, never straight up to the roof
      c.mode = 'cop'; c.x = S.sh.x - S.dx * 6; c.z = S.sh.z - S.dz * 6; c.y = S.sh.y; G.Town.place(c, 0); out.in = D.buried(c, c.x, c.z, c.yaw, 1); const ok = D.unstick(c, 8);
      out.un = [ok, +(c.y - S.sh.y).toFixed(1), D.buried(c, c.x, c.z, c.yaw, 1), +Math.hypot(c.x - S.sh.x, c.z - S.sh.z).toFixed(0)]; return out; })()`);
    assert(g && g.kerb === false && Math.abs(g.road) < 3 && g.wall > 12, 'a car stands free at the kerb, more than half its length from the wall: ' + J(g));
    assert(g.in === true && g.un[0] === true && Math.abs(g.un[1]) < 9 && g.un[2] === false, 'a car in the building is put out at its own level, never onto the roof: ' + J(g));
    // three cars are sent at the same moment: each comes into the world at the start of its way when that place is free
    await ev(`(() => { const L = G.Law, p = G.Walk.p; p.fly = false; p.x = S.x + S.dx * 160 + 90; p.z = S.z + S.dz * 160; p.y = (G.Ground.at(p.x, p.z, S.sh.y + 30) ?? G.Ground.road(p.x, p.z)) + 1; run(1); window.M0 = G.Occ.miss; L.wanted(); L.sta = window.S = L.station(S.x, S.z); L.next = 1e9; for (let i = 0; i < 3; i++) L.send(); return L.cars.length; })()`);
    const seen = { n: 0, bad: [], out: 0 };
    for (let i = 0; i < 40; i++) {
      const r = await ev(`(() => { run(1); const L = G.Law, D = G.Drive, C = L.cars.filter(c => !c.hid && G.Town.cars.indexOf(c) >= 0), bad = [];
        for (const c of C) { if (!G.Town.loaded(c.x, c.z)) continue; const up = c.y - G.Ground.road(c.x, c.z, c.y); if (up > 4 || D.buried(c, c.x, c.z, c.yaw, 1)) bad.push(['in blocks or in the air', Math.round(c.x - S.x), Math.round(c.z - S.z), +up.toFixed(1)]);
          for (const q of C) if (q !== c && Math.hypot(q.x - c.x, q.z - c.z) < c.wid * .8) bad.push(['inside another', Math.round(c.x - S.x), Math.round(c.z - S.z)]); }
        return { n: C.length, hid: L.cars.filter(c => c.hid).length, bad, miss: G.Occ.miss - M0, far: C.filter(c => Math.hypot(c.x - S.x, c.z - S.z) > 60).length }; })()`);
      seen.n = Math.max(seen.n, r.n); seen.out = Math.max(seen.out, r.far); seen.miss = r.miss; if (r.bad.length) seen.bad.push([i, ...r.bad]); if (r.far >= 3) break; await sleep(100);
    }
    assert(seen.n === 3 && !seen.bad.length && seen.miss === 0, 'three cars out of the station, none in a wall, in the air or inside another: ' + J(seen));
    assert(seen.out >= 2, 'and they drive off along the street: ' + J(seen));
    await ev(`fresh(${gate[0] + 6}, ${gate[1] + 12})`);
    console.log(`the station ${J([S.x, S.z])}: its kerb on a street ${g.wall} cells from the wall (lane ${S.lane.toFixed(1)}), three cars out one after another`);
  }
  }
  assert.deepEqual(errs, [], 'no errors');
  console.log('ok');
} finally { await browser.close(); }
