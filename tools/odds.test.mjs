// Odds and ends of the land (src/game/33_odds.js, worlds since GENV.gw 43): node tools/odds.test.mjs   (no browser)
// Four worlds that between them hold all twenty kinds near the house. For every kind (the three nearest of it, EACH=n for more):
//   · it exists, and where it stands keeps its rules: its biome or habitat, dry or level ground, off roads, out of settlements, airports and
//     the home lot and street, not on a field;
//   · its voxels are there: the signature blocks of the kind (mushroom caps on the ring, the cone of the anthill, the pile of the cairn,
//     standing stones and the altar, water in the well, walls and a doorway of the ruin, embers of the campfire, warm water of the spring,
//     the hull and stem post of the wreck, the posts and top beam of the torii);
//     and of the ten more of gw 90 (ODDS2_GW): the lamp, the fur and the open doorway of the igloo, the spine and the eye sockets of the
//     skeleton, the idol, the doorway, the stair and the roof comb of the pyramid, the lamp, the windows and the cap of the mushroom
//     house, the hollows of the eyes of the stone head and its height, the floor, the roof, the legs and the rungs of the high seat,
//     the stone, the bowl and the rim of the crater, the stack, the cuts and the steel of the woodcutter's glade, the pole and the
//     flags of the summit, the keep, the flag and the bucket of the sandcastle;
//   · nothing it draws floats (pieces of solid blocks with its blocks in them that touch neither the ground nor the side of the box).
// And for all: the same seed gives the same things in a fresh copy of the game (a pure function of the seed and the cell), old worlds
// (gw 42) get none, and the cost per grid cell once the land around is known.
import { game, land, vox, dense, floating } from './gen/lib.mjs';
const W = await game(), O = W.Odds, K = W.ODD_KIND, KINDS = Object.keys(K);
const WORLDS = [{ seed: 11077, site: ['mount', 'lake'], biome: 'snow' }, { seed: 22066, site: ['sea'], biome: 'sakura' }, { seed: 7777, site: ['sea'], biome: 'tropic' }, { seed: 5150, site: ['sea'], biome: 'desert' }];
const NEW = KINDS.filter(k => K[k][3]);   // the ten more of gw 90
const R = 1200;
let bad = 0, checks = 0; const fail = m => { bad++; if (bad <= 40) console.log('✗ ' + m); }, ok = (c, m) => { checks++; if (!c) fail(typeof m === 'function' ? m() : m); return c; };
const lands = WORLDS.map(spec => land(W, spec)), found = {};
const t0 = performance.now(); let cells = 0;
for (const [wi, w] of lands.entries()) {
  const T = w.L.T, list = O.over(T, -R, -R, R, R, []); cells += (2 * R / 80 + 1) ** 2;
  ok(T.gw >= 43, `world ${wi}: made with gw ${T.gw}, expected 43 or later`);
  for (const o of list) {
    (found[o.kind] = found[o.kind] || []).push({ o, w, wi });
    const at = `${o.kind} at ${o.x},${o.z} in world ${wi}`;
    ok(!(o.x > -70 && o.z > W.ROAD.side0 - 60 && o.x < T.lx + 70 && o.z < T.lz + 70), `${at}: next to the home lot`);
    ok(!W.Roads.on(T, o.x + .5, o.z + .5, o.r), `${at}: on a road`);
    const st = W.Settle.at(T, o.x, o.z); ok(!st || Math.hypot(o.x - st.x, o.z - st.z) >= st.R + o.r, `${at}: inside the settlement ${st && st.name}`);
    T.at(o.x, o.z); const b = T.b, m = T.m, f = T.f;
    ok(!T.crop(o.x, o.z, b, m, f), `${at}: on a field`);
    ok(T.h >= W.WL0 - 8, `${at}: under water (h ${T.h.toFixed(1)})`);
    if (o.kind === 'torii') ok(b === 5, `${at}: a torii outside the sakura lands (biome ${b})`);
    if (o.kind === 'wreck') ok(T.sand, `${at}: a wreck not on a beach`);
    if (o.kind === 'spring') ok(b === 1 || m > .32, `${at}: a hot spring neither in the snow nor in the mountains`);
    if (o.kind === 'ants') ok(f > .45 && m <= .32, `${at}: an anthill out of the forest (f ${f.toFixed(2)})`);
    if (o.kind === 'fairy') ok(b === 8 || b === 0 || b === 4 || b === 5, `${at}: a fairy ring in biome ${b}`);
    if (o.kind === 'igloo') ok(b === 1 && m <= .32, `${at}: an igloo out of the snow (biome ${b})`);
    if (o.kind === 'fossil') ok(b === 2 || b === 6, `${at}: bones of a beast in biome ${b}`);
    if (o.kind === 'temple') ok(b === 3, `${at}: a pyramid out of the jungle (biome ${b})`);
    if (o.kind === 'mhouse') ok(b === 8, `${at}: a mushroom house out of the mushroom forest (biome ${b})`);
    if (o.kind === 'head') ok(b === 7 || b === 3, `${at}: a stone head in biome ${b}`);
    if (o.kind === 'hide') ok(f > .15 && f < .7 && (b === 0 || b === 4 || b === 1), `${at}: a high seat not at the edge of a forest (f ${f.toFixed(2)}, biome ${b})`);
    if (o.kind === 'logs') ok(f > .45, `${at}: a woodcutter's glade out of the forest (f ${f.toFixed(2)})`);
    if (o.kind === 'castle') ok(T.sand && b !== 1, `${at}: a sandcastle not on a beach`);
    if (o.kind === 'meteor') ok(f < .3 && !T.sand, `${at}: a crater in the woods or on a beach`);
    if (o.kind === 'peak') {   // a summit: mountains, and the land falls away on every side
      const h0 = T.at(o.x, o.z); let up = 0; for (let i = 0; i < 8; i++) if (T.at(o.x + Math.round(Math.cos(i / 8 * 6.2832) * 11), o.z + Math.round(Math.sin(i / 8 * 6.2832) * 11)) > h0 - 2) up++;
      ok(m > .32 && !up, `${at}: flags not on a top (m ${m.toFixed(2)}, ${up} sides do not fall away)`);
      ok(Math.floor(o.x / 80) === Math.floor((o.x - 9) / 80) && Math.floor(o.x / 80) === Math.floor((o.x + 9) / 80), `${at}: a summit that reaches out of its grid cell`);
    }
  }
}
const ms = performance.now() - t0;
console.log(`${Object.values(found).reduce((a, l) => a + l.length, 0)} things in ${cells} grid cells of ${WORLDS.length} worlds (${(ms / cells).toFixed(2)} ms a cell, cold): ` + KINDS.map(k => k + ' ' + (found[k] || []).length).join(', '));
// determinism: a fresh copy of the game makes the same things
{
  const W2 = await game(), w2 = land(W2, WORLDS[0]), a = O.over(lands[0].L.T, -R, -R, R, R, []), b = W2.Odds.over(w2.L.T, -R, -R, R, R, []);
  const key = l => l.map(o => [o.kind, o.x, o.z, o.y, o.d, o.r].join(':')).join(' ');
  ok(key(a) === key(b), `world 0: a fresh copy of the game made other things (${a.length} vs ${b.length})`);
  const t1 = performance.now(); w2.L.T._odc = null; W2.Odds.over(w2.L.T, -R, -R, R, R, []); console.log(`warm: ${((performance.now() - t1) / cells * WORLDS.length).toFixed(3)} ms a grid cell`);
}
// a world of the version before the ten more (gw 89) has none of them
{
  const w9 = land(W, { ...WORLDS[2], gw: 89 }), l9 = O.over(w9.L.T, -R, -R, R, R, []), n9 = l9.filter(o => K[o.kind][3]);
  ok(w9.L.T.gw === 89 && l9.length > 20 && !n9.length, `a world of gw ${w9.L.T.gw}: ${l9.length} things, ${n9.length} of them of the kinds of gw 90 (${n9.slice(0, 3).map(o => o.kind)})`);
}
// the voxels of each kind
const id = (L, x, y, z) => vox(L, x, y, z), P = L => O.pal(L);
// a cell of a thing in its own frame (u across, v from the front to the back, h over its base)
const cell = (o, L, u, v, h) => { const dc = [1, 0, -1, 0][o.d], ds = [0, 1, 0, -1][o.d]; return id(L, o.x + u * dc - v * ds, o.y + h, o.z + u * ds + v * dc); };
const count = (o, L, ids, lo = -8, hi = 30) => { let n = 0; for (let z = o.z - o.r; z <= o.z + o.r; z++) for (let x = o.x - o.r; x <= o.x + o.r; x++) for (let y = o.y + lo; y < o.y + hi; y++) if (ids.includes(id(L, x, y, z))) n++; return n; };
const CHECK = {
  fairy(o, L, p) { let caps = 0; for (let z = o.z - 9; z <= o.z + 9; z++) for (let x = o.x - 9; x <= o.x + 9; x++) for (let y = o.y - 4; y < o.y + 8; y++) { const v = id(L, x, y, z); if (v === p.capR || v === p.capB) caps++; } return caps >= 8 || `only ${caps} mushroom caps on the ring`; },
  ants(o, L, p) { let t = 0; for (let y = o.y; y < o.y + 8; y++) { const v = id(L, o.x, y, o.z); if (v === p.ant || v === p.ant2) t = y; } return t >= o.y + 3 || `the cone is ${t - o.y} cells tall`; },
  cairn(o, L, p) { let n = 0; for (let y = o.y; y < o.y + 12; y++) if (p.cs.includes(id(L, o.x, y, o.z))) n++; return n >= o.n - 1 || `${n} stones piled at the centre, ${o.n} expected`; },
  henge(o, L, p) { let up = 0; for (const s of o.parts) if (!s[4]) { let t = 0; for (let y = o.y; y < o.y + 16; y++) if (p.st.includes(id(L, o.x + s[0], y, o.z + s[1]))) t = y; if (t >= o.y + 7) up++; }
    const alt = id(L, o.x, o.y + 1, o.z) === p.slab; return up >= 5 && alt || `${up} standing stones, altar ${alt}`; },
  well(o, L, p) { const w = id(L, o.x, o.y - 3, o.z) === p.well, air = id(L, o.x, o.y, o.z) === 0, rim = p.st.includes(id(L, o.x + 2, o.y + 2, o.z)) || p.st.includes(id(L, o.x, o.y + 2, o.z + 2)), bk = id(L, o.x, o.y + 4, o.z) === p.buck;
    return w && air && rim && bk || `water ${w}, open shaft ${air}, rim ${rim}, bucket ${bk}`; },
  ruin(o, L, p) { let n = 0; for (let z = o.z - 17; z <= o.z + 17; z++) for (let x = o.x - 17; x <= o.x + 17; x++) for (let y = o.y - 2; y < o.y + 20; y++) if (p.wall.includes(id(L, x, y, z))) n++;
    const dc = [1, 0, -1, 0][o.d], ds = [0, 1, 0, -1][o.d], v = -(o.l - 1), dx = -v * ds, dz = v * dc, door = id(L, o.x + dx, o.y + 2, o.z + dz) === 0;   // u = 0, v = -(D-1): x = u·dc − v·ds, z = u·ds + v·dc
    return n >= 200 && door || `${n} wall blocks, doorway open ${door}`; },
  camp(o, L, p) { for (let y = o.y - 2; y < o.y + 3; y++) if (id(L, o.x, y, o.z) === p.ember) return true; return 'no embers at the centre'; },
  spring(o, L, p) { const w = id(L, o.x, o.y - 1, o.z) === p.hot && id(L, o.x, o.y - 3, o.z) === p.hot, c = id(L, o.x, o.y - 4, o.z) === p.crust; return w && c || `warm water ${w}, crust under it ${c}`; },
  wreck(o, L, p) { let n = 0; for (let z = o.z - 17; z <= o.z + 17; z++) for (let x = o.x - 17; x <= o.x + 17; x++) for (let y = o.y - 4; y < o.y + 12; y++) { const v = id(L, x, y, z); if (v === p.hull || v === p.hull2) n++; } return n >= 80 || `${n} hull blocks`; },
  torii(o, L, p) { const dc = [1, 0, -1, 0][o.d], ds = [0, 1, 0, -1][o.d]; let posts = 0; for (const u of [-4, 4]) if (id(L, o.x + u * dc, o.y + 12, o.z + u * ds) === p.red) posts++;
    const top = id(L, o.x, o.y + 13, o.z) === p.blk; return posts === 2 && top || `${posts} posts reach the top beam, kasagi ${top}`; },  igloo(o, L, p, q) { const snow = [q.ice, q.ice2, L.B.snow], lamp = cell(o, L, -7, 0, 2) === p.lamp, fur = cell(o, L, 0, 6, 2) === q.fur, door = cell(o, L, 0, -12, 4) === 0 && cell(o, L, 0, -10, 4) === 0 && snow.includes(cell(o, L, 0, -12, 9));
    const dome = snow.includes(cell(o, L, 3, 0, 12)) && cell(o, L, 3, 0, 6) === 0, vent = cell(o, L, 0, 0, 12) === 0; return lamp && fur && door && dome && vent || `lamp ${lamp}, fur on the bench ${fur}, tunnel open under its roof ${door}, hollow dome ${dome}, smoke hole ${vent}`; },
  fossil(o, L, p, q) { const bone = [q.bone, q.bone2], n = count(o, L, bone), spine = bone.includes(cell(o, L, 0, 0, 9)), eyes = (cell(o, L, 12, 2, 3) === q.dark) + (cell(o, L, 12, -2, 3) === q.dark), rib = bone.includes(cell(o, L, 3, 1, 8)) || bone.includes(cell(o, L, 3, 1, 7));
    return n >= 150 && spine && eyes === 2 && rib || `${n} bone blocks, spine ${spine}, ${eyes} eye sockets, a rib at the spine ${rib}`; },
  temple(o, L, p, q) { const idol = cell(o, L, 0, 3, 12) === q.gold && cell(o, L, 0, 3, 14) === q.gem, door = cell(o, L, 0, -4, 12) === 0 && cell(o, L, 0, -4, 19) !== 0, room = cell(o, L, 0, 0, 12) === 0 && cell(o, L, 2, 2, 16) === 0;
    let stair = 0; for (let v = -13; v <= -5; v++) if (cell(o, L, 0, v, v + 13) !== 0 && cell(o, L, 0, v, v + 14) === 0 && cell(o, L, 0, v, v + 22) === 0) stair++;
    const comb = cell(o, L, 0, 0, 23) === p.wall[1] && cell(o, L, 1, 0, 23) === 0, tier = cell(o, L, 12, 0, 2) !== 0 && cell(o, L, 12, 0, 3) === 0 && cell(o, L, 9, 0, 5) !== 0;
    return idol && door && room && stair === 9 && comb && tier || `idol ${idol}, doorway ${door}, room ${room}, ${stair} of 9 steps free, roof comb ${comb}, tiers ${tier}`; },
  mhouse(o, L, p, q) { const lamp = cell(o, L, 0, 0, 14) === p.lamp, door = cell(o, L, 0, -5, 4) === 0 && cell(o, L, 0, -5, 10) !== 0, room = cell(o, L, 2, -2, 6) === 0, panes = count(o, L, [q.pane]), cap = count(o, L, [p.capR, p.capB], 9, 22);
    return lamp && door && room && panes === 12 && cap >= 250 || `lamp ${lamp}, doorway ${door}, room ${room}, ${panes} window panes of 12, ${cap} blocks of the cap`; },
  head(o, L, p, q) { const eyes = count(o, L, [q.dark]), stone = [...p.st, p.lich]; let top = 0; for (let h = 0; h < 24; h++) for (let v = -1; v <= 4; v++) if (stone.includes(cell(o, L, 0, v, h))) top = h;
    return eyes === 8 && top >= 19 || `${eyes} blocks in the hollows of the eyes of 8, the head stands ${top + 1} cells tall`; },
  hide(o, L, p, q) { const floor = cell(o, L, 0, 0, 14) === L.B.plank, room = cell(o, L, 0, 0, 15) === 0 && cell(o, L, 2, 2, 22) === 0, roof = cell(o, L, 0, 0, 26) === p.roof, slit = cell(o, L, 0, 4, 19) === 0 && cell(o, L, 0, 4, 16) === q.board;
    let legs = 0; for (const u of [-3, 3]) for (const v of [-3, 3]) if (cell(o, L, u, v, 6) === p.wood && cell(o, L, u, v, 20) === p.wood) legs++; let rungs = 0; for (let h = 1; h < 15; h += 3) if (cell(o, L, 0, -5, h) === p.wood) rungs++;
    return floor && room && roof && slit && legs === 4 && rungs === 5 || `floor ${floor}, room ${room}, roof ${roof}, slit over the parapet ${slit}, ${legs} legs, ${rungs} rungs`; },
  meteor(o, L, p, q) { const lump = count(o, L, [q.met, q.vein], -6, 2), bowl = id(L, o.x + 4, o.y - 1, o.z) === 0 && id(L, o.x - 4, o.y - 2, o.z) === 0 && [q.scor, q.scor2].includes(id(L, o.x + 4, o.y - 4, o.z));
    let rim = 0; for (let i = 0; i < 8; i++) if ([q.scor, q.scor2].includes(id(L, o.x + Math.round(Math.cos(i / 8 * 6.2832) * 9), o.y + 1, o.z + Math.round(Math.sin(i / 8 * 6.2832) * 9)))) rim++;
    return lump >= 20 && bowl && rim === 8 || `${lump} blocks of the stone, open bowl with a scorched floor ${bowl}, the rim stands on ${rim} sides of 8`; },
  logs(o, L, p, q) { const steel = count(o, L, [q.steel]), cuts = count(o, L, [p.cut]), stack = [p.log, p.beam].includes(cell(o, L, 0, 6, 5)) && cell(o, L, 0, 4, 5) === 0 && cell(o, L, 4, 6, 1) === p.cut, horse = cell(o, L, 6, -2, 3) === p.log && cell(o, L, 5, -2, 4) === 0;
    return steel === 4 && cuts >= 20 && stack && horse && o.parts.length >= 5 || `${steel} blocks of steel (axe and saw) of 4, ${cuts} cut faces, stack ${stack}, log on the sawhorse ${horse}, ${o.parts.length} stumps`; },
  peak(o, L, p, q) { let pole = 0; for (let h = 3; h < 13; h++) if (id(L, o.x, o.y + h, o.z) === p.wood) pole++; const top = id(L, o.x, o.y + 13, o.z) === p.red, flags = count(o, L, q.flag, -14, 14), pile = p.cs.includes(id(L, o.x, o.y + 1, o.z));
    return pole === 10 && top && pile && flags >= 12 && o.pg.length >= 2 || `pole ${pole} of 10, pennant ${top}, stones ${pile}, ${flags} flags, ${o.pg.length} strings`; },
  castle(o, L, p, q) { const S = L.B.sand, keep = cell(o, L, 0, 0, 5) === S && cell(o, L, 0, 0, 8) === p.wood, flag = cell(o, L, 1, 0, 9) === p.red, gate = cell(o, L, 0, -4, 0) === 0 && cell(o, L, 2, -4, 1) === S, pail = count(o, L, [q.pail]);
    let tw = 0; for (const u of [-4, 4]) for (const v of [-4, 4]) if (cell(o, L, u, v, 3) === S && cell(o, L, u + 1, v + 1, 4) === S) tw++;
    return keep && flag && gate && tw === 4 && pail >= 4 || `keep ${keep}, flag ${flag}, gate ${gate}, ${tw} towers of 4, ${pail} blocks of the bucket and the spade`; },
};
const EACH = +process.env.EACH || 3;   // how many of a kind are looked at (the nearest to the house first)
for (const k of KINDS) {
  const l = found[k] || []; if (!ok(l.length > 0, `${k}: not one in the ${WORLDS.length} worlds`)) continue;
  let good = 0; const seen = l.sort((a, b) => Math.hypot(a.o.x, a.o.z) - Math.hypot(b.o.x, b.o.z)).slice(0, EACH);
  for (const { o, w, wi } of seen) {
    const L = w.L, p = P(L), q = K[k][3] ? O.pal2(L) : {}, at = `${k} at ${o.x},${o.z} in world ${wi}`;
    const r = CHECK[k](o, L, p, q); if (ok(r === true, `${at}: ${r}`)) good++;
    { const lb = O.label(w.L.T, o.x + o.r + 10, o.z); ok(lb === K[k][0] + ' ' + K[k][1], `${at}: the hint 2 m off its edge says '${lb}'`); }
    // nothing of it floats
    const cx0 = (o.x - o.r - 2) >> 4, cz0 = (o.z - o.r - 2) >> 4, n = Math.max(((o.x + o.r + 2) >> 4) - cx0, ((o.z + o.r + 2) >> 4) - cz0) + 1, D = dense(L, cx0, cz0, n);
    const mine = new Set([...Object.values(p), ...Object.values(q)].flat()), wet = v => L.pal[v] && L.pal[v][0] === W.MAT.water;
    const fl = floating(D, v => v && !wet(v) && L.transp[v] !== 2, wet).filter(c => !c.wet && [...c.ids.keys()].some(v => mine.has(v)));
    ok(!fl.length, () => `${at}: ${fl.length} floating pieces, the first of ${fl[0].cnt} blocks at ${fl[0].at}`);
  }
  console.log(`  ${K[k][0]} ${k}: ${l.length} found, looked at ${seen.length}${good === seen.length ? '' : ' ✗'}`);
}
console.log(`${checks} checks, ${bad} failed`);
if (bad) process.exitCode = 1;
