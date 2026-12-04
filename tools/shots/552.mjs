// build 552: what the picture costs in memory on a phone. 1: the game on an iPhone-sized screen at three device pixels a point, the
// canvas now the size of the game's picture and stretched by the browser (the same picture as before); 2: the Memory row of the menu;
// 3: the three buffers before and after, MB (the game's own count, Perf.mem, a phone's profile, seed 20261129, on the ground).
import { game, TOWN } from './lib.mjs';
const ROWS = [['Canvas and render targets', 26.1, 5], ['Window of light', 31.3, 15], ['Ray horizon texture', 28, 12]];
const bars = () => {
  const W = 640, H = 70 + ROWS.length * 84, max = 34, x = v => 220 + v / max * 380;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="system-ui,sans-serif" font-size="13"><rect width="100%" height="100%" fill="#fff"/><text x="16" y="28" font-size="16" font-weight="600">Memory of the picture on a phone, MB</text>`;
  s += `<rect x="16" y="42" width="14" height="10" fill="#bab0ac"/><text x="36" y="52">before</text><rect x="96" y="42" width="14" height="10" fill="#4e79a7"/><text x="116" y="52">now</text>`;
  ROWS.forEach(([n, a, b], i) => { const y = 78 + i * 84;
    s += `<text x="16" y="${y + 30}" font-weight="600">${n}</text>`;
    s += `<rect x="220" y="${y}" width="${x(a) - 220}" height="22" fill="#bab0ac"/><text x="${x(a) + 6}" y="${y + 16}">${a}</text>`;
    s += `<rect x="220" y="${y + 26}" width="${x(b) - 220}" height="22" fill="#4e79a7"/><text x="${x(b) + 6}" y="${y + 42}">${b}</text>`; });
  return s + '</svg>';
};
const show = svg => `(()=>{ const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#fff'; d.innerHTML = ${JSON.stringify(svg)}; document.body.appendChild(d); return 1 })()`;
const svg = bars(), [w, h] = svg.match(/width="(\d+)" height="(\d+)"/).slice(1).map(Number);
export default { scenes: [
  { id: 'phone', w: 390, h: 844, dpr: 3, start: game(TOWN, 20261129), shots: [
    { name: 'slim-phone', title: 'A phone screen at three device pixels a point: the canvas has the size of the game picture and the browser stretches it, the picture is the same', note: 1,
      steps: ['wait:8000', `(()=>{const W=G.Walk; W.night=false; W.helpOn=false; return 1})()`, 'wait:3000'] },
    { name: 'slim-row', title: 'The Memory row of the System tab after the cut', note: 1,
      steps: [`(()=>{const W=G.Walk; W.mtab='s'; W.menu(1); return 1})()`, 'wait:2000'] },
  ] },
  { id: 'bars', w, h, dpr: 2, shots: [{ name: 'slim-bars', title: 'The three buffers before and now, by the own count of the game on a phone profile', note: 1, steps: ['wait:3000', show(svg), 'wait:500'] }] },
] };
