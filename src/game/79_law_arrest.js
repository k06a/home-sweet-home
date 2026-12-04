// ---------- the arrest: the work of the police together, from the hand on the shoulder to the back seat of their car ----------
// A part of Law (79_law.js) with a contract of its own (docs/ARCHITECTURE.md "One concept, one way": an arrest is work done together).
// What it takes: Law.st 1 and an officer who has reached the player (Law.arrest). What it leaves: Law.st 3, the player on a back seat of
// Law.car, its crew in by their doors, the car on its way to the station (Law.road); or a black moment where a ride cannot go on (Law.cut).
//   Law.unseat          caught in a vehicle: out by the door of the seat first, as anybody gets out (Drive.exit)
//   Law.arrest, caught  the handcuffs from behind, then the walk
//   Law.pick, meet      the nearest car of the police that can be used comes along the roads and waits in its lane
//   Law.escort          the walk on the player's own feet behind the officer (Walk.pull), round standing vehicles (Law.round, past, box)
//   Law.stand, board    in by the door of a free back seat (Drive.enter); the officers by theirs (Law.backTick), the car leaves after that
//   Law.cut             a sunk car, or one that stands for LAW.stall seconds: a black moment, another car of the station has them
// Nothing here puts a body into a seat or moves it through a wall: every step is one the game already has for everybody.
Object.assign(Law, {
  // An arrest is the work of the police together, and nobody stands waiting for it to happen by itself: the officer who has hold of the
  // player puts the handcuffs on from behind and walks them to the car (Law.escort: the player goes on their own feet, led by the hand),
  // the nearest car of the police comes along the roads to the road nearest to them and waits there (Law.meet), the prisoner gets in by
  // the door of the back seat and the officers by theirs (Law.board), and the car sets off when its crew is in
// for the traffic a patrol car stands for good (Town.stood: they go round it) while it waits for an arrest and for its crew to get in
  stands(c) { return c === this.car && (this.st === 2 || !!this.dep); },
    usable(c) { return !!c && !c.boat && this.cars.indexOf(c) >= 0 && !Boom.gone.has(c) && !(c.lg && c.lg.k === 'leave') && !(Town.cars.indexOf(c) >= 0 && Drive.sunk(c.units[0])); },
  // the car that takes the player: the nearest one that is there, else one on its way, else one more from the station
  pick(p, cop) {
    let c = null, bd = 1e9; for (const q of this.cars) if (this.usable(q) && !q.hid) { const d = Math.hypot(q.x - p.x, q.z - p.z) - (cop && q === cop.cop ? 12 : 0); if (d < bd) { bd = d; c = q; } }
    if (!c) c = this.cars.find(q => this.usable(q)) || null;
    if (!c) { const n = this.cars.length; this.send(); if (this.cars.length > n) c = this.cars[n]; }
    if (c) { c.wait = null; c.lgT = 0; }
    return c;
  },
  // caught in a vehicle: out by the door of their seat on their own feet, as anybody gets out (Drive.exit: the vehicle stands, the door opens,
  // they step down beside it), and the handcuffs wait for it (Law.caught). Only where no door opens here (the chair of a lift, a train between
  // its stations, a plane, another player's vehicle, no room beside the door) they are out at once
  unseat() {
    const u = Walk.ride; if (!u) return; const c = u.car, k = c.kind;
    if (c.net == null && k !== 'lift' && k !== 'coaster' && k !== 'train' && k !== 'plane') { if (c.mode === 'you' || c.mode === 'taxi') c.v = 0; this.let = 1; Drive.exit(); this.let = 0; }
    if (Walk.ride && !(Drive.tr && Drive.tr.k === 'out')) Drive.exit(true);
  },
  arrest(cop) {
    const p = Walk.p, H = this.H, air = !!(cop.swat && H && (H.k === 'orbit' || H.k === 'rope'));   // Anton: caught by the SWAT team: their helicopter takes the player
    this.unseat(); if (Sit.on) Sit.end(); if (p.fly) { p.fly = false; Walk.syncButtons(); }
    this.st = 2; this.t = 0; this.cuff = false; this.by = cop; this.car = air ? null : this.pick(p, cop); this.esc = { k: 0, yaw: p.yaw, tr: [], lag: 0, blk: 0, mT: 0, M: null, to: null, bd: 1e9 }; Build.select(null); Walk.setMode('look');
    for (const d of Boom.list.slice()) if (d.own) { Boom.list.splice(Boom.list.indexOf(d), 1); Boom.unbody(d); }   // the charges are taken away
    cop.gait = 0; cop.grab = 0;
    toast(tr('🚔 Попались! Руки за спину', '🚔 Got you! Hands behind your back'), 3000);
    Under.taken(cop);   // under the ground: up the nearest shaft into the street first (35_under.js)
    this.lift = air ? H : null; this.inH = 0;
    this.home(this.car);
    if (air) { H.k = 'pick'; H.t = 0; H.to = [p.x, p.z]; for (const o of this.cops) if (o.swat) o.back = 1; toast(tr('🚁 Вертолёт спецназа заберёт вас в участок', '🚁 The SWAT helicopter will fly you to the station'), 3200); }
    this.ui(); Save.touch();
  },
  // held: the handcuffs, then the walk to the car that comes to meet them
  caught(dt, p) {
    this.t += dt; const cop = this.by, E = this.esc || (this.esc = { k: 0, yaw: p.yaw, tr: [], lag: 0, blk: 0, mT: 0, M: null, to: null, bd: 1e9 });
    if (!cop) return;   // (taken off a boat: the black moment brings them to a car, Law.netted)
    if (Walk.ride || Drive.tr) { this.t = 0; E.yaw = p.yaw; cop.gait = 0; cop.yaw = _turn(cop.yaw, Math.atan2(p.x - cop.x, p.z - cop.z), dt * 8); return; }   // still getting out by the door (Law.unseat): the officer waits beside it
    if (!E.k) {
      // the handcuffs: the officer steps round to the back of the player (round them, by their side: nobody walks through anybody) and
      // takes their wrists, never face to face with the arms out; then the click. In place within a few steps, or it is done where they are
      const fx = Math.sin(E.yaw), fz = Math.cos(E.yaw), ox = cop.x - p.x, oz = cop.z - p.z, al = ox * fx + oz * fz, sd = ox * fz - oz * fx >= 0 ? 1 : -1;
      const bx = al > -.8 ? p.x + sd * fz * 2.6 - fx * .9 : p.x - fx * 2.2, bz = al > -.8 ? p.z - sd * fx * 2.6 - fz * .9 : p.z - fz * 2.2, there = al <= -.8 && Math.hypot(p.x - fx * 2.2 - cop.x, p.z - fz * 2.2 - cop.z) < .6 || this.t > LAW.cuffT + 2.5;
      if (!there) { this.chase(cop, bx, bz, dt, LAW.walk); E.ct = 0; }
      else { cop.yaw = _turn(cop.yaw, Math.atan2(p.x - cop.x, p.z - cop.z), dt * 8); cop.gait = 0; cop.inst.arms = 4; if ((E.ct = (E.ct || 0) + dt) >= .7 && this.t >= LAW.cuffT) { E.k = 1; this.cuff = true; Sfx.play('click', p); Sfx.play('click', p); } }
      return;
    }
    if (this.lift) { cop.yaw = _turn(cop.yaw, Math.atan2(p.x - cop.x, p.z - cop.z), dt * 8); cop.gait = 0; cop.inst.arms = 6; return; }   // the helicopter takes them (heliTick): held by the arm until the rope
    if (this.fade) return;
    this.meet(dt, p, E); this.escort(dt, p, cop, E);
    // nothing of it may last for ever: an escort that gets nowhere for a while and has a car is at its door after a black moment (the
    // door Law.stand gives: on the free side of a car that stands along a fence); an arrest
    // that found no car at all ends in a car of the station, as one off a boat does (Law.ashore)
    const c = this.car;
    if (E.blk > LAW.stuck && c && E.rdy) { E.blk = 0; this.fadeTo(() => { if (this.st !== 2 || this.car !== c || !this.usable(c)) return;
      const u = c.units[0], [n] = this.stand(u, cop), [x, z] = Drive.beside(u, n, 1.4), y = Spawn.life(null, x, z, { y: c.y, way: 1 }); p.x = x; p.z = z; p.y = y; p.vy = 0;
      cop.x = x + Math.sin(c.yaw) * 2; cop.z = z + Math.cos(c.yaw) * 2; cop.y = y; cop.cl = null; this.bs = n; this.board(); }); }
    else if (this.t > LAW.late) this.fadeTo(() => { if (this.st !== 2) return; this.cops = this.cops.filter(o => o !== cop); if (this.car) this.gone(this.car); this.ashore(null); });
  },
  // the car of the arrest: along the roads to the point of a road nearest to the escort, and it waits there. It needs somebody at the wheel
  // (its crew walks back to it and gets in by the doors, Law.backTick); a car whose crew is all here with the player stays where it is and
  // the escort walks to it. No road within reach: across the land towards them (Navi.off), as far as a car gets
  meet(dt, p, E) {
    if ((E.mT -= dt) > 0) return; E.mT = .5;
    if (!this.usable(this.car)) { this.car = this.pick(p, this.by); E.to = null; }
    const c = this.car; if (!c || c.hid) return;   // (none, or still at the station: its way is being found)
    const B = Roads.snap(Walk.w.T, p.x, p.z, 900), M = E.M = B && B.r && B.r.n > 1 ? [B.x, B.z] : [p.x, p.z], u = c.units[0];
    const going = c.lg && !c.lg.done, driver = u.crew.some(o => o.cop), dM = Math.hypot(c.x - M[0], c.z - M[1]);
    if (!driver) return;   // nobody at the wheel yet
    if (going && E.to && Math.hypot(E.to[0] - M[0], E.to[1] - M[1]) < LAW.meet) return;   // on its way to them
    if (!going && dM < LAW.meet) return;   // there: it waits
    if (!going && Math.hypot(c.x - this.by.x, c.z - this.by.z) < LAW.meet) return;   // the escort is at the car already
    E.to = M; if (B) this.road(c, 'near', M[0], M[1], LAW.come, 0, 0, 1); else this.leg(c, 'near', M[0], M[1], LAW.come);
  },
  // A vehicle that stands is in a walker's way with more than its body: Nav.crowd keeps everybody out of a row of discs along it, and
  // who walks into that ring is pushed along it, for ever when their goal is on the other side. So a walk with a goal goes round the box
  // of the ring. box: its half width and half length for the middle of a walker; ringed: is a point in the ring of some vehicle;
  // round: the next point of a walk from (x0, z0) to (x1, z1) past unit u, the goal itself when u is not in the way, else a corner of
  // its box (out of the box first for one who stands in it); past: the same past every vehicle that stands near
  box(u) { const n = Math.max(1, Math.round(u.len / u.wid)), R = u.wid * .62 + 1.3; return [R, u.len / 2 - u.len / (2 * n) + R]; },
  ringed(x, z) { for (const k of Town.cars) if (k.kind !== 'boat' && k.kind !== 'dragon' && Math.abs(k.x - x) < 60 && Math.abs(k.z - z) < 60) for (const u of k.units) { const [B, A] = this.box(u), [a, b] = Drive.local(u, x, z); if (Math.abs(a) < A && Math.abs(b) < B) return true; } return false; },
  round(u, x0, z0, x1, z1) {
    const [B, A] = this.box(u), [a0, b0] = Drive.local(u, x0, z0), g1 = Drive.local(u, x1, z1), Ai = A - .3, Bi = B - .3;
    const cut = (pa, pb, qa, qb) => {   // does the walk from p to q go through the box?
      let t0 = 0, t1 = 1; const da = qa - pa, db = qb - pb;
      for (const [e, q] of [[-da, pa + Ai], [da, Ai - pa], [-db, pb + Bi], [db, Bi - pb]]) { if (Math.abs(e) < 1e-9) { if (q <= 0) return false; } else { const r = q / e; if (e < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } } }
      return t1 - t0 > 1e-3; };
    let a1 = g1[0], b1 = g1[1];
    if (Math.abs(a0) < Ai && Math.abs(b0) < Bi && Math.abs(a1) < Ai && Math.abs(b1) < Bi) return [x1, z1];
    // (a goal in the box, the door of a seat: the way in is from the point of the edge of the box straight out of it)
    if (Math.abs(a1) < Ai && Math.abs(b1) < Bi) { if (A - Math.abs(a1) < B - Math.abs(b1)) a1 = (a1 < 0 ? -1 : 1) * (A + .6); else b1 = (b1 < 0 ? -1 : 1) * (B + .4); if (Math.hypot(a1 - a0, b1 - b0) < 1.5 || !cut(a0, b0, a1, b1)) return [x1, z1]; [x1, z1] = Drive.world(u, a1, b1); }
    if (!cut(a0, b0, a1, b1)) return [x1, z1];
    if (Math.abs(a0) < Ai && Math.abs(b0) < Bi) return A - Math.abs(a0) < B - Math.abs(b0) ? Drive.world(u, (a0 < 0 ? -1 : 1) * (A + .6), b0) : Drive.world(u, a0, (b0 < 0 ? -1 : 1) * (B + .4));
    const K = [[A + .6, B + .4], [A + .6, -B - .4], [-A - .6, -B - .4], [-A - .6, B + .4]], D = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), P0 = [a0, b0], P1 = [a1, b1]; let best = null, bd = 1e9;
    for (let i = 0; i < 4; i++) { const k = K[i]; if (cut(a0, b0, k[0], k[1])) continue;
      if (!cut(k[0], k[1], a1, b1)) { const d = D(P0, k) + D(k, P1); if (d < bd) { bd = d; best = k; } }
      // (a corner they stand at is behind them: the next one along the body is the step, never back to this one; from a step short of
      // the corner the straight walk to the next one clips the box, and who is in the box walks on through it: out past the end first)
      else for (const j of [(i + 1) % 4, (i + 3) % 4]) { const m = K[j]; if (!cut(m[0], m[1], a1, b1)) { const d = D(P0, k) + D(k, m) + D(m, P1); if (d < bd) { bd = d;
        best = D(P0, k) > 1.2 ? k : !cut(a0, b0, m[0], m[1]) ? m : k[0] === m[0] ? [k[0] + Math.sign(k[0]) * .9, b0 + Math.sign(m[1] - k[1]) * 1.5] : [a0 + Math.sign(m[0] - k[0]) * 1.5, k[1] + Math.sign(k[1]) * .9]; } } } }
    return best ? Drive.world(u, best[0], best[1]) : [x1, z1];
  },
  past(x0, z0, x1, z1) {
    for (const k of Town.cars) if (k.kind !== 'boat' && k.kind !== 'dragon' && Math.abs(k.v) < 1 && Math.abs(k.x - x0) < 60 && Math.abs(k.z - z0) < 60) for (const u of k.units) [x1, z1] = this.round(u, x0, z0, x1, z1);
    return [x1, z1];
  },
  // where the escort stands by the car: a step past the door of a free back seat, seen from where they come (the player who walks behind
  // them is then at the door, and the officer is not in their way to it), and off the body of the car (o0: just outside the
  // ring Nav.crowd keeps a walker out of, wid * .62 + .3 from its middle line; inside it they are pushed along the car for ever), on a
  // floor with room for a walker and with a free walk to the opening of the door (Drive.walkIn: a car that stands along a fence or a wall
  // is got into from its other side, never across them); the seat on the side they come from first, so nobody walks round the
  // car when there is no need. [seat, x, z]
  stand(u, cop) {
    const S = u.veh.seats, n0 = Taxi.seat(u, cop), L = []; if (n0 >= 2) L.push(n0); for (let j = 2; j < S.length; j++) if (j !== n0 && !u.occ[j]) L.push(j); if (!L.length) L.push(2);
    const o0 = u.wid * .12 + 1.7, y0 = Math.floor(u.y + .01), fit = (x, z) => { const X = Math.floor(x), Z = Math.floor(z), h = Nav.feet(X, Z, y0, LAW_ESC, 0); if (h < 0) return false;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const n = Nav.feet(X + i, Z + j, h, LAW_ESC, 0); if (n < 0 || Math.abs(n - h) > 1) return false; } return true; };
    const ca = Drive.local(u, cop.x, cop.z)[0];
    for (const n of L) { const [sa, sb] = Drive.seatAB(u, n), sd = sb >= 0 ? 1 : -1, s = ca > sa ? -1 : 1;
      for (const off of [o0, o0 + .9]) for (const da of [2.4 * s, 1.2 * s, 3.6 * s, -2.4 * s]) { const [x, z] = Drive.world(u, sa + da, sd * (u.wid / 2 + off)); if (fit(x, z) && !this.ringed(x, z) && Drive.walkIn(u, n, x, z, LAW_ESC)) return [n, x, z]; } }
    const n = L[0], [sa, sb] = Drive.seatAB(u, n), [x, z] = Drive.world(u, sa + (ca > sa ? -2.4 : 2.4), (sb >= 0 ? 1 : -1) * (u.wid / 2 + o0)); return [n, x, z];
  },
  // the walk: the officer goes to the door of the back seat of the car when it stands, else to the side of the road where it will stop,
  // and the player follows the steps the officer took, `hold` cells behind, on their own feet (Walk.pull). The officer waits for a
  // player who falls behind and never drags them through anything. A goal further than a few steps is walked to by a far plan (Nav.far:
  // out by the gate of a yard, round a house, round a pond), asked once per goal
  escort(dt, p, cop, E) {
    const c = this.car, u = c && c.units[0], rdy = E.rdy = !!c && !c.hid && Town.cars.indexOf(c) >= 0 && Math.abs(c.v) < .3 && !(c.lg && !c.lg.done && c.lg.l), gap = Math.hypot(cop.x - p.x, cop.z - p.z);
    let tx = cop.x, tz = cop.z, go = 0, door = 0;
    // (the seat and the place by its door: chosen for a car that stands from afar, and once more when they come up to it, from the side
    // they do come from; then it is kept, so nobody changes sides at the car)
    const dC = c ? Math.hypot(c.x - cop.x, c.z - cop.z) : 1e9; if (!rdy || E.bc !== c || Math.hypot(c.x - E.bx, c.z - E.bz) > 1 || E.bn === 0 && dC < 30) E.bs = null;
    if (rdy && E.bs == null && dC < 400 && Town.loaded(c.x, c.z)) { [E.bs, E.sx, E.sz] = this.stand(u, cop); E.bc = c; E.bx = c.x; E.bz = c.z; E.bn = dC < 30 ? 1 : 0; }
    const bs = E.bs == null ? 2 : E.bs;
    if (rdy && E.bs != null) { tx = E.sx; tz = E.sz; go = door = 1; }
    else if (E.M && Math.hypot(E.M[0] - cop.x, E.M[1] - cop.z) > 10) { tx = E.M[0]; tz = E.M[1]; go = 1; }   // to the side of the road (not onto it)
    const dT = Math.hypot(tx - cop.x, tz - cop.z); let wx = tx, wz = tz;
    // the far plan: asked when the goal is new (not more often than once in a while: the nearest point of a road moves as they walk)
    E.fpT = (E.fpT || 0) - dt;
    if (go && dT > 6) {
      let P = E.fp; if (P && E.fpT <= 0 && Math.hypot(P.gx - tx, P.gz - tz) > 6) P = E.fp = null;
      if (!P && E.fpT <= 0 && Town.loaded(cop.x, cop.z)) { E.fpT = 3; const L = Nav.far(cop.x, cop.y, cop.z, tx, tz, LAW_ESC); if (L && L.length) P = E.fp = { gx: tx, gz: tz, p: L, i: 0 }; }
      if (P) { while (P.i < P.p.length && Math.hypot(P.p[P.i][0] - cop.x, P.p[P.i][1] - cop.z) < 1.2) { P.i++; E.blk = 0; } if (P.i < P.p.length) { wx = P.p[P.i][0]; wz = P.p[P.i][1]; } else { if (P.p.shut && rdy) { E.blk = Math.max(E.blk, LAW.stuck - 1.5); E.bd = -1e9; } E.fp = null; } }   // (the end of a way that goes no further: no walk to the car from here, the black moment soon)
    } else E.fp = null;
    if (go) [wx, wz] = this.past(cop.x, cop.z, wx, wz);   // (round the vehicles that stand in the way, the car of the arrest too: a door on its far side is walked to round its nearer end)
    if (door && dT < 1.3) {
      // at the door: in when the player is there too
      cop.gait = 0; cop.inst.arms = 6; cop.yaw = _turn(cop.yaw, Math.atan2(p.x - cop.x, p.z - cop.z), dt * 8);
      const [ex, ez] = Drive.doorP(u, bs); if (Math.hypot(p.x - ex, p.z - ez) < 3.5) { this.bs = bs; return this.board(); }
    } else if (go && gap < LAW.hold + 3.2) {
      this.chase(cop, wx, wz, dt, LAW.walk); cop.inst.arms = 6;
      if (dT < E.bd - .5) { E.bd = dT; E.blk = 0; } else E.blk += dt;   // (getting nearer, or a corner of the plan behind them, is what counts as getting there)
    } else { cop.gait += (0 - cop.gait) * Math.min(1, dt * 9); cop.inst.arms = 6; if (gap > 1) cop.yaw = _turn(cop.yaw, Math.atan2(p.x - cop.x, p.z - cop.z), dt * 6); if (!go) E.bd = 1e9; }
    if (!door) E.dr = 0; else if (!E.dr) { E.dr = 1; E.bd = dT; E.blk = 0; }   // (a new goal: the count starts again)
    // the steps of the officer, and the player along them
    const T = E.tr, l = T[T.length - 1]; if (!l || Math.hypot(cop.x - l[0], cop.z - l[1]) > .6) T.push([cop.x, cop.z]);
    while (T.length > 1 && Math.hypot(T[0][0] - p.x, T[0][1] - p.z) < 1) T.shift();
    if (T.length > 400) T.splice(0, T.length - 400);
    // (a step of the officer the player's body does not get to, the corner of a car, a post: after a second without a step forward the
    // next one of the trail is tried, and so on up to the officer)
    const at = door && dT < 1.3, pulled = gap > LAW.hold || at;
    if (!E.pp || !pulled) { E.pp = [p.x, p.z]; E.sn = 0; } else if (Math.hypot(p.x - E.pp[0], p.z - E.pp[1]) > .5) { E.pp = [p.x, p.z]; E.sn = 0; } else if ((E.sn += dt) > 1) { E.sn = 0; if (T.length > 1) T.shift(); }
    const q = at ? Drive.doorP(u, bs) : T[0], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz);
    if (pulled && d > .3) Walk.pull = [dx / d, dz / d, clamp((gap - LAW.hold + .6) / 2, .3, 1) * LAW.walk * 1.25 / 17];
    // the player cannot follow (a gap the officer fits through and they do not): a black moment, and they stand behind the officer
    if (gap > LAW.hold + 2.5) E.lag += dt; else E.lag = Math.max(0, E.lag - dt * 2);
    if (E.lag > 6) { E.lag = 0; this.fadeTo(() => { if (this.st !== 2) return; const k = T[Math.max(0, T.length - 4)] || [cop.x, cop.z], y = Spawn.life(null, k[0], k[1], { y: cop.y }); p.x = k[0]; p.z = k[1]; p.y = y != null ? y : cop.y; p.vy = 0; T.length = 0; }); }
  },
  // caught on the water by a boat: on board, a black moment, and a car of the station has them (the boat brings them ashore)
  netted(b) {
    const p = Walk.p; if (Walk.ride) Drive.exit(true); if (Sit.on) Sit.end();
    this.st = 2; this.t = 0; this.cuff = true; this.by = null; this.car = null; Build.select(null); Walk.setMode('look');
    for (const d of Boom.list.slice()) if (d.own) { Boom.list.splice(Boom.list.indexOf(d), 1); Boom.unbody(d); }
    Sfx.play('click', p); Sfx.play('click', p); toast(tr('🚤 Попались! Катер везёт вас на берег, там ждёт машина', '🚤 Got you! The boat takes you ashore, a car is waiting there'), 3600);
    this.home(b); this.fadeTo(() => this.ashore(b)); this.ui(); Save.touch();
  },
  ashore(b) {
    this.drop(b); const S = this.sta, c = S && this.make('car_police', S.x, S.z, S.yaw);
    if (!c) { this.st = 6; this.t = LAW.parole; this.cuff = false; this.homeQ = 1; return this.ui(); }   // no station near: home on parole
    Spawn.way(c, 'must'); this.cars.push(c); this.car = c; this.st = 3; this.jail();
  },
  // into the back seat by its door (Drive.enter: the one way into a vehicle); the officers of the car walk to the doors of the front
  // seats and get in the same way (backTick), and the car sets off when its crew is in (this.dep, tick)
  board() {
    const c = this.car, u = c.units[0]; if (!c) return;
    const by = this.by; if (by && !by.swat && !this.usable(by.cop)) by.cop = c;   // (an officer whose own car is gone rides with this crew)
    for (const o of this.cops) if (o.cop === c || o === by) { o.back = 1; o.backT = 0; }
    const bs = this.bs = u.veh.seats[this.bs] && !u.occ[this.bs] ? this.bs : 2;
    c.gen = (c.gen || 0) + 1; c.v = 0;   // (the car stands from now until its crew is in, this.dep and Law.drive: a way still being searched for it is dropped)
    this.by = null; this.esc = null; this.cuff = true; Drive.enter({ u, n: bs }); this.st = 3; this.t = 0;
    const S = this.sta; this.dep = { c, k: S ? 'go' : 'home', to: S ? [S.x, S.z] : this.gate() };
    if (S) toast(tr('🚓 Едем в полицейский участок: {0}', '🚓 Off to the police station: {0}', S.name), 3600);
    else toast(tr('🚓 Участка поблизости нет: полиция везёт вас домой', '🚓 No police station nearby: the police take you home'), 3600);
    this.ui();
  },
  // A ride that cannot go on ends in a black moment, as a ride off a boat does (Law.ashore: a car of the station has them; on the way home
  // they are at their gate). Two causes: its car is under water (Drive.drown has put the player out and Law never puts anybody back
  // into a sunk car: one body, one law at a time), or it stands for LAW.stall seconds with the way not done (water or an edge across the
  // road, which no driver rolls into, a jam that does not clear)
  cut(c, sunk) {
    this.dep = null; this.stl = 0; if (sunk && this.st === 3) toast(tr('🌊 Машина утонула: за вами придёт другая', '🌊 The car is under water: another one comes for you'), 3600);
    this.fadeTo(() => { if (this.car !== c) return; if (this.st === 3) this.ashore(c); else if (this.st === 5) { if (sunk) { this.car = null; this.drop(c); } this.free(); this.homeQ = 1; } });
  },
});
