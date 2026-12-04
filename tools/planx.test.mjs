// The plan of a settlement crosses threads (Settle.cross, Settle.take in src/game/34_settle.js): node tools/planx.test.mjs
// A plan was made on the page inside a frame by whichever system read it first: 158 to 420 ms in one piece, then the census of its people
// and their walking grid (an iPhone, build 548: Folk.update 208 ms in a frame; the cloud: Settle.plan 210 ms under the road traffic).
// A worker makes it instead (the fact 'plan'), aside from the plan it keeps for building the columns of the town. For the page to take it:
//   1. what crosses is plain data: it survives the copy a message makes (structuredClone), with the census and the walking grid in it;
//   2. the plan the page takes is the plan the page would have made, field by field: every block id is re-made for the page's palette
//      (a colour gets its id in the order a thread meets it, so the two threads number them differently), and nothing that is no id is
//      touched. A new field with an id in it fails here with its path until it is listed in PLAN_IDS;
//   3. it hangs on the page's own land and settlement, names the district of a point as the made one does, and is kept by the same list;
//   4. the list lets go the plan read longest ago, never the one in use;
//   5. the plan a thread keeps gathers what the drawing of its land works out (the rooms of a home, with block ids of that thread), and
//      none of that crosses: the plan for the page is made aside (Settle.fresh), and the kept one stays.
// Towns of every style and kind on the fake land of tools/city.mjs, each under two palettes: the worker's has 37 colours of its own
// first, and meets the colours of the town in its own order.
process.env.GW = process.env.GW || '65'; const GW = +process.env.GW;
const { load, fakeLand, town } = await import('./city.mjs');
const { differ } = await import('./plandiff.mjs');
const Life = { T: 12, h: 12 };
const X = load(['77_folk', '77_folk_cars'], { Life, LIFE_DOGS: ['Rex', 'Bim'], LIFE_FUR: [['#a0a0a0', '#808080']], TOWN_COL: { skin: ['#e8b89a'], car: ['#b8443c'] }, sexed: (s, t) => t, Sit: {}, Evt: { list: [] }, toast() {}, Sfx: { play() {} },
  Town: { cars: [], ready: () => true }, _turn: (a, b) => b, lifeOn: () => true, Mind: { like: () => 1 }, Sim: { r: x => x } }, 'X.Folk = Folk; X.MAT = MAT; X.PLAN_IDS = PLAN_IDS;');
const { Folk, Settle, ST_LAYOUTS } = X; Settle.tree = () => {};
let fail = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
const mk = (o, own) => { const L = fakeLand(X, o.link || null); L.opt.gw = GW; for (let i = 0; i < own; i++) L.bid(X.MAT.plain, '#' + (0x100000 + i * 7919).toString(16)); const s = town(X, L, o), P = Settle.plan(L, s); Folk.pop(P, s); Folk.nav(P); return { L, s, P }; };
const STY = ['euro', 'brick', 'modern', 'asian', 'medit', 'nordic', 'rustic', 'tropic', 'adobe'];
const T = { towns: 0, ids: 0, copy: 0, ms: 0, people: 0, lazy: 0 }, bad = [];
for (let i = 0; i < STY.length; i++) for (const kind of [0, 1, 2]) {
  const LA = ST_LAYOUTS[kind], o = { style: STY[i], kind, layout: LA[(i + kind) % LA.length], seed: 5 + i * 7 + kind * 3, link: (i + kind) % 2 === 0 }, id = `${o.style} ${kind} ${o.layout} ${o.seed}`;
  let A, B; try { A = mk(o, 0); B = mk(o, 37); } catch (e) { bad.push(`${id}: the plan threw ${e.message}`); continue; }
  // the page's ids of the worker's colours (as Land.gotGen learns them from the colours a worker's answers bring)
  const map = new Uint16Array(65536); let moved = 0; for (let k = 1; k < B.L.pal.length; k++) { map[k] = A.L.bid(B.L.pal[k][0], B.L.pal[k][1]); if (map[k] !== k) moved++; }
  // the worker has built the land of the town: its own plan has gathered what the drawing worked out (the rooms of the homes, the halls
  // of the inns), so the one that crosses is made aside, and the kept one and the list of kept plans stay as they are
  try { for (let Z0 = Math.floor((B.s.z - B.s.R) / 16) * 16; Z0 <= B.s.z + B.s.R; Z0 += 16) for (let X0 = Math.floor((B.s.x - B.s.R) / 16) * 16; X0 <= B.s.x + B.s.R; X0 += 16) Settle.draw(B.L, X0, Z0, () => {}); } catch (e) { bad.push(`${id}: the land of the town threw ${e.message}`); continue; }
  const lru0 = Settle.lru.slice(); let msg, F; const tc = performance.now();
  try { F = Settle.fresh(B.L, B.s, P => { Folk.pop(P, B.s); Folk.nav(P); }); msg = structuredClone(Settle.cross(F)); } catch (e) { bad.push(`${id}: the plan is not plain data (${e.message})`); continue; }
  if (B.s.plan !== B.P || F === B.P || Settle.lru.length !== lru0.length || Settle.lru.some((q, k) => q !== lru0[k])) { bad.push(`${id}: making a plan aside changed the plan the thread keeps or its list`); continue; }
  for (const b of B.P.bld) if (b.dw) { T.lazy++; break; }
  if (F.bld.some(b => b.dw)) { bad.push(`${id}: the plan made aside holds the rooms of a home`); continue; }
  T.copy += performance.now() - tc; const PA = A.P; A.s.plan = null; Settle.lru = Settle.lru.filter(s => s !== A.s);
  const t0 = performance.now(), PT = Settle.take(A.L, A.s, msg, map); T.ms += performance.now() - t0;
  const d = differ(PA, PT, 'P', new Map()); if (d) { bad.push(`${id}: the plan taken is not the plan made, at ${d}`); continue; }
  if (PT.L !== A.L || A.s.plan !== PT || (PT.folk && PT.s !== A.s) || Settle.lru.filter(s => s === A.s).length !== 1) { bad.push(`${id}: the plan taken does not hang on the taker's land and settlement, or is not kept once`); continue; }
  if (PA.zoneAt) { let z = 0; for (let q = 0; q < 400; q++) { const x = (q * 37) % PA.S, y = (q * 91) % PA.S; if (PA.zoneAt(x, y).i !== PT.zoneAt(x, y).i) z++; } if (z) { bad.push(`${id}: ${z} of 400 points are in another district`); continue; } }
  if (Folk.pop(PT, A.s) !== PT.folk || Folk.nav(PT) !== PT.nav || PT.folk.length !== PA.folk.length) { bad.push(`${id}: the census or the walking grid is made again`); continue; }
  T.towns++; T.ids += moved; T.people += PT.folk.length;
}
for (const b of bad) console.log('✗ ' + b);
ok(!bad.length && T.towns === STY.length * 3 && T.lazy > 0, `${T.towns} towns of ${STY.length} styles and 3 kinds: the plan a worker made aside after building the land of the town (the plan it keeps had gathered the rooms of homes in ${T.lazy} of them), copied as a message and taken by the page, is the plan the page makes (${T.people} people with their census and walking grids; ${Math.round(T.ids / Math.max(1, T.towns))} colours a town numbered otherwise; the making aside and the copy ${Math.round(T.copy / Math.max(1, T.towns))} ms and the taking ${(T.ms / Math.max(1, T.towns)).toFixed(1)} ms a town)`);
// a field that holds ids and is not listed is caught: the list without the roofs of the volumes
{ const o = { style: 'brick', kind: 2, layout: ST_LAYOUTS[2][0], seed: 12, link: false }, A = mk(o, 0), B = mk(o, 37), map = new Uint16Array(65536); for (let k = 1; k < B.L.pal.length; k++) map[k] = A.L.bid(B.L.pal[k][0], B.L.pal[k][1]);
  const vol0 = X.PLAN_IDS.vol; X.PLAN_IDS.vol = vol0.filter(k => k !== 'rid'); const PA = A.P; A.s.plan = null; let d;
  try { d = differ(PA, Settle.take(A.L, A.s, structuredClone(Settle.cross(B.P)), map), 'P', new Map()); } finally { X.PLAN_IDS.vol = vol0; }
  ok(/\.rid: /.test(d), `an id left in the maker's numbering is named by its path (${d || 'not noticed'})`); }
// the plan let go is the one read longest ago, never the one in use: twenty towns are planned one after another while the first is
// read between them (the town the player stands in, read every frame). Before, the list was a queue: the first made was the first let
// go, in use or not, and was made again at the next read, inside a frame
{ Settle.lru = []; const ss = []; for (let i = 0; i < 20; i++) { const s = { plan: { i } }; ss.push(s); Settle.kept(s); Settle.plan(null, ss[0]); }
  const kept = ss.filter(s => s.plan).length;
  ok(ss[0].plan && kept === 14 && !ss[1].plan && ss[19].plan && Settle.lru.length === 14, `of twenty plans made while the first is read, fourteen are kept and the first is among them (kept ${kept}, the first ${ss[0].plan ? 'kept' : 'let go'}, the second ${ss[1].plan ? 'kept' : 'let go'})`); Settle.lru = []; }
if (fail) { console.log(fail + ' failed'); process.exit(1); }
