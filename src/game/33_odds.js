// ---------- odds and ends of the land : twenty kinds of things a walker stumbles on ----------
// Fairy rings, anthills, cairns, stone circles, old wells, ruined cottages, old campfires, hot springs, shipwrecks and torii gates;
// and since ODDS2_GW igloos, the bones of ancient beasts, overgrown pyramids, mushroom houses, stone heads, hunters' high seats,
// meteorite craters, woodcutters' glades, flags on mountain tops and sandcastles.
// One level of the generator: an 80×80 grid, at most one thing per cell, a pure function of the seed and the cell (Odds.cell), so any
// part of the world makes the same things in the same places, and nothing is stored. Where and what: the habitat at the centre of the
// cell (biome, forest, mountains, beach) picks the kind by weight; a thing that needs level ground or a clear glade only takes a place
// that is level and clear, and none stands on a road, in a settlement, at an airport, by the home lot, on a field or under a giant tree.
// The land draws them with the wild things (32_land.js, after the animal homes) and keeps their cells from plants (kp).
const ODD = { G: 80, R: 18 };   // R: the farthest a thing reaches from its centre (the grid looks that far around a column)
// kind → [emoji, name, how far it reaches]
const ODD_KIND = {
  fairy: ['🍄', tr('Ведьмин круг', 'Fairy ring'), 9],
  ants: ['🐜', tr('Муравейник', 'Anthill'), 6],
  cairn: ['🪨', tr('Каменная пирамидка', 'Cairn'), 4],
  henge: ['🗿', tr('Каменный круг', 'Stone circle'), 17],
  well: ['🪣', tr('Старый колодец', 'Old well'), 6],
  ruin: ['🏚️', tr('Развалины дома', 'Ruined cottage'), 17],
  camp: ['🔥', tr('Старое кострище', 'Old campfire'), 8],
  spring: ['♨️', tr('Горячий источник', 'Hot spring'), 10],
  wreck: ['⚓', tr('Остов лодки', 'Shipwreck'), 17],
  torii: ['⛩️', tr('Тории', 'Torii gate'), 10],
  // ten more (ODDS2_GW; the fourth item marks them: they are drawn by Odds.draw2)
  igloo: ['🧊', tr('Иглу', 'Igloo'), 15, 2],
  fossil: ['🦴', tr('Кости древнего ящера', 'Bones of an ancient beast'), 16, 2],
  temple: ['🛕', tr('Заросшая пирамида', 'Overgrown pyramid'), 14, 2],
  mhouse: ['🛖', tr('Грибной домик', 'Mushroom house'), 12, 2],
  head: ['🗿', tr('Каменная голова', 'Stone head'), 9, 2],
  hide: ['🪜', tr('Охотничья вышка', "Hunter's high seat"), 7, 2],
  meteor: ['☄️', tr('Метеоритный кратер', 'Meteorite crater'), 14, 2],
  logs: ['🪓', tr('Делянка лесоруба', "Woodcutter's glade"), 10, 2],
  peak: ['🚩', tr('Вершинный знак', 'Summit flags'), 9, 2],
  castle: ['🏰', tr('Песочный замок', 'Sandcastle'), 10, 2],
};
const ODDS2_GW = 90;   // worlds with the ten more
// how flat the ground must be under a kind (cells between the lowest and the highest of its ring; 2 if not here), and how near a trunk may stand
const ODD_FLAT = { fairy: 4, ants: 4, cairn: 4, wreck: 3, igloo: 3, fossil: 3, temple: 3, head: 4, hide: 3 }, ODD_GLADE = { igloo: 15, temple: 8, mhouse: 12, head: 6, hide: 7, logs: 8 };
const Odds = {
  // things whose reach touches the rectangle (cells x0..x1, z0..z1)
  over(T, x0, z0, x1, z1, out) {
    const G = ODD.G, R = ODD.R;
    for (let gz = Math.floor((z0 - R) / G); gz <= Math.floor((z1 + R) / G); gz++) for (let gx = Math.floor((x0 - R) / G); gx <= Math.floor((x1 + R) / G); gx++) {
      const o = this.cell(T, gx, gz); if (o && o.x + o.r >= x0 && o.x - o.r <= x1 && o.z + o.r >= z0 && o.z - o.r <= z1) out.push(o);
    }
    return out;
  },
  // the thing of a grid cell or null (memoised per land; always worked out at full detail, whatever scale asked first)
  cell(T, gx, gz) {
    const M = T._odc || (T._odc = new Map()), key = (gx + 32768) * 65536 + (gz + 32768); let o = M.get(key); if (o !== undefined) return o;
    const q = T.q; T.q = 0; o = this.make(T, gx, gz); T.q = q;
    if (M.size > 20000) M.clear(); M.set(key, o); return o;
  },
  make(T, gx, gz) {
    const G = ODD.G, s = T.s, H = k => hash2(gx, gz, s + 900 + k), N2 = T.gw >= ODDS2_GW;
    if (N2) { const o = this.summit(T, gx, gz, H); if (o) return o; }   // the top of a mountain takes its cell first
    if (H(0) > .34) return null;
    const x = Math.floor((gx + .2 + H(1) * .6) * G), z = Math.floor((gz + .2 + H(2) * .6) * G);
    if (x > -70 && z > ROAD.side0 - 60 && x < T.lx + 70 && z < T.lz + 70) return null;                   // not by the home lot
    if (z > ROAD.side0 - 40 && z < SLOT + 40) return null;                                               // nor on the home street and its row of lots
    const h = T.at(x, z); if (T.flat > 0 || T.pool || T.lf > 1 || T.rk || T.rd || T.deck(x, z, 20)) return null;
    const b = T.b, m = T.m, f = T.f, sand = T.sand, y = Math.floor(h), r = H(3);
    if (h < WL + (sand ? .5 : 2)) return null;
    if (T.gw >= PEN_GW && T.penNear(x, z, 14)) return null;                                             // nor in a pen or on its pasture (79_pen.js)
    // what may stand here, by weight
    const L = [], add = (k, w) => { if (w > 0) L.push([k, w]); };
    const mild = b === 0 || b === 4 || b === 5, wood = f > .45;
    if (sand) { add('wreck', 3); add('camp', b === 1 ? 0 : 1); if (N2) add('castle', b === 1 ? 0 : 3.5); }
    else if (m > .32) { if (r > .45) return null; add('cairn', 2); add('spring', b === 1 ? 2 : 1); add('henge', .3); }   // the mountains: fewer, a cairn on a pass more often than not
    else {
      add('fairy', b === 8 ? 5 : mild && f > .2 ? 2.2 : 0);
      add('ants', (b === 0 || b === 4 || b === 1) && wood ? 3 : 0);
      add('cairn', b === 1 || b === 2 || b === 6 ? 1.2 : 0);
      add('henge', (b === 0 || b === 1 || b === 4 || b === 6) && !wood ? .7 : 0);
      add('well', (b === 0 || b === 4 || b === 6 || b === 2 || b === 5) && !wood ? 1.6 : 0);
      add('ruin', b !== 3 && b !== 7 && b !== 8 ? 1 : 0);
      add('camp', b !== 2 && b !== 7 && f > .25 ? 1.8 : 0);
      add('spring', b === 1 ? 2 : 0);
      add('torii', b === 5 ? 4 : 0);
      if (N2) {
        add('igloo', b === 1 && f < .5 ? 4 : 0);
        add('fossil', b === 2 ? 1.6 : b === 6 ? 1.2 : 0);
        add('temple', b === 3 ? 3 : 0);
        add('mhouse', b === 8 ? 4 : 0);
        add('head', b === 7 ? 3 : b === 3 ? .8 : 0);
        add('hide', (b === 0 || b === 4 || b === 1) && f > .15 && f < .7 ? 2.6 : 0);
        add('meteor', (b === 0 || b === 2 || b === 6 || b === 1) && f < .3 ? .5 : 0);
        add('logs', (b === 0 || b === 4 || b === 1 || b === 5) && wood ? 1.8 : 0);
      }
    }
    if (!L.length) return null;
    let t = 0; for (const e of L) t += e[1]; let u = r * t, kind = L[0][0]; for (const e of L) { u -= e[1]; if (u <= 0) { kind = e[0]; break; } }
    if (kind === 'head' && H(11) > .45) return null;   // (a swamp has nothing else to find: not a head in every clearing)
    const R0 = ODD_KIND[kind][2], d = Math.floor(H(4) * 4);
    // the ground under it: things that hold water or stand on posts need it level; nothing on a field, a road, in a town, at an airport
    const flatN = ODD_FLAT[kind] || 2;
    let lo = y, hi = y;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, rr = i & 1 ? R0 * .55 : R0, px = Math.round(x + Math.cos(a) * rr), pz = Math.round(z + Math.sin(a) * rr), ph = Math.floor(T.at(px, pz));
      if (T.flat > 0 || T.pool || T.rd || T.lf > 1 || T.crop(px, pz, T.b, T.m, T.f)) return null;   // all of it off roads and fields
      if (ph < WL + 1) { if (kind === 'wreck' && T.sea || kind === 'castle' && !(i & 1)) continue; return null; }   // a wreck lies at the edge of the sea (and the water may come up to the moat of a sandcastle), the rest on dry land
      if (ph < lo) lo = ph; if (ph > hi) hi = ph;
    }
    if (hi - lo > flatN) return null;
    if (T.crop(x, z, b, m, f)) return null;
    if (typeof Roads !== 'undefined' && Roads.on && Roads.on(T, x + .5, z + .5, R0 + 4)) return null;
    if (typeof Settle !== 'undefined' && Settle.on) { const st = Settle.at(T, x, z); if (st && Math.hypot(x - st.x, z - st.z) < st.R + R0 + 30) return null; }
    if (typeof Air !== 'undefined' && (Air.at(T, x - R0, z - R0) || Air.at(T, x + R0, z + R0))) return null;
    for (const l of T.lairs0(x - R0, z - R0, x + R0, z + R0, [])) if (Math.hypot(l.x - x, l.z - z) < R0 + 14) return null;   // not on an animal's home
    for (const g of T.giants(x - R0, z - R0, x + R0, z + R0, [])) if (Math.hypot(g.x - x, g.z - z) < (g.r || 20) + R0) return null;
    if (kind !== 'fairy' && kind !== 'ants') {   // trunks of ordinary trees keep out of what is built (a glade)
      const gl = ODD_GLADE[kind] || R0 + 3;   // (a kind that lives among the trees asks for a smaller glade than its reach)
      for (let tz = Math.floor((z - R0 - 3) / 30); tz <= Math.floor((z + R0 + 3) / 30); tz++) for (let tx = Math.floor((x - R0 - 3) / 30); tx <= Math.floor((x + R0 + 3) / 30); tx++) {
        const e = T.small(tx, tz); if (e && Math.hypot(e.x - x, e.z - z) < gl + (e.R || 0) * .5) return null;   // nor under a big crown
      }
    }
    if (kind === 'wreck') {   // a wreck lies on a sea beach: the sea is near
      let sea = false; for (let i = 0; i < 16 && !sea; i++) { const a = i / 16 * TAU; T.at(x + Math.cos(a) * 34, z + Math.sin(a) * 34); if (T.sea) sea = true; }
      if (!sea) return null;
    }
    const o = { kind, x, z, y: kind === 'spring' || kind === 'well' ? lo : y, r: R0, d, b, seed: (gx * 2654435761) ^ (gz * 40503) ^ s, v: H(5), parts: null };
    this.shape(o, H);
    return o;
  },
  // the parts of a thing, laid out once (positions relative to the centre, in the frame turned by d)
  shape(o, H) {
    const k = o.kind, v = o.v, P = o.parts = [];
    if (k === 'fairy') { const rr = 4.5 + v * 2.5, n = 11 + Math.floor(H(6) * 5); o.rr = rr; for (let i = 0; i < n; i++) { const a = (i + H(10 + i) * .45) / n * TAU, q = rr + (H(30 + i) - .5) * .9; P.push([Math.round(Math.cos(a) * q), Math.round(Math.sin(a) * q), 1 + (H(50 + i) < .3 ? 1 : 0), H(70 + i) < .75 ? 0 : 1]); } }
    else if (k === 'henge') { const rr = 10 + v * 4, n = 10 + Math.floor(H(6) * 4); o.rr = rr;
      for (let i = 0; i < n; i++) { const a = i / n * TAU + H(7) * TAU, hh = 9 + Math.floor(H(10 + i) * 4), down = H(30 + i) < .18; P.push([Math.round(Math.cos(a) * rr), Math.round(Math.sin(a) * rr), down ? 0 : hh, a, down ? 1 : 0]); }
      o.lint = []; for (let i = 0; i + 1 < n; i += 3) { const A = P[i], B = P[i + 1]; if (A[4] || B[4]) continue; const hh = Math.min(A[2], B[2]); A[2] = B[2] = hh; o.lint.push([A[0], A[1], B[0], B[1], hh]); } }
    else if (k === 'ruin') { o.w = 10 + Math.floor(v * 4); o.l = 7 + Math.floor(H(6) * 3); o.gap = H(7) < .5 ? 1 : -1; }
    else if (k === 'camp') { for (let i = 0; i < 3; i++) { const a = (i / 3 + H(10 + i) * .15) * TAU + H(6) * TAU; P.push([Math.cos(a) * 5.5, Math.sin(a) * 5.5, a + Math.PI / 2]); } }
    else if (k === 'spring') o.rr = 3.6 + v * 2;
    else if (k === 'wreck') { o.len = 12 + Math.floor(v * 4); o.wd = 4.5 + H(6) * 1.2; o.tilt = H(7) < .5 ? 1 : -1; }
    else if (k === 'cairn') o.n = 7 + Math.floor(v * 4);
    else this.shape2(o, H);
  },
  // block ids of the odds (asked for lazily: the order of the palette is part of the saves)
  pal(L) {
    if (L._odp) return L._odp; const b = (m, c) => L.bid(m, c);
    return L._odp = { ring: b(MAT.grass, '#3f8a34'), stem: b(MAT.plain, '#efe6d0'), capR: b(MAT.plain, '#d8352f'), capB: b(MAT.plain, '#b07a45'),
      ant: b(MAT.dirt, '#8a5a2e'), ant2: b(MAT.dirt, '#6b4424'), antD: b(MAT.plain, '#1a120c'),
      st: [b(MAT.stone, '#8e8a82'), b(MAT.stone, '#a19c92'), b(MAT.stone, '#77736c')], cs: [b(MAT.stone, '#c2baa8'), b(MAT.stone, '#d8d0bf'), b(MAT.stone, '#a9a090')], lich: b(MAT.stone, '#8a9a6e'), moss: b(MAT.grass, '#4f7d38'),
      wood: b(MAT.wood, '#6e4a2e'), roof: b(MAT.wood, '#5a3b24'), rope: b(MAT.plain, '#c9b07a'), buck: b(MAT.metal, '#6a6a70'), well: b(MAT.water, '#3a7fa8'),
      wall: [b(MAT.stone, '#948d80'), b(MAT.stone, '#a8a194'), b(MAT.stone, '#7f786c')], beam: b(MAT.wood, '#4a3a2c'),
      ash: b(MAT.sand, '#5d5754'), coal: b(MAT.wood, '#2a211c'), ember: b(MAT.flame, '#ff6a1e'), log: b(MAT.wood, '#6b4a30'), cut: b(MAT.wood, '#c9a46a'),
      hot: b(MAT.water, '#5ccfc2'), crust: b(MAT.stone, '#d6a04a'), crust2: b(MAT.stone, '#e8dcb8'), wet: b(MAT.stone, '#4e5a50'),
      hull: b(MAT.wood, '#c2b49a'), hull2: b(MAT.wood, '#a08f74'), weed: b(MAT.leaves, '#3d6b44'),
      red: b(MAT.plain, '#c8281e'), blk: b(MAT.plain, '#1f1b1b'), slab: b(MAT.stone, '#b8b2a6'), lamp: b(MAT.glow, '#ffd88a') };
  },
  // draw a thing into a column (X0..X1, Z0..Z1): put(x, y, z, id, soft), gh(x, z) — the first free cell over the ground, kp(x, z, y) — keep the cell up to y
  draw(L, o, X0, Z0, X1, Z1, put, gh, kp) {
    if (ODD_KIND[o.kind][3]) return this.draw2(L, o, X0, Z0, X1, Z1, put, gh, kp);
    const P = this.pal(L), k = o.kind, R = o.r, dc = [1, 0, -1, 0][o.d], ds = [0, 1, 0, -1][o.d], y0 = o.y, sd = o.seed;
    const kept = [], keep = (x, z, y) => { if (kp) kept.push(x, z, y); };   // applied when it is all drawn: a kept cell refuses wild blocks, its own too
    const clr = k === 'fairy' ? 0 : k === 'ants' || k === 'cairn' ? 2 : R - 2;   // the ground cleared of bushes and flowers around it
    for (let z = Math.max(Z0, o.z - R); z <= Math.min(Z1, o.z + R); z++) for (let x = Math.max(X0, o.x - R); x <= Math.min(X1, o.x + R); x++) {
      const dx = x - o.x, dz = z - o.z, u = dx * dc + dz * ds, v = dz * dc - dx * ds, d = Math.hypot(dx, dz), g = gh(x, z), n = hash2(x, z, sd);
      const fill = (a, b, id) => { for (let Y = a; Y < b; Y++) put(x, Y, z, id); };
      if (k === 'fairy') {
        if (Math.abs(d - o.rr) < .8 && n < .8) put(x, g - 1, z, P.ring);
        for (const m of o.parts) if (m[0] === dx && m[1] === dz) { fill(g, g + m[2], P.stem); put(x, g + m[2], z, m[3] ? P.capB : P.capR); }
      }
      else if (k === 'ants') {
        const q = 1 - d / 4.6; if (q <= 0) continue; const t = y0 + Math.round(5.2 * Math.pow(q, .9));
        for (let Y = Math.min(g, y0); Y < t; Y++) put(x, Y, z, hash2(x + Y * 31, z, sd) < .22 ? P.ant2 : P.ant);
        if (n < .12) put(x, t, z, P.antD, true); keep(x, z, t + 2);
      }
      else if (k === 'cairn') {
        for (let i = 0; i < o.n; i++) {   // flat stones piled up, each a little smaller and a little off the one under it
          const rr = i < 2 ? 2.8 - i * .3 : Math.max(.7, 2.5 - i * .22), ox = Math.round((hash2(i, 1, sd) - .5) * 1.2 * Math.min(i, 2) / 2), oz = Math.round((hash2(i, 2, sd) - .5) * 1.2 * Math.min(i, 2) / 2);
          if (Math.hypot(dx - ox, dz - oz) < rr) { const Y = y0 + i; if (i === 0) fill(Math.min(g, y0), y0 + 1, P.cs[0]); else put(x, Y, z, P.cs[(i + (n < .5 ? 1 : 0)) % 3]); }
        }
        if (d < 3) keep(x, z, y0 + o.n + 1);
      }
      else if (k === 'henge') {
        for (const s of o.parts) {
          if (!s[4]) {   // a standing stone: 2 × 3 cells across the ring, tapering at the top
            const ca = Math.cos(s[3]), sa = Math.sin(s[3]), a = Math.round((dx - s[0]) * ca + (dz - s[1]) * sa), t = Math.round(-(dx - s[0]) * sa + (dz - s[1]) * ca);
            if (a >= 0 && a <= 1 && t >= -1 && t <= 1) { const top = y0 + s[2] - (Math.abs(t) === 1 && n < .6 ? 1 : 0); fill(Math.min(g, y0) - 1, top, P.st[(s[2] + a) % 3]); if (n < .35) put(x, top - 1, z, P.lich); keep(x, z, top + 2); }
          } else {         // a fallen one lies along the ring
            const ca = Math.cos(s[3] + Math.PI / 2), sa = Math.sin(s[3] + Math.PI / 2), a = (dx - s[0]) * ca + (dz - s[1]) * sa, t = -(dx - s[0]) * sa + (dz - s[1]) * ca;
            if (a >= -1 && a <= 9 && Math.abs(t) <= 1.2) { fill(Math.min(g, y0), y0 + 2, P.st[1]); if (n < .4) put(x, y0 + 2, z, P.moss, true); keep(x, z, y0 + 3); }
          }
        }
        for (const l of o.lint) {   // lintels lie across the tops of two standing stones
          const ex = l[2] - l[0], ez = l[3] - l[1], L2 = ex * ex + ez * ez, w = Math.max(0, Math.min(1, ((dx - l[0]) * ex + (dz - l[1]) * ez) / L2)), px = l[0] + ex * w, pz = l[1] + ez * w;
          if (Math.hypot(dx - px, dz - pz) < 1.3) { fill(y0 + l[4], y0 + l[4] + 2, P.st[2]); keep(x, z, y0 + l[4] + 3); }
        }
        if (Math.abs(u) <= 2 && Math.abs(v) <= 1) { fill(Math.min(g, y0), y0 + 2, P.slab); keep(x, z, y0 + 3); }   // the altar stone
      }
      else if (k === 'well') {
        if (d < 1.7) { fill(y0 - 9, y0 - 2, P.well); fill(y0 - 2, Math.max(g, y0 + 3), 0); put(x, y0 - 10, z, P.st[2]); }
        else if (d < 3) { fill(Math.min(g, y0) - 9, y0 + 3, P.st[(n * 3) | 0]); if (n < .2) put(x, y0 + 3, z, P.moss); }
        if (Math.abs(u) === 3 && v === 0) fill(Math.min(g, y0), y0 + 10, P.wood);         // two posts on the rim
        if (Math.abs(u) <= 3 && v === 0) put(x, y0 + 8, z, P.wood);                       // the windlass
        if (Math.abs(u) <= 4 && Math.abs(v) <= 2) fill(y0 + 10, y0 + 11 + (2 - Math.abs(v)), P.roof);   // a little gable roof
        if (u === 0 && v === 0) { fill(y0 + 5, y0 + 8, P.rope); put(x, y0 + 4, z, P.buck); }        // the rope and the bucket
        if (d < 4) keep(x, z, y0 + 13);
      }
      else if (k === 'ruin') {
        const W = o.w, D = o.l, au = Math.abs(u), av = Math.abs(v);
        if (au > W || av > D) continue;
        const edge = au >= W - 1 || av >= D - 1;
        if (edge) {
          const p = av >= D - 1 ? u + W * (v > 0 ? 3 : 1) : v + D * (u > 0 ? 2 : 4);   // a place along the walls
          let hh = Math.round(2 + 11 * vnoise(p / 6, 3.3, sd & 0xffff) * vnoise(p / 17, 1.7, (sd >> 8) & 0xffff) * 1.6);
          if (u * o.gap >= W - 1 && av < D - 1) hh = Math.max(hh, 9 + Math.round((D - av) * .9));   // the gable end stands highest
          if (v === -(D - 1) || v === -D) { if (au <= 2) hh = 0; }                         // the doorway
          if (hh > 0) {
            let top = y0 + hh; fill(Math.min(g, y0) - 1, top, P.wall[(n * 3) | 0]);
            if (av >= D - 1 && (au % 6 === 3 || au % 6 === 4) && au < W - 2) {   // windows; since ODDS2_GW only where the wall beside holds what is left over the opening
              const un = u + (u > 0 ? 1 : -1) * (au % 6 === 3 ? -1 : 1), pn = un + W * (v > 0 ? 3 : 1);
              const hn = v < 0 && Math.abs(un) <= 2 ? 0 : Math.round(2 + 11 * vnoise(pn / 6, 3.3, sd & 0xffff) * vnoise(pn / 17, 1.7, (sd >> 8) & 0xffff) * 1.6);
              if (L.T.gw < ODDS2_GW || hn > Math.min(7, hh - 1)) for (let Y = y0 + 4; Y < y0 + 7 && Y < top - 1; Y++) put(x, Y, z, 0);
            }
            if (n < .45) put(x, top, z, P.moss);
            keep(x, z, top + 2);
          }
        } else {
          if (u * o.gap <= -(W - 4) && av <= 1) { fill(Math.min(g, y0), y0 + 13, P.wall[2]); keep(x, z, y0 + 15); }   // the chimney stack of the hearth
          else if (n < .08) put(x, g, z, P.wall[((n * 40) | 0) % 3], true);                  // rubble
          else if (v === 1 && au < W - 4 && u * o.gap > -2) put(x, g, z, P.beam, true);  // a fallen beam
        }
      }
      else if (k === 'camp') {
        if (d < 1.6) { put(x, g - 1, z, P.ash); if (d < 1) put(x, g, z, P.ember); else if ((dx + dz) & 1) put(x, g, z, P.coal); keep(x, z, g + 3); }
        else if (d < 2.7) { if (n < .75) put(x, g, z, P.st[(n * 4 | 0) % 3]); keep(x, z, g + 2); }
        for (const s of o.parts) {   // logs to sit on around the fire
          const ca = Math.cos(s[2]), sa = Math.sin(s[2]), a = (dx - s[0]) * ca + (dz - s[1]) * sa, t = -(dx - s[0]) * sa + (dz - s[1]) * ca;
          if (Math.abs(a) <= 2.5 && Math.abs(t) <= .9) { fill(Math.min(g, y0), y0 + 2, Math.abs(a) > 2 ? P.cut : P.log); keep(x, z, y0 + 3); }
        }
      }
      else if (k === 'spring') {
        const rr = o.rr;
        if (d < rr) { put(x, y0 - 4, z, P.crust); fill(y0 - 3, y0, P.hot); fill(y0, Math.max(g, y0 + 1), 0); keep(x, z, y0 + 3); }
        else if (d < rr + 1.4) { fill(Math.min(g, y0) - 4, y0, n < .5 ? P.crust : P.crust2); if (n < .45) put(x, y0, z, P.st[(n * 6 | 0) % 3]); else if (g > y0) fill(y0, g, 0); keep(x, z, y0 + 2); }
        else if (d < rr + 3.5) { put(x, g - 1, z, n < .5 ? P.wet : P.crust2); if (n < .1) put(x, g, z, P.st[0], true); }
      }
      else if (k === 'wreck') {   // a wooden boat half sunk in the sand, heeled over: shell planks with gaps, ribs, the stem post, a broken mast
        const Lh = o.len, Wd = o.wd, au = Math.abs(u), av = Math.abs(v), t = o.tilt;
        if (au > Lh + 2 || av > Wd + 1) {
          if (u === 2 && v * t > Wd + 2 && v * t <= Wd + 12) { put(x, g, z, P.hull2); keep(x, z, g + 2); }   // the rest of the mast lies on the sand
          continue;
        }
        const e = au / (Lh + .5), half = Wd * Math.sqrt(Math.max(0, 1 - Math.pow(e, u > 0 ? 2 : 4)));
        const gun = y0 + 5 + Math.round(2.5 * e * e) + Math.round(t * v / Wd * 1.5);   // the gunwale: higher at both ends (sheer), lower on the side it heels to
        if (u >= Lh && u <= Lh + 1 && v === 0) { fill(Math.min(g, y0) - 2, gun + 3 - (u - Lh), P.hull2); keep(x, z, gun + 5); continue; }   // the stem post
        if (av > half + .5) continue;
        const bot = y0 - 2 + Math.round(av * av / (Wd * Wd) * 3), rib = (u & 3) === 0 && au < Lh - 1;
        if (av >= half - .8) {   // the shell
          const gone = !rib && n < .28 && au < Lh - 2, top = rib ? gun + 1 : gone ? Math.max(bot + 1, y0 + Math.round(n * 8)) : gun;
          for (let Y = bot; Y < top; Y++) put(x, Y, z, Y <= y0 && hash2(x, Y, sd) < .25 ? P.weed : (Y + (rib ? 1 : 0)) & 1 ? P.hull : P.hull2);
          keep(x, z, top + 2);
        } else {
          put(x, Math.max(bot, y0 - 2), z, P.hull2);                                        // the bottom boards
          if (g < y0 - 1) fill(g, y0 - 1, L.B.sand);                                      // sand drifted in
          if (rib) put(x, gun - 1, z, P.hull2);                                            // a thwart across
          if (u === 0 && v === 0) fill(y0 - 1, y0 + 7, P.hull2);                           // the stump of the mast
          keep(x, z, gun + 2);
        }
      }
      else if (k === 'torii') {
        const au = Math.abs(u), av = Math.abs(v);
        if (au === 4 && av === 0) { fill(Math.min(g, y0) - 1, y0 + 13, P.red); put(x, Math.min(g, y0) - 1, z, P.blk); }   // the posts
        if (au <= 6 && av === 0) put(x, y0 + 10, z, P.red);                                  // nuki: the tie beam
        if (au === 0 && av === 0) put(x, y0 + 11, z, P.red);                                 // the strut between the beams
        if (au <= 7 && av === 0) { put(x, y0 + 12, z, P.red); put(x, y0 + 13, z, P.blk); if (au >= 6) put(x, y0 + 14, z, P.blk); }   // kasagi: the top beam, ends turned up
        if (au <= 1 && av <= 9) put(x, g - 1, z, P.slab);   // the stone path through the gate
        if (au === 4 && av === 6) { fill(Math.min(g, y0), y0 + 3, P.slab); put(x, y0 + 3, z, P.lamp); put(x, y0 + 4, z, P.slab); }   // a pair of stone lanterns
        if (au <= 8 && av <= 9) keep(x, z, au <= 7 && av <= 1 ? y0 + 16 : g + 2);
      }
    }
    for (let i = 0; i < kept.length; i += 3) kp(kept[i], kept[i + 1], kept[i + 2]);
    if (kp && clr) for (let z = Math.max(Z0, o.z - clr - 4); z <= Math.min(Z1, o.z + clr + 4); z++) for (let x = Math.max(X0, o.x - clr - 4); x <= Math.min(X1, o.x + clr + 4); x++) { const e = Math.hypot(x - o.x, z - o.z); if (e <= clr + 4) kp(x, z, gh(x, z) + (e <= clr + 1 ? 14 : 1)); }   // no bushes in it, no flowers around it (after it is drawn: kept cells refuse wild blocks)
  },
  // --- ten more (ODDS2_GW) ---
  // the summit of a mountain inside the grid cell, or null: a climb from the middle of the cell (steps of 5, then of 1) to a point that
  // every side falls away from; a top by the edge of the cell is its neighbour's, so a summit has one owner and its flags stay in the cell
  summit(T, gx, gz, H) {
    const G = ODD.G, x0 = gx * G, z0 = gz * G; let x = x0 + G / 2, z = z0 + G / 2, h = T.at(x, z);
    if (T.m <= .32 || T.sand || h < WL + 12 || H(8) > .6) return null;
    for (let st = 5; st > 0; st -= 4) for (let i = 0; i < 14; i++) {
      let bx = x, bz = z, bh = h;
      for (let a = 0; a < 8; a++) { const px = x + [1, 1, 0, -1, -1, -1, 0, 1][a] * st, pz = z + [0, 1, 1, 1, 0, -1, -1, -1][a] * st, ph = T.at(px, pz); if (ph > bh) { bh = ph; bx = px; bz = pz; } }
      if (bh <= h) break; x = bx; z = bz; h = bh;
      if (x < x0 + 10 || z < z0 + 10 || x >= x0 + G - 10 || z >= z0 + G - 10) return null;
    }
    if (x > -70 && z > ROAD.side0 - 60 && x < T.lx + 70 && z < T.lz + 70) return null;
    if (z > ROAD.side0 - 40 && z < SLOT + 40) return null;
    h = T.at(x, z); if (T.m <= .32 || T.flat > 0 || T.pool || T.lf > 1 || T.rd || T.deck(x, z, 20)) return null;
    const y = Math.floor(h), b = T.b;
    for (let i = 0; i < 16; i++) {   // the land falls away on every side, near and farther off
      const a = (i >> 1) / 8 * TAU, rr = i & 1 ? 26 : 11, ph = T.at(Math.round(x + Math.cos(a) * rr), Math.round(z + Math.sin(a) * rr));
      if (T.flat > 0 || T.rd || ph > h - (i & 1 ? 9 : 2)) return null;
    }
    if (typeof Roads !== 'undefined' && Roads.on && Roads.on(T, x + .5, z + .5, 14)) return null;
    if (typeof Settle !== 'undefined' && Settle.on) { const st = Settle.at(T, x, z); if (st && Math.hypot(x - st.x, z - st.z) < st.R + 40) return null; }
    if (typeof Air !== 'undefined' && (Air.at(T, x - 9, z - 9) || Air.at(T, x + 9, z + 9))) return null;
    if (T.lifts && T.gw >= SKI_GW && T.lifts(x - 30, z - 30, x + 30, z + 30, []).length) return null;   // not at the top station of a chairlift
    for (const l of T.lairs0(x - 9, z - 9, x + 9, z + 9, [])) if (Math.hypot(l.x - x, l.z - z) < 24) return null;
    const pg = [], a0 = H(9) * TAU;   // the pegs the strings of flags run down to
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i + (H(12 + i) - .5) * .3) / 3 * TAU, px = Math.round(Math.cos(a) * 8), pz = Math.round(Math.sin(a) * 8), py = Math.floor(T.at(x + px, z + pz)) - y;
      if (py <= 0 && py >= -12) pg.push([px, pz, py]);
    }
    if (pg.length < 2) return null;
    const o = { kind: 'peak', x, z, y, r: ODD_KIND.peak[2], d: 0, b, seed: (gx * 2654435761) ^ (gz * 40503) ^ T.s, v: H(5), parts: null, pg };
    this.shape(o, H);
    return o;
  },
  // block ids of the ten more (their own lazy set: the palette of a land that has none of them stays as it was)
  pal2(L) {
    if (L._odq) return L._odq; const b = (m, c) => L.bid(m, c);
    return L._odq = { ice: b(MAT.plain, '#e3edf5'), ice2: b(MAT.plain, '#c9d9e8'), fur: b(MAT.fabric, '#7a5a3c'),
      bone: b(MAT.plain, '#ebe4d0'), bone2: b(MAT.plain, '#d5cab0'), dark: b(MAT.plain, '#231d1a'),
      mossy: b(MAT.stone, '#6f8458'), vine: b(MAT.leaves, '#2f6a35'), gold: b(MAT.metal, '#d9a441'), gem: b(MAT.glow, '#58e0b0'),
      gill: b(MAT.plain, '#f3e3c2'), pane: b(MAT.glow, '#ffe2a0'), board: b(MAT.wood, '#8a6a44'),
      scor: b(MAT.dirt, '#3a302b'), scor2: b(MAT.dirt, '#5a4a3e'), met: b(MAT.metal, '#2b2630'), vein: b(MAT.glow, '#7dffb0'),
      dust: b(MAT.sand, '#dcc48e'), steel: b(MAT.metal, '#aab0b8'),
      flag: [b(MAT.fabric, '#2f6fd0'), b(MAT.fabric, '#f4f4f0'), b(MAT.fabric, '#d8352f'), b(MAT.fabric, '#3aa655'), b(MAT.fabric, '#f2c230')],
      wsand: b(MAT.sand, '#c4ad76'), pail: b(MAT.plain, '#e2483c'), pailY: b(MAT.plain, '#f2c230') };
  },
  // the parts of the ten more
  shape2(o, H) {
    const k = o.kind, P = o.parts = [];
    if (k === 'logs') {   // stumps: the one the felled trunk came off, the chopping block, and three to five more around
      P.push([4, -8, 2], [0, -3, 3]);
      const S = [[-8, -3], [-7, 2], [7, 3], [-3, 0], [-8, 7], [8, 7]], n = 3 + Math.floor(H(6) * 3), i0 = Math.floor(H(7) * 6);
      for (let i = 0; i < n; i++) { const s = S[(i0 + i) % 6]; P.push([s[0] + (H(20 + i) < .5 ? 0 : 1), s[1] - (H(30 + i) < .5 ? 0 : 1), 2 + Math.floor(H(40 + i) * 2)]); }
    }
    else if (k === 'peak') {   // strings of flags from the top of the pole to the pegs: 6-connected lines (one axis a step), two cells of three a flag
      const M = o.fl = new Map(), add = (X, Y, Z, c) => { const key = (X + 32) * 64 + Z + 32; let a = M.get(key); if (!a) M.set(key, a = []); for (let i = 0; i < a.length; i += 2) if (a[i] === Y) return; a.push(Y, c); };
            for (const p of o.pg) {
        const t = [p[0], p[2] - 12, p[1]], n = [Math.abs(t[0]), Math.abs(t[1]), Math.abs(t[2])], c = [0, 0, 0], N = n[0] + n[1] + n[2], cells = [];
        for (let s = 0; s < N; s++) { let bi = -1, bv = 2; for (let i = 0; i < 3; i++) if (c[i] < n[i]) { const q = (c[i] + .5) / n[i]; if (q < bv) { bv = q; bi = i; } } c[bi]++; cells.push([Math.sign(t[0]) * c[0], 12 + Math.sign(t[1]) * c[1], Math.sign(t[2]) * c[2]]); }
        for (let j = 0; j < cells.length; j++) { const q = cells[j]; add(q[0], q[1], q[2], j % 3 === 2 || j < 2 ? 0 : 1 + ((j / 3 | 0) % 5)); }
      }

    }
  },
  // draw one of the ten more into a column (as draw)
  draw2(L, o, X0, Z0, X1, Z1, put, gh, kp) {
    const P = this.pal(L), Q = this.pal2(L), B = L.B, k = o.kind, R = o.r, dc = [1, 0, -1, 0][o.d], ds = [0, 1, 0, -1][o.d], y0 = o.y, sd = o.seed;
    const kept = [], clr = k === 'igloo' || k === 'meteor' || k === 'logs' || k === 'castle' ? R - 2 : k === 'mhouse' ? 7 : k === 'peak' ? 3 : 0;
    for (let z = Math.max(Z0, o.z - R); z <= Math.min(Z1, o.z + R); z++) for (let x = Math.max(X0, o.x - R); x <= Math.min(X1, o.x + R); x++) {
      const dx = x - o.x, dz = z - o.z, u = dx * dc + dz * ds, v = dz * dc - dx * ds, au = Math.abs(u), av = Math.abs(v), d = Math.hypot(dx, dz), g = gh(x, z), n = hash2(x, z, sd), base = Math.min(g, y0) - 1;
      let tp = -99;   // the top of what stands in this column (over y0): the column is kept from wild blocks up to it
      const pt = (h, id, soft) => { put(x, y0 + h, z, id, soft); if (id && h >= tp) tp = h + 1; };
      const fill = (a, b, id) => { for (let h = a; h < b; h++) pt(h, id); }, root = id => { for (let Y = base; Y < y0; Y++) put(x, Y, z, id); };
      const air = (a, b) => { for (let h = a; h < b; h++) put(x, y0 + h, z, 0); if (b > tp) tp = b; };
      if (k === 'igloo') {   // a dome of snow blocks with an entrance tunnel, a sleeping bench with a fur and a lamp inside
        const out = h => d * d / 132 + h * h / 182 < 1, inn = h => d * d / 106 + h * h / 149 < 1, tun = v <= -8 && v >= -15 && au <= 2;
        const brick = h => { const row = h >> 1, t = (Math.atan2(dz, dx) / TAU + 1) * 18 + (row & 1) * .5; return (row + Math.floor(t)) & 1 ? B.snow : (h & 1) === 0 && t - Math.floor(t) < .5 ? Q.ice2 : Q.ice; };
        if (d < 11.5 || tun) { root(Q.ice); pt(-1, Q.ice); if (g > y0) air(0, Math.min(g - y0, 13)); }   // a floor of trodden snow
        if (d < 11.5) for (let h = 0; h < 15 && out(h); h++) {
          if (inn(h)) continue;
          if (v < 0 && au <= 1 && h < 9) continue;    // the way in through the wall
          if (d < 1 && h > 10) continue;              // the smoke hole
          pt(h, brick(h));
        }
        if (tun) for (let h = 0; h < 11; h++) if (!inn(h) && (au === 2 ? h < 10 : h >= 9) && !(d < 11.5 && out(h))) pt(h, brick(h + 1));
        if (inn(2) && au <= 5 && v >= 4 && v <= 8) { fill(0, 2, Q.ice); pt(2, Q.fur); }        // the bench with the fur
        if (u === -7 && v === 0) { fill(0, 2, Q.ice); pt(2, P.lamp); }                           // the lamp on its block
        if (u >= 5 && u <= 6 && v >= -14 && v <= -13) fill(0, 2 - (u === 6 && v === -14 ? 1 : 0), B.snow);   // spare blocks by the door
        if (d < 12.5 || tun) tp = Math.max(tp, 15);
      }
      else if (k === 'fossil') {   // the skeleton of a beast lying on its belly: the spine over a cage of ribs, the tail on the sand, the skull
        const bn = h => { if (h <= 0) root(Q.bone2); pt(h, hash2(x + h * 7, z, sd + 3) < .3 ? Q.bone2 : Q.bone); };
        const sp = au <= 7 ? 9 - u * u / 49 * 1.5 : 8 - (au - 7) * 1.5;
        if (au <= 7) {
          if (v === 0) { const t = Math.round(sp); bn(t - 1); bn(t); if ((u & 1) === 0) bn(t + 1); }   // the spine and its spikes
          if (u % 3 === 0 && av > 0) {   // a rib: an arch from the spine down to the ground; some have lost their middle
            const W = 8 - au * .3, Hr = sp - .5, broke = hash2(u, v > 0 ? 1 : 2, sd) < .32;
            for (let h = 0; h <= Hr; h++) { const e = Math.hypot(v / W, h / Hr); if (e <= 1 && e > 1 - 1.7 / W && !(broke && h >= 3 && h < 6)) bn(h); }
          }
        }
        else if (u < -7) {   // the tail comes down and curls aside on the ground
          const t = Math.round(sp), sh = u < -11 ? Math.round((-u - 11) * (-u - 11) * .2) * (o.v < .5 ? 1 : -1) : 0;
          if (v === sh && u >= -15) { if (t >= 1) for (let h = Math.max(0, t - 2); h <= t; h++) bn(h); else { bn(0); if (u & 1) bn(1); } }
        }
        else if (u <= 10) { if (v === 0) { const t = Math.round(sp); for (let h = t - 2; h <= t; h++) bn(h); } }   // the neck
        else if (u <= 15) {   // the skull: eye sockets, horns, teeth under the snout
          const w = u <= 13 ? 2 : 1, hh = u <= 13 ? 5 : 4;
          if (av <= w) {
            if (u >= 13) { if (av === w && (u & 1)) { bn(0); bn(1); } for (let h = 2; h < hh; h++) bn(h); if (u === 13) { bn(0); bn(1); } }
            else for (let h = 0; h < hh; h++) { if (u === 12 && av === 2 && h === 3) pt(h, Q.dark); else bn(h); }
            if (u === 11 && av === 2) { bn(5); bn(6); }
          }
        }
      }
      else if (k === 'temple') {   // a stepped pyramid of three tiers with a stair cut into its front and a shrine on top, taken by the jungle
        const m = Math.max(au, av), stone = h => { const q = hash2(x + h * 13, z - h * 7, sd); return q < .2 ? Q.mossy : P.wall[(q * 19 | 0) % 3]; };
        if (m > 13) { if (v === -14 && au === 3) { root(P.wall[2]); fill(0, 3, P.wall[2]); pt(3, Q.gem); pt(4, P.wall[0]); } if (tp > -99 && kp) kept.push(x, z, y0 + tp + 1); continue; }   // a pair of stones with a light at the foot of the stair
        const tier = m > 10 ? 3 : m > 7 ? 6 : 9, stair = v <= -5 && au <= 1, top = stair ? Math.min(9, v + 14) : tier;
        root(P.wall[2]); for (let h = 0; h < top; h++) pt(h, stone(h));
        if (g > y0 + top) air(top, Math.min(g - y0, top + 11));
        if (stair) air(top, top + 11);                                         // the way up kept free of leaves
        else if ((m === 13 || m === 10 || m === 7) && hash2(x, z, sd + 5) < .22) { const l = 1 + (n * 3 | 0); for (let h = Math.max(0, tier - l); h < tier; h++) pt(h, Q.vine); }   // creepers hang down the faces
        else if (m > 4 && n < .3) pt(top - 1, Q.mossy);
        if (m <= 7 && !stair) {
          if (m > 5) air(9, 20);                                               // the walk around the shrine
          else if (m === 5) { air(9, 20); pt(20, stone(20)); }                 // the eaves of the roof slab
          else if (m === 4) {                                                  // the walls of the shrine: a doorway to the stair, a slit in each side
            for (let h = 9; h < 21; h++) { if (v === -4 && au <= 1 && h < 19) put(x, y0 + h, z, 0); else if (au === 4 && v === 0 && h >= 13 && h < 16) put(x, y0 + h, z, 0); else pt(h, stone(h)); }
          }
          else {
            air(9, 20); pt(20, stone(20)); pt(21, stone(21));
            if (v === 0 && au <= 2 && !(au === 1)) fill(22, 25, P.wall[1]); else if (v === 0 && au === 1) { pt(22, P.wall[1]); pt(24, P.wall[1]); }   // the roof comb
            if (v === 3 && au <= 1) { fill(9, 11, P.wall[0]); if (u === 0) { fill(11, 14, Q.gold); pt(14, Q.gem); } }   // the idol at the back wall
          }
        }
        tp = Math.max(tp, top + 1);
      }
      else if (k === 'mhouse') {   // a mushroom somebody lives in: a hollow stalk with a door and windows under a spotted cap, a chimney, a lamp inside
        if (d > 11.5) continue;
        const cap = o.v > .6 ? P.capB : P.capR, door = v < 0 && au <= 1;
        if (d < 5.6) {
          root(P.stem);
          if (d >= 4.5) { for (let h = 0; h < 11; h++) { if (door && h < 10) { put(x, y0 + h, z, 0); continue; } pt(h, au >= 4 && av <= 1 && h >= 5 && h <= 6 ? Q.pane : hash2(x + h * 5, z, sd) < .2 ? Q.gill : P.stem); } }
          else {
            pt(-1, B.plank); air(0, 12);
            if (au <= 1 && v >= 1 && v <= 3) { if (u === 0 && v === 2) fill(0, 3, P.stem); pt(3, P.capB); }   // a table that is a mushroom too
            if (u === 0 && v === 0) { pt(14, P.lamp); pt(15, P.lamp); pt(16, P.rope); }                     // the lamp hangs from the top of the cap
          }
        }
        else if (door && v >= -8) put(x, g - 1, z, P.slab);                                                       // the doorstep
        for (let h = 11; h <= 18; h++) {
          const q = (h - 11) / 7, ro = 11 * Math.sqrt(1 - q * q); if (d > ro) break;
          const qi = (h - 11) / 5.5, ri = qi < 1 ? 9.5 * Math.sqrt(1 - qi * qi) : 0;
          if (h === 11) { if (d >= 4.5) pt(h, d > 9.8 ? cap : (Math.round(Math.atan2(dz, dx) / TAU * 48) & 1) ? Q.gill : P.stem); }   // the gills
          else if (d >= ri) pt(h, (dx + 40) % 4 < 2 && (dz + 40) % 4 < 2 && hash2((dx + 40) >> 2, (dz + 40) >> 2, sd) < .42 ? P.stem : cap);
        }
        if (d > 9.8 && d <= 11) pt(10, cap);                                                              // the rim of the cap droops
        if (u === 4 && v === 3) { fill(18, 21, P.wall[0]); pt(21, P.blk); }                               // the chimney
        tp = Math.max(tp, 20);
      }
      else if (k === 'head') {   // a stone head sunk to the neck and leaning: the brow, the hollows of the eyes, the nose, the lips, long ears
        if (au > 8 || av > 9) continue;
        const sx = o.v < .5 ? 1 : -1;
        for (let h = -5; h < 21; h++) {
          const U = u - Math.round(h * .07) * sx, V = v - Math.round(Math.max(0, h) * .12), aU = Math.abs(U); let id = 0;
          const st = () => { const q = hash2(x * 3 + h, z * 5 - h, sd); return q < .07 ? P.lich : q < .2 ? P.st[2] : V < -3 ? P.st[1] : P.st[0]; };   // what stands out of the face is lighter
          if (h < 4) { if (aU <= 3 && V >= -2 && V <= 3) id = st(); }
          else if (h < 8) { if (aU <= 3 && V >= -3 && V <= 3) id = h === 7 && V === -3 && aU <= 2 ? P.st[2] : st(); else if (aU <= 2 && V === -4 && h !== 7) id = st(); }   // the chin and the lips
          else if (h < 13) { if (aU <= 4 && V >= -3 && V <= 3) id = st(); else if (V < -3 && (aU <= 1 && V >= (h <= 10 ? -5 : -4) || h === 8 && aU <= 2 && V === -4)) id = st(); }   // the nose
          else if (h < 15) { if (aU <= 4 && V >= -3 && V <= 3) { if (aU === 2 || aU === 3) { if (V === -2) id = Q.dark; else if (V > -2) id = st(); } else id = st(); } else if (aU <= 1 && V === -4) id = st(); }   // the eyes
          else if (h < 17) { if (aU <= 4 && V >= -4 && V <= 3) id = st(); }   // the brow
          else if (h < 20) { if (aU <= (h < 19 ? 4 : 3) && V >= -3 && V <= (h < 19 ? 3 : 2)) id = st(); }
          else if (aU <= 2 && V >= -2 && V <= 1) id = st();
          if (!id && aU === 5 && V >= -1 && V <= 1 && h >= 7 && h <= 14) id = st();   // the ears
          if (id) pt(h, id);
        }
        if (tp > 17 && n < .5) pt(tp, P.moss, true);   // moss on the crown
      }
      else if (k === 'hide') {   // a hunter's high seat: four legs, a floor with a parapet, a slit to look out of under a lean-to roof, a ladder
        if (au > 5 || v < -6 || v > 5) continue;
        const rh = 25 + ((v + 5) / 4 | 0);   // the roof rises to the front
        if (au <= 4 && av <= 4) {
          pt(14, B.plank);
          if (au === 4 || av === 4) { if (!(v === -4 && au <= 1)) fill(15, 18, Q.board); if (v !== -4 || au === 4) fill(21, rh, Q.board); }
          else air(15, rh);
        }
        if (au === 3 && av === 3) { root(P.wood); fill(0, rh, P.wood); }
        if (au === 3 && av <= 2) { const t = 9 + v * 2 * (u > 0 ? 1 : -1); for (let h = Math.max(1, t - 1); h <= Math.min(13, t + 1); h++) pt(h, P.beam); }   // braces between the legs
        if (v === 3 && au <= 2) { const t = 9 + u * 2; for (let h = Math.max(1, t - 1); h <= Math.min(13, t + 1); h++) pt(h, P.beam); }
        fill(rh, rh + 2, P.roof);
        if (v === -5) { if (au === 1) { root(P.wood); fill(0, 18, P.wood); } else if (u === 0) for (let h = 1; h < 15; h += 3) pt(h, P.wood); }   // the ladder
        tp = Math.max(tp, 28);
      }
      else if (k === 'meteor') {   // a crater: a scorched bowl with a raised rim, the stone that made it in the middle, its veins still glowing
        if (d > 14) continue;
        if (d < 8) {
          const dep = Math.round(4 * (1 - d * d / 64)), fl = Math.min(-1 - dep, g - y0 - 1), e = Math.hypot(dx - 1, dz);
          for (let Y = y0 + fl + 1; Y <= Math.max(g, y0) + 8; Y++) put(x, Y, z, 0);
          put(x, y0 + fl, z, n < .55 ? Q.scor : Q.scor2);
          if (e < 2.8) { for (let h = 0; h < 4; h++) if (e * e / 7.6 + (h - 1) * (h - 1) / 5 < 1) pt(-4 + h, hash2(x + h * 5, z, sd) < .2 ? Q.vein : Q.met); }
          else if (n > .97) pt(fl + 1, Q.vein);                                   // splinters of it glow on the floor of the bowl
          tp = Math.max(tp, 9);
        }
        else if (d < 11.5) { const rh = Math.round(2.6 * Math.max(0, 1 - Math.abs(d - 9) / 2.4)); root(Q.scor2); pt(-1, Q.scor2); fill(0, rh, n < .4 ? Q.scor : Q.scor2); tp = Math.max(tp, 4); }
        else { if (n < .45) put(x, g - 1, z, Q.scor2); if (n > .955) put(x, g, z, n > .985 ? Q.vein : P.st[2], true); }
      }
      else if (k === 'logs') {   // a woodcutter's glade: stumps, a stack of logs between stakes, a sawhorse, an axe in the block, a felled trunk
        if (au > 10 || av > 10) continue;
        for (let i = 0; i < o.parts.length; i++) {
          const s = o.parts[i], a = u - s[0], c = v - s[1];
          if (a >= 0 && a <= 1 && c >= 0 && c <= 1) { root(P.log); fill(0, s[2] - 1, P.log); pt(s[2] - 1, P.cut); }
          if (i === 1 && c === 0) { if (a === 0) fill(s[2], s[2] + 2, Q.steel); else if (a === 1) fill(s[2] + 1, s[2] + 3, P.wood); else if (a === 2) fill(s[2] + 2, s[2] + 4, P.wood); }   // the axe
        }
        if (au <= 4 && v >= 4 && v <= 9) {   // the stack: three logs, two on them, one on top
          const lv = v - 4, end = au === 4; root(P.log);
          for (let h = 0; h < 6; h++) { const row = h >> 1; if (lv < row || lv > 5 - row) continue; const idx = ((lv - row) >> 1) + row * 3; pt(h, end ? P.cut : idx & 1 ? P.beam : P.log); }
        }
        if (au === 3 && (v === 3 || v === 10)) { root(P.wood); fill(0, 4, P.wood); }
        if (v >= -3 && v <= -1 && u >= 3 && u <= 9) {   // the sawhorse with a log on it and the saw left in the cut
          if ((u === 4 || u === 8) && v !== -2) { root(P.wood); fill(0, 3, P.wood); }
          if (v === -2) { if (u === 4 || u === 8) pt(2, P.wood); pt(3, u === 3 || u === 9 ? P.cut : P.log); if (u === 6) { fill(4, 6, Q.steel); pt(6, P.wood); } }
        }
        if ((v === -8 || v === -7) && u >= -9 && u <= 2) { root(P.log); pt(0, u === 2 ? P.cut : P.log); if (u > -9) pt(1, u === 2 ? P.cut : P.log); if (v === -7 && (u === -5 || u === -2)) pt(2, P.log); }   // the felled trunk
        if (tp < 0 && n < .5 && (Math.hypot(u - 6, v + 2) < 3.6 || Math.hypot(u, v + 3) < 3.2)) put(x, g - 1, z, Q.dust);   // sawdust and chips
      }
      else if (k === 'peak') {   // a summit: a pile of stones, a pole, strings of flags down to pegs
        if (d < 2.6) { root(P.cs[0]); fill(0, d < 1 ? 3 : d < 1.8 ? 2 : 1, P.cs[(n * 3) | 0]); }
        if (dx === 0 && dz === 0) { fill(3, 13, P.wood); pt(13, P.red); }
        const a = o.fl.get((dx + 32) * 64 + dz + 32); if (a) for (let i = 0; i < a.length; i += 2) pt(a[i], a[i + 1] ? Q.flag[a[i + 1] - 1] : P.rope, true);
        for (const p of o.pg) if (p[0] === dx && p[1] === dz) { put(x, y0 + p[2], z, P.cs[2]); put(x, y0 + p[2] - 1, z, P.cs[2]); }
      }
      else if (k === 'castle') {   // a sandcastle: walls with battlements, corner towers, a keep with a flag, a moat with a plank, the bucket and the spade
        const m = Math.max(au, av), S = B.sand, S2 = Q.wsand;
        if (m > 10 || g <= WL) continue;   // (what the water has reached is gone)
        if (m === 7) { if (u === 0 && v < 0) put(x, g - 1, z, B.plank); else { put(x, g - 1, z, 0); put(x, g - 2, z, S2); } tp = Math.max(tp, g - y0 + 2); }
        else if (m <= 5) {
          const tw = au >= 3 && av >= 3;
          if (tw) { root(S); for (let h = 0; h < 4; h++) pt(h, h === 2 ? S2 : S); if ((au === 3 || au === 5) && (av === 3 || av === 5)) pt(4, S); }
          else if (m === 4) { if (v === -4 && u === 0) put(x, g - 1, z, S2); else { root(S); fill(0, 2, S); if (((u + v) & 1) === 0) pt(2, S); } }
          else if (m <= 1) { root(S); for (let h = 0; h < 6; h++) pt(h, h === 4 ? S2 : S); if (au === 1 && av === 1) pt(6, S); if (m === 0) fill(6, 10, P.wood); if (u === 1 && v === 0) fill(8, 10, P.red); }
          else if (m < 4) put(x, g - 1, z, S2);
          tp = Math.max(tp, 11);
        }
        else if (m >= 8) {
          if (u >= 8 && u <= 9 && v >= -9 && v <= -8) { put(x, g, z, Q.pail); put(x, g + 1, z, Q.pail); tp = Math.max(tp, g - y0 + 3); }
          else if (u === -9 && v === -8) { put(x, g, z, Q.steel); put(x, g + 1, z, Q.pailY); put(x, g + 2, z, Q.pailY); put(x, g + 3, z, Q.pail); tp = Math.max(tp, g - y0 + 5); }
          else if (u <= -8 && v >= 8) { put(x, g, z, S); tp = Math.max(tp, g - y0 + 2); }
          else if (n > .975) put(x, g, z, B.shell, true);
        }
      }
      if (tp > -99 && kp) kept.push(x, z, y0 + tp + 1);
    }
    for (let i = 0; i < kept.length; i += 3) kp(kept[i], kept[i + 1], kept[i + 2]);
    if (kp && clr) for (let z = Math.max(Z0, o.z - clr - 4); z <= Math.min(Z1, o.z + clr + 4); z++) for (let x = Math.max(X0, o.x - clr - 4); x <= Math.min(X1, o.x + clr + 4); x++) { const e = Math.hypot(x - o.x, z - o.z); if (e <= clr + 4) kp(x, z, gh(x, z) + (e <= clr + 1 ? 14 : 1)); }
  },
  // the name of the thing the walker is near (within about 3 m of its edge), or ''
  label(T, x, z) {
    const G = ODD.G, cx = Math.floor(x / G), cz = Math.floor(z / G);
    for (let gz = cz - 1; gz <= cz + 1; gz++) for (let gx = cx - 1; gx <= cx + 1; gx++) {
      const o = this.cell(T, gx, gz); if (o && Math.hypot(x - o.x, z - o.z) <= o.r + 16) { const K = ODD_KIND[o.kind]; return K[0] + ' ' + K[1]; }
    }
    return '';
  },
  // the nearest thing of a kind (and ok(o) if given) — tests and screenshots: walks the grid in rings, not used by the game
  near(T, kind, x, z, R = 3000, ok = null) {
    const G = ODD.G, cx = Math.floor(x / G), cz = Math.floor(z / G), n = Math.ceil(R / G);
    let best = null, bd = 1e9;
    for (let ring = 0; ring <= n; ring++) {
      for (let gz = cz - ring; gz <= cz + ring; gz++) for (let gx = cx - ring; gx <= cx + ring; gx++) {
        if (Math.max(Math.abs(gx - cx), Math.abs(gz - cz)) !== ring) continue;
        const o = this.cell(T, gx, gz); if (!o || (kind && o.kind !== kind) || (ok && !ok(o))) continue; const dd = Math.hypot(o.x - x, o.z - z); if (dd < bd) { bd = dd; best = o; }
      }
      if (best && bd < (ring - 1) * G) break;
    }
    return best;
  },
};
