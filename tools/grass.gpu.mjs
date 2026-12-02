// The frame with and without the faces of the low plants (an upper bound of what any other way of drawing them can save on the
// graphics side): node tools/grass.gpu.mjs [page.html]. The same camera, the near groups rebuilt without the plant records, the GPU time
// of a frame from the timer query (Chrome on a Mac). Software WebGL (the cloud) takes seconds per frame and its numbers mean nothing for a GPU.
// Measured 2026-12-02 on an M5 Max (live build 388, same method in the page): all near faces 0.6-0.75 ms of a 3-5.3 ms GPU frame.
import './chrome.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = process.argv[2] || path.join(ROOT, 'index.html');
const P = { type: 'cottage', floors: 1, beds: 2, baths: 1, size: 1, garage: 0, garden: 1, pool: 0, trees: 1, flowers: 0, terrace: 0, fence: 0, furnish: 0, roof: 'any', style: 'any', site: [], biome: 'meadow', town: 0, pets: 0 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (const spot of (process.env.SPOTS || '40:30:0,1600:-900:1.2,-2400:1300:2.5').split(',')) {
  const [sx, sz, yaw] = spot.split(':').map(Number);
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/opt/pw-browsers/chromium'), headless: 'new', protocolTimeout: 0,
    args: ['--ignore-gpu-blocklist', '--enable-webgl', process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: +(process.env.W || 852), height: +(process.env.H || 393), deviceScaleFactor: 1 });
    await page.goto('file://' + PAGE);
    const ev = js => page.evaluate(js), until = async (js, what) => { for (let i = 0; i < (+process.env.TRIES || 600); i++) { if (await ev(js).catch(() => false)) return; await sleep(500); } throw new Error('timed out: ' + what + ' ' + await ev('JSON.stringify([G.Walk.w.queue.length, G.Walk.w.dirty.size, G.Walk.w.gwait.size, G.Walk.w.gpend.size, G.Walk.p.x, G.Walk.p.y, window._gy])').catch(e => e.message)); };
    await until('typeof G !== "undefined" && G.Lib.done && G.Lib.loaded >= G.Lib.total', 'the library');
    await ev(`localStorage.setItem('hsh.lang', JSON.stringify('en')); Object.assign(G.P, ${JSON.stringify(P)}); G.UIStart.setSeed(${+(process.env.SEED || 20261129)}); G.Game.play(); 1`);
    await until('!!G.Walk.w && !!G.Walk.hud', 'the world'); await sleep(3000);
    // stand at the ground looking along it, a little down
    await ev(`(() => { const W = G.Walk, w = W.w; if (!W.p.fly) W.act('fly'); let y = 300; while (y > 0 && !w.solid(${sx}, y, ${sz})) y--;
      Object.assign(W.p, { x: ${sx}, y: y + 1.5, z: ${sz}, vy: 0, yaw: ${yaw}, pitch: -.12 }); window._gy = y; return y })()`);
    const near = `(() => { const w = G.Walk.w; return !w.dirty.size && !w.gwait.size && !w.gpend.size })()`;
    await until(near, 'the land'); await sleep(15000); await until(near, 'the land');
    await ev(`(() => {
      const L = G.Walk.w, pr = Object.getPrototypeOf(L), b0 = pr.buildGroup; window._gl = document.querySelector('#c').getContext('webgl2');
      pr.buildGroup = function (gk) {
        if (!window.noPlant) return b0.call(this, gk);
        // the same group without the plant faces (wind byte 16..19)
        const gx = Math.floor(gk / 65536) - 32768, gz = gk % 65536 - 32768, keep = [];
        for (let k = 0; k < 2; k++) for (let i = 0; i < 2; i++) { const c = this.cols.get(G.ckey(gx * 2 + i, gz * 2 + k)); if (!c || !c.mesh) continue;
          for (let cy = 0; cy < 24; cy++) { const m = c.mesh[cy]; if (!m) continue; keep.push([m, m.vo, m.vt, m.no, m.nt]);
            const f = v => { const n = v.length >> 4, o = new Uint8Array(v.length); let k = 0; for (let i = 0; i < n; i++) { const w = v[i * 16 + 15]; if (w >= 16 && w <= 19) continue; o.set(v.subarray(i * 16, i * 16 + 16), k * 16); k++; } return [o.slice(0, k * 16), k]; };
            const a = f(m.vo), b = f(m.vt); m.vo = a[0]; m.no = a[1]; m.vt = b[0]; m.nt = b[1]; } }
        b0.call(this, gk);
        for (const [m, vo, vt, no, nt] of keep) { m.vo = vo; m.vt = vt; m.no = no; m.nt = nt; }
      };
      window._rebuild = v => { window.noPlant = v; for (const k of new Set([...L.cols.values()].filter(c => c.mesh).map(c => G.ckey(c.cx >> 1, c.cz >> 1)))) L.buildGroup(k); return 1; };   // (a group left with no faces is deleted: rebuild from the columns)
      // frames are driven here, back to back (a hidden or throttled page gets no steady requestAnimationFrame): the game's own frame
      // callback is taken from requestAnimationFrame and called directly; the GPU time of each frame from EXT_disjoint_timer_query_webgl2
      // where the browser has it (Chrome on a Mac does), else the wall time to gl.finish
      const ext = _gl.getExtension('EXT_disjoint_timer_query_webgl2'), raf0 = window.requestAnimationFrame.bind(window); window._cbs = [];
      window.requestAnimationFrame = cb => { _cbs.push(cb); return raf0(t => { const i = _cbs.indexOf(cb); if (i >= 0) { _cbs.splice(i, 1); cb(t); } }); };
      window._meas = async () => { const gt = [], ct = [];
        for (let i = 0; i < 33; i++) { const list = _cbs.splice(0), q = ext && _gl.createQuery(); if (q) _gl.beginQuery(ext.TIME_ELAPSED_EXT, q); const c0 = performance.now();
          for (const cb of list) cb(performance.now()); if (q) _gl.endQuery(ext.TIME_ELAPSED_EXT); _gl.finish(); ct.push(performance.now() - c0);
          if (q) { for (let k = 0; k < 100 && !_gl.getQueryParameter(q, _gl.QUERY_RESULT_AVAILABLE); k++) await new Promise(r => setTimeout(r, 2)); if (_gl.getQueryParameter(q, _gl.QUERY_RESULT_AVAILABLE)) gt.push(_gl.getQueryParameter(q, _gl.QUERY_RESULT) / 1e6); _gl.deleteQuery(q); }
          else await new Promise(r => setTimeout(r, 0)); }
        const md = a => { const s = a.slice(3).sort((x, y) => x - y); return s.length ? +s[s.length >> 1].toFixed(2) : -1; }; return [ext ? md(gt) : md(ct), ext ? 'gpu' : 'wall']; };
      return 1 })()`);
    const r = { a: [], b: [], tris: [] };
    for (let rep = 0; rep < 3; rep++) for (const v of [0, 1]) {
      await ev(`_rebuild(${v})`); const m = await ev('_meas()'); (v ? r.b : r.a).push(m[0]); r.tris.push(m[1]);   // m[1]: what was timed console.error(spot, rep, v, m);
    }
    await ev('_rebuild(0)');
    const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
    console.log(`spot ${spot}: frame ${med(r.a)} ms with plant faces, ${med(r.b)} ms without (${((1 - med(r.b) / med(r.a)) * 100).toFixed(1)}% less); runs ${JSON.stringify(r)}`);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT.replace('%', spot.replace(/[:.]/g, '_')) });
  } finally { await browser.close(); }
}
