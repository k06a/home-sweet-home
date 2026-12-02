// What the low plants (grass, crops, flowers: World.plant) cost in the near land: node tools/grass.prof.mjs [page.html]
// For the loaded near chunks of a few worlds it prints: faces (QMesh records) and how many of them are plant faces, the plant cells,
// GPU bytes, and the Rust mesher time per chunk with the plants and with them taken out of the chunk (what is left when plants are
// drawn some other way). BIOMES=meadow,field SEED=n R=tiles.
import './chrome.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = process.argv[2] || path.join(ROOT, 'index.html');
const P = { type: 'cottage', floors: 1, beds: 2, baths: 1, size: 1, garage: 0, garden: 1, pool: 0, trees: 1, flowers: 0, terrace: 0, fence: 0, furnish: 0, roof: 'any', style: 'any', site: [], biome: 'meadow', town: 0, pets: 0 };
const launch = () => puppeteer.launch({
  executablePath: process.env.CHROME || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/opt/pw-browsers/chromium'), headless: 'new', protocolTimeout: 0,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  for (const spot of (process.env.SPOTS || '0:0,1600:-900,-2400:1300').split(',')) {
    
    const [sx, sz] = spot.split(':').map(Number);
    const browser = await launch(), page = await browser.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.text().startsWith('[gp]')) console.log(m.text()); });
    await page.setViewport({ width: 852, height: 393, deviceScaleFactor: 1 });
    await page.goto('file://' + PAGE);
    const ev = js => page.evaluate(js), until = async (js, what) => { for (let i = 0; i < 600; i++) { if (await ev(js).catch(() => false)) return; await sleep(500); } throw new Error('timed out: ' + what); };
    await until('typeof G !== "undefined" && G.Lib.done && G.Lib.loaded >= G.Lib.total', 'the library');
    await ev(`localStorage.setItem('hsh.lang', JSON.stringify('en')); Object.assign(G.P, ${JSON.stringify(P)}); G.UIStart.setSeed(${+(process.env.SEED || 20261129)}); G.Game.play(); 1`);
    await until('!!G.Walk.w && !!G.Walk.hud', 'the world'); await sleep(3000);
    await ev(`(() => { const W = G.Walk; if (!W.p.fly) W.act('fly'); Object.assign(W.p, { x: ${sx}, y: 140, z: ${sz}, vy: 0 }); window.requestAnimationFrame = () => 0; G.MeshW.on = false; return 1 })()`);
    await until(`(() => { const W = G.Walk, w = W.w; for (let i = 0; i < 4; i++) w.update(W.p.x, 140, W.p.z, 200, 1, 0); return !w.queue.length && !w.dirty.size && !w.gwait.size })()`, 'the land');
    const r = await ev(`(() => {
      const L = G.Walk.w, C = G.Core, X = C.x, pl = L.plant;
      // 1. faces and cells
      let rec = 0, prec = 0, cells = 0, pcells = 0, chunks = 0;
      const list = [];
      for (const c of L.cols.values()) { if (!c.mesh || !c.ready) continue; if (c.z) L.thaw(c);
        for (let cy = 0; cy < 24; cy++) { const m = c.mesh[cy]; if (!m) continue; chunks++; let p = 0;
          for (const v of [m.vo, m.vt]) { const n = v.length >> 4; rec += n; for (let k = 0; k < n; k++) { const w = v[k * 16 + 15]; if (w >= 16 && w <= 19) { prec++; p++; } } }
          const a = c.ch[cy]; if (typeof a !== 'number') for (let i = 0; i < 4096; i++) { const id = a[i]; if (!id) continue; cells++; if (pl[id]) pcells++; }
          list.push([c, cy, p]);
        } }
      // 2. the Rust mesher per chunk, as it is and without the plants (same pads)
      let t1 = 0, t2 = 0, k1 = 0, k2 = 0, pk1 = 0, pk2 = 0, n = 0, np = 0, t1p = 0, t2p = 0;
      const m0 = C.mesh.bind(C);
      C.mesh = function (L, ax, ay, az) {
        this.tables(L); const pad = this.pad, keep = pad.slice();
        let t = performance.now(); let r = X.mesh_chunk(ax, ay, az); const a = performance.now() - t; let no = r & 0xffff, nt = r >>> 16;
        t = performance.now(); packQ(this.u8.subarray(this.oo, this.oo + no * 64)); packQ(this.u8.subarray(this.ot, this.ot + nt * 64)); const ap = performance.now() - t; k1 += no + nt;
        let has = 0; for (let i = 0; i < pad.length; i++) if (pl[pad[i]]) { pad[i] = 0; has = 1; }
        t = performance.now(); r = X.mesh_chunk(ax, ay, az); const b = performance.now() - t; no = r & 0xffff; nt = r >>> 16;
        t = performance.now(); packQ(this.u8.subarray(this.oo, this.oo + no * 64)); packQ(this.u8.subarray(this.ot, this.ot + nt * 64)); const bp = performance.now() - t; k2 += no + nt;
        t1 += a; t2 += b; t1p += ap; t2p += bp; n++; if (has) np++;
        pad.set(keep); return m0(L, ax, ay, az);
      };
      const packQ = G.dbg.packQuads;
      for (let rep = 0; rep < 2; rep++) { t1 = t2 = t1p = t2p = k1 = k2 = n = np = 0; for (const [c, cy] of list) L.meshChunk(c, cy); }
      C.mesh = m0;
      // 3. a tyre track: two lines of cells 60 m long through the meadow (as a car leaves them), written and remeshed the way Grass.tick does it
      const Gr = G.Grass, T = G.Life.T, px = G.Walk.p.x | 0, pz = G.Walk.p.z | 0; let gy = 0;
      const ground = (x, z) => { for (let y = 300; y > 0; y--) { const id = L.get(x, y, z); if (id && !L.soft[id] && L.transp[id] !== 2) return y; } return -1; };
      let rm = 0, rmn = 0, rc = 0, cnt0 = 0; const n0 = Gr.cells.size, cm = C.n;
      for (let s = 0; s < 300; s += 5) {   // a car at 25 m/s writes about 5 cells of a line per flush (0.2 s)
        for (let j = 0; j < 5; j++) for (const dx of [-3, 3]) { const x = px + dx, z = pz - 150 + s + j, g = ground(x, z); if (g > 0) Gr.mark(x, g + 1, z, T, 0, 0); }
        const t0 = performance.now(); const P = Gr.pend; Gr.pend = []; for (const r of P) if (Gr.cells.get(r.k) === r) Gr.show(r, T); rc += L.dirty.size; L.remesh(1e9); rm += performance.now() - t0; rmn++;
      }
      const rut = { flushes: rmn, ms: +(rm / rmn).toFixed(2), chunks: +(rc / rmn).toFixed(1), cells: Gr.cells.size - n0 };
      return { rut, chunks, rec, prec, cells, pcells, n, np, t1: +t1.toFixed(1), t2: +t2.toFixed(1), t1p: +t1p.toFixed(1), t2p: +t2p.toFixed(1), k1, k2, mb: +(rec * 16 / 1048576).toFixed(2), pmb: +(prec * 16 / 1048576).toFixed(2) };
    })()`);
    console.log(`spot ${spot}:`, JSON.stringify(r));
    console.log(`  plant faces ${(r.prec / r.rec * 100).toFixed(1)}% of ${r.rec} (${r.mb} MB, plants ${r.pmb} MB); plant cells ${r.pcells} (${(r.pcells * 8 / 1048576).toFixed(2)} MB as 8-byte instances), ${(r.prec / Math.max(1, r.pcells)).toFixed(2)} faces per plant cell`);
    console.log(`  Rust mesh of ${r.n} chunks: ${r.t1} ms with plants, ${r.t2} ms without (${((1 - r.t2 / r.t1) * 100).toFixed(0)}% less); packing ${r.t1p} → ${r.t2p} ms`);
    console.log(`  tyre track at 25 m/s: ${r.rut.ms} ms per flush (every 0.2 s), ${r.rut.chunks} chunks remeshed per flush, ${r.rut.cells} cells`);
    if (errs.length) console.log('  errors:', errs.slice(0, 3));
    await browser.close();
  }
} finally {}
