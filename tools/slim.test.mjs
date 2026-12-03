// What the picture costs in memory on a phone: node tools/slim.test.mjs   (needs a built index.html)
// Rule (docs/ARCHITECTURE.md, "A buffer is as large as what it shows"): the canvas holds the game's pixels and the browser stretches
// them; the window of light is the size the device's budget takes and reaches as far from the player as the large one; the horizon
// texture has a layer for every level in use and no more; the count of what JavaScript holds takes a slice of a frame at a time.
import './chrome.mjs';
import assert from 'node:assert';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const puppeteer = (await import('puppeteer-core')).default;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/opt/pw-browsers/chromium'), headless: 'new', protocolTimeout: 0,
  args: ['--ignore-gpu-blocklist', '--enable-webgl', process.platform === 'darwin' ? '--use-angle=metal' : '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('  ok  ' + m); };
try {
  const page = await browser.newPage(), sleep = ms => new Promise(r => setTimeout(r, ms)), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  // an iPhone: its user agent, no navigator.deviceMemory, three device pixels a point
  await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1');
  await page.evaluateOnNewDocument(() => Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => undefined }));
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, hasTouch: true });
  await page.goto('file://' + path.join(ROOT, 'index.html'));
  const until = async (js, what, s = 300) => { for (let i = 0; i < s * 2; i++) { if (await page.evaluate(js).catch(() => false)) return; await sleep(500); } throw new Error('timed out: ' + what); };
  const ev = js => page.evaluate(js);
  await until('typeof G !== "undefined" && G.Lib.done && G.Lib.loaded >= G.Lib.total', 'the library');
  await ev(`G.UIStart.setSeed(20261129); G.Game.play(); 1`); await until('!!G.Walk.w && G.Walk.w.inf && !!G.Walk.w.lv && !!G.Walk.w.lv.tex && !!G.RayFar.tex', 'the world with its light and horizon'); await sleep(1500);

  // ----- the canvas: the game's pixels, stretched by the browser -----
  const cv = () => ev(`(() => { const c = document.getElementById('c'), r = c.getBoundingClientRect(), R = G.Render; return { w: c.width, h: c.height, rw: R.rt.w, rh: R.rt.h, k: R.rt.k, ck: R.rt.ck, dpr: R.dpr, l: r.left, b: innerHeight - r.bottom, cw: r.width, ch: r.height, iw: innerWidth, ih: innerHeight, rt: G.Mem.texs.rt, ir: getComputedStyle(c).imageRendering }; })()`);
  const a = await cv();
  ok(a.k >= 2, `a phone draws ${a.k}×${a.k} screen pixels a game pixel`);
  ok(a.w === a.rw && a.h === a.rh && a.ck === 1, `the canvas holds the game's pixels (${a.w}×${a.h}), not the screen's (${a.iw * a.dpr}×${a.ih * a.dpr})`);
  ok(a.ir === 'pixelated', 'the browser stretches it without smoothing');
  ok(Math.abs(a.l) < .01 && Math.abs(a.b) < .01 && a.cw >= a.iw && a.cw < a.iw + a.k / a.dpr + .01 && a.ch >= a.ih && a.ch < a.ih + a.k / a.dpr + .01, `it covers the screen from the lower left corner, each game pixel k/dpr points (${a.cw.toFixed(2)}×${a.ch.toFixed(2)} of ${a.iw}×${a.ih})`);
  ok(Math.abs(a.cw - a.rw * a.k / a.dpr) < .02 && Math.abs(a.ch - a.rh * a.k / a.dpr) < .02, 'a whole number of screen pixels a game pixel');
  ok(a.rt <= a.rw * a.rh * 28 && a.rt < 8 * 1048576, `the targets and the canvas are counted at that size (${(a.rt / 1048576).toFixed(1)} MB; the screen's own canvas alone was ${(a.iw * a.dpr * a.ih * a.dpr * 8 / 1048576).toFixed(1)})`);
  // a pass that draws finer than a game pixel takes the screen's own pixels, and gives them back
  await ev(`G.Optic.on = true; G.Optic.A = G.Optic.A || { f: 'c' }; 1`); await until('G.Render.rt.big', 'the next frame', 30); const b = await cv();
  ok(b.w === b.iw * b.dpr && b.h === b.ih * b.dpr && b.ck === b.k && b.rw === a.rw, `an instrument looked through draws on the screen's pixels (${b.w}×${b.h})`);
  await ev(`G.Optic.on = false; 1`); await until('!G.Render.rt.big', 'the next frame', 30); const c = await cv();
  ok(c.w === a.w && c.h === a.h && c.rt === a.rt, 'and the canvas is small again after it');

  // ----- the window of light -----
  const lv = await ev(`(() => { const w = G.Walk.w, lv = w.lv, L = w.constructor; return { small: G.Mem.small(), s: [lv.sx, lv.sy, lv.sz], S: lv.S, tex: G.Mem.texs.lv, LV: G.LV, same: L.lvs() === lv.S }; })()`);
  ok(lv.small && lv.same && lv.s[0] === lv.LV.small.w && lv.s[1] === lv.LV.small.h, `a device of a small budget takes the small window (${lv.s.join('×')})`);
  ok(lv.tex === lv.s[0] * lv.s[1] * lv.s[2] * 10 && lv.tex <= lv.LV.big.w * lv.LV.big.w * lv.LV.big.h * 10 * .55, `it weighs half the large one or less (${(lv.tex / 1048576).toFixed(1)} MB)`);
  // wherever the player walks, the light reaches at least as far from them as the large window promises (32 cells), and a step
  // back and forth over a line of the grid makes no new window
  const mg = await ev(`(() => { const L = G.Walk.w.constructor, out = {}; let s = 7;
    const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (const k of ['big', 'small']) { const S = G.LV[k]; let p = [1000.5, 90, -500.5], lv = null, min = 1e9, n = 0, flips = 0;
      for (let i = 0; i < 60000; i++) {
        if (i < 30000) { p[0] += (rnd() - .5) * 6; p[2] += (rnd() - .45) * 6; p[1] = 60 + 40 * Math.sin(i / 300); } else p[0] += i & 1 ? 1 : -1;   // then: to and fro across one cell
        const o = L.lvo(S, p[0], p[1], p[2]); if (!lv || L.lvm(S, o, lv)) { lv = { ox: o[0], oy: o[1], oz: o[2] }; n++; if (i >= 30000) flips++; }
        min = Math.min(min, p[0] - lv.ox, lv.ox + S.w - p[0], p[2] - lv.oz, lv.oz + S.w - p[2]);
        if (p[1] - lv.oy < 16 || lv.oy + S.h - p[1] < 32) min = -1;
      }
      out[k] = { min, n, flips }; }
    return out; })()`);
  ok(mg.small.min >= 32 && mg.big.min >= 32, `the light reaches 32 cells from the player at the least in either window (large ${mg.big.min.toFixed(1)}, small ${mg.small.min.toFixed(1)})`);
  ok(mg.small.flips <= 1 && mg.big.flips <= 1, 'a step to and fro makes no new window');

  // ----- the horizon: a layer for every level in use -----
  const ray = () => ev(`(() => { const R = G.RayFar, w = G.Walk.w; return { nl: R.nl, want: R.want(w), top: w.lodTop(), rs: R.rs, tex: G.Mem.texs.ray, n3: w.lods[G.RAYK].size, max: G.LODN - G.RAYK, c: G.RAYC }; })()`);
  // (a sum of a layer of the texture, read back from the card)
  await ev(`window.SUM = l => { const R = G.RayFar, gl = document.getElementById('c').getContext('webgl2'), rd = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), fb = gl.createFramebuffer(), px = new Uint8Array(R.rs * R.rs * 4);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, R.tex, 0, l); gl.readPixels(0, 0, R.rs, R.rs, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rd); gl.deleteFramebuffer(fb); let s = 0, nz = 0; for (let i = 0; i < px.length; i++) { s = (s * 31 + px[i]) | 0; if (px[i]) nz++; } return [s, nz]; }; 1`);
  const sum = l => ev(`SUM(${l})`);
  await until(`G.Walk.w.lods[G.RAYK].size > 20`, "the first level of the horizon", 240); await sleep(3000);
  const r0 = await ray();
  ok(r0.nl === r0.want && r0.nl === r0.top - 2 && r0.nl < r0.max, `on the ground the view ends at level ${r0.top}: ${r0.nl} of ${r0.max} layers`);
  ok(r0.tex === r0.rs * r0.rs * (r0.c + r0.nl) * 4, `the texture is counted at its layers (${(r0.tex / 1048576).toFixed(1)} MB of ${(r0.rs * r0.rs * (r0.c + r0.max) * 4 / 1048576).toFixed(1)})`);
  // the view reaches further (high in the air): the next level gets its layer at once, what was there stays, nothing is asked again
  const g = await ev(`(() => { const R = G.RayFar, w = G.Walk.w, c = G.RAYC, nl = R.nl, s0 = [SUM(0), SUM(c)], n0 = w.lods[G.RAYK].size; R.layers(w, nl + 2); return { s0, s1: [SUM(0), SUM(c), SUM(c + nl)], n0, n1: w.lods[G.RAYK].size }; })()`);
  const s0 = g.s0, s1 = g.s1, r1 = await ray(); r1.n3 = g.n1; r0.n3 = g.n0;
  ok(s0[1][1] > 1000, 'the first level lies in its layer, after the coarse twins');
  ok(r1.nl === r0.nl + 2 && r1.tex === r1.rs * r1.rs * (r1.c + r1.nl) * 4, `two more levels: ${r1.nl} layers, counted`);
  ok(s1[0][0] === s0[0][0] && s1[1][0] === s0[1][0] && r1.n3 === r0.n3, 'the layers that were there are copied as they were, their tiles kept');
  ok(s1[2][1] === 0, 'a new layer is empty');
  // a tile of a level beyond the layers there are makes its layer by itself
  ok(await ev(`(() => { const R = G.RayFar, w = G.Walk.w, nl = R.nl, k = G.RAYK + nl, d = { buf: new Uint8Array(32 * 32 * 8).fill(7).buffer, x0: 0, z0: 0, x1: 1, z1: 1 }; const t = R.put(w, k, 0, 0, d); const grew = R.nl === nl + 1; t.mesh.free(); return grew; })()`), 'a tile of a level without a layer gets one');
  // out of use for the wait: the layers are given back, with the tiles of their levels
  await ev(`G.RayFar.low = 1500; 1`);
  await until(`G.RayFar.nl === G.RayFar.want(G.Walk.w)`, 'the layers given back', 30); const r2 = await ray(), s2 = await sum(r0.c);
  ok(r2.nl === r0.nl && r2.tex === r0.tex, `levels out of use give their layers back (${r2.nl})`);
  ok(s2[1] > 1000, 'the level in use is still there');
  ok(await ev(`G.RayFar.on && !G.RayFar.dead`), 'the horizon is alive');

  // ----- the count of what JavaScript holds: a slice of a frame at a time -----
  const st = await ev(`(() => { const M = G.Mem, big = []; for (let i = 0; i < 3000; i++) { const a = []; for (let j = 0; j < 60; j++) a.push({ a: j, b: [j, j + 1], c: new Uint8Array(100) }); big.push(a); }
    const whole = M.weigh(big, 6, 2e6); const t0 = performance.now(); M.weigh(big, 6, 2e6); const ms = performance.now() - t0;
    M.all(); const P = M.parts.length; M.reg('probe', function* () { return yield* M.weighG(big, 6, 2e6); });
    let worst = 0, calls = 0; const j0 = M.jsN; while (M.jsN < j0 + P + 1 && calls < 100000) { const t = performance.now(); M.step(true === false); worst = Math.max(worst, performance.now() - t); calls++; }
    const got = M.jsv.probe; M.parts.pop(); M.js -= got; delete M.jsv.probe; const sum = Object.values(M.jsv).reduce((a, b) => a + b, 0);
    return { whole, ms, worst, calls, got, js: M.js, sum, P }; })()`);
  ok(st.got === st.whole && st.whole > 3000 * 60 * 100, `a walk in slices counts what the walk at once counts (${(st.whole / 1048576).toFixed(1)} MB)`);
  ok(st.calls > st.P + 3 && st.worst < Math.max(4, st.ms / 3), `and no call takes the whole walk: ${st.calls} calls, the longest ${st.worst.toFixed(2)} ms of ${st.ms.toFixed(1)} ms at once`);
  ok(Math.abs(st.js - st.sum) < 1, 'the sum stays the sum of its parts');
  ok(await ev(`(() => { const M = G.Mem; M.reg('bad', function* () { yield; throw new Error('x'); }); const j = M.jsN; for (let i = 0; i < 3 * M.parts.length; i++) M.step(); const fine = M.jsN > j + M.parts.length && (M.jsv.bad || 0) === 0; M.parts.pop(); return fine; })()`), 'a part that fails counts as nothing and does not stop the others');
  assert.deepEqual(errs, [], 'no errors on the page');
  console.log(`slim.test: ${n} checks passed`);
} finally { await browser.close(); }
