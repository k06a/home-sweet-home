// An arrest is work done together (docs/ARCHITECTURE.md "One concept, one way"): the handcuffs from behind, the walk on the player's own
// feet to the car that comes for them, in by the door of a back seat, the officers by theirs (Law.caught / escort / meet / board); out of a
// taxi by its door (Law.unseat); the cars of a station at the kerb of its street (Law.station, Law.emerge).
import S from './369.mjs';
const FRZ = `window.frz = on => { const W = G.Walk; if (!W._u) { W._u = W.update; W.update = function (dt) { if (window.FRZ) return; return W._u.call(W, dt); }; } window.FRZ = on; return 1; }; 1`;
// scene(ax, az, cx, taxi, cz): the player at (gate + ax, az) (taxi: on the back seat of a car that stands there), a patrol car on the street
// cx cells along from the gate (cz: at that z, off its lane), its two officers out, one of them face to face with the player: the arrest. till(f): on until
// f(Law, Walk, Drive, the unit of the patrol car) holds. me(a, pitch, zoom): the third person view from a radians round the player (in a
// car: round its nose), the world frozen. kerb(n): n cars are sent from the station at once, the camera flies over its kerb.
const LIB = `window.scene = (ax, az, cx, taxi, cz) => { frz(0); const W = G.Walk, L = G.Law, D = G.Drive, w = W.w, p = W.p; G.Fp.on = false; W.night = false; W.dayT = 300; G.Wx.setMode(1); if (W.ride) { L.let = 1; D.exit(true); L.let = 0; } for (const q of L.cars.slice()) L.drop(q); if (window.TX) { const i = G.Town.cars.indexOf(TX); if (i >= 0) G.Town.cars.splice(i, 1); window.TX = null; } L.reset(w); W.keys = {}; if (W.tp) W.act('tp');
  const run = (s, f) => { for (let i = 0; i < s * 30; i++) { W.update(1 / 30); if (f && f()) return 1; } return 0; };
  const [gx, gz] = L.gate(); p.fly = false; p.x = gx + ax; p.z = az == null ? gz : az; p.y = G.Ground.at(p.x, p.z, 67) ?? G.Ground.road(p.x, p.z) + 1; p.vy = 0; p.yaw = Math.PI / 2; p.pitch = 0; run(1);
  if (taxi) { const t = G.Town.build('car_taxi', p.x, gz, -Math.PI / 2, { R: G.RNG(77), seed: 77, solo: true, col: '#f2c230' }); if (!t || !G.Spawn.way(t, 'must')) return 'no taxi'; Object.assign(t, { mode: 'taxi', v: 0, edge: false, dir: 1, empty: false }); window.TX = t; D.enter({ u: t.units[0], n: 2, now: 1 }); run(1); }
  L.wanted(); L.sta = L.station(p.x, p.z); L.next = 1e9;
  const c = L.make('car_police', gx + cx, cz == null ? gz : cz, -Math.PI / 2); if (!c) return 'no car'; G.Spawn.way(c, 'must'); L.cars.push(c); window.K = c;
  L.out(c); run(6, () => L.cops.length === 2 && !L.cops.some(o => o.brd)); const o = L.cops[0]; if (!o) return 'nobody got out';
  if (taxi) { const [bx, bz] = D.beside(TX.units[0], 2, 3.5); o.x = bx; o.z = bz; o.y = TX.y; } else { o.x = p.x + Math.sin(p.yaw) * 2.2; o.z = p.z + Math.cos(p.yaw) * 2.2; o.y = p.y; }
  L.arrest(o); return 'st ' + L.st + ', the car ' + Math.round(Math.hypot(c.x - p.x, c.z - p.z)) + ' cells away'; };
window.till = (f, max) => { frz(0); const W = G.Walk, L = G.Law, D = G.Drive, u = K.units[0]; let i = 0; for (; i < (max || 90) * 60; i++) { W.update(1 / 60); if (f(L, W, D, u)) break; } return (i / 60).toFixed(1) + ' s, st ' + L.st + ', cuffed ' + !!L.cuff + ', riding ' + !!W.ride + ', the leg ' + (K.lg && K.lg.k) + ', v ' + K.v.toFixed(1); };
window.me = (a, pitch, zoom) => { const W = G.Walk, v = W.ride, o = G.Law.by; cam((v ? v.yaw + Math.PI : W.me ? W.me.yaw : W.p.yaw) + a, pitch, zoom); frz(0); const y0 = W.me && W.me.yaw, c0 = o && [o.x, o.z, o.yaw]; W.update(1e-4); if (W.me && y0 != null && !v) W.me.yaw = y0; frz(1); return 1; };
window.kerb = n => { frz(0); const W = G.Walk, L = G.Law, p = W.p; if (W.ride) { L.let = 1; G.Drive.exit(true); L.let = 0; } for (const q of L.cars.slice()) L.drop(q); L.reset(W.w); const S = window.ST = L.station(p.x, p.z); if (!S) return 'no station';
  if (W.tp) W.act('tp'); if (!p.fly) W.act('fly'); Object.assign(p, { x: S.x + S.dx * 46 + 14, z: S.z + S.dz * 46, y: S.sh.y + 30, vy: 0, yaw: Math.atan2(-S.dx, -S.dz) - .25, pitch: -.6 }); W.night = false; W.dayT = 300; return 'kerb ' + [S.x, S.z, S.kerb]; };
window.sent = n => { frz(0); const W = G.Walk, L = G.Law; L.wanted(); L.sta = ST; L.next = 1e9; for (let i = 0; i < n; i++) L.send(); let k = 0; for (; k < 60 * 40; k++) { W.update(1 / 60); if (L.cars.filter(c => !c.hid).length >= n && k > 60 * 4) break; } frz(1); return (k / 60).toFixed(1) + ' s, out ' + L.cars.filter(c => !c.hid).length + ', miss ' + G.Occ.miss; }; 1`.replace(/\n/g, ' ');
export default {
  start: [...S.start, FRZ, LIB],
  shots: [
    { name: 'arrest-handcuffs-from-behind', note: 1, title: '🚔 The officer has stepped round the player and puts the handcuffs on from behind, hands at their wrists. They stood face to face with the arms out before', steps: ['scene(14, 12, 34)', 'till(L => L.cuff)', 'me(2.2, -.25, .8)', 'wait:7000'] },
    { name: 'arrest-walked-to-the-gate', note: 1, title: '🚶 The player walks on their own feet behind the officer, across the lawn to the gate of the lot; the patrol car waits on the street', steps: ['till((L, W) => L.cuff && W.p.z < 4, 40)', 'me(2.6, -.3, 1.2)', 'wait:7000'] },
    { name: 'arrest-in-by-the-back-door', note: 1, title: '🚪 In by the door of a back seat: the door is open and the player steps through it', steps: ['till((L, W, D) => D.tr && D.tr.k === "in" && D.tr.m > .3 && D.tr.m < .7, 60)', 'me(.6, -.2, 1.05)', 'wait:7000'] },
    { name: 'arrest-officers-at-their-doors', note: 1, title: '🚓 The officers get in by their own doors while the car stands: the door of a front seat is open and an officer steps through its opening', steps: ['till((L, W, D, u) => L.cops.some(q => q.cop === K && q.brd && q.brd.m > .25 && q.brd.m < .6), 40)', 'me(.5, -.2, 1.05)', 'wait:7000'] },
    { name: 'arrest-car-sets-off', note: 1, title: '🚓 Both officers are in, the doors are shut, and only now the car sets off for the station', steps: ['till((L, W, D, u) => !L.cops.some(q => q.cop === K) && K.lg && (K.lg.k === "go" || K.lg.k === "home") && Math.abs(K.v) > 3, 60)', 'me(.5, -.2, 1.05)', 'wait:6000'] },
    { name: 'arrest-out-of-a-taxi-by-the-door', note: 3, title: '🚕 Caught on the back seat of a car somebody else drives: the car stands, the door of the seat is open and the player steps out by it; the handcuffs come after that', steps: ['scene(6, null, 46, 1)', 'till((L, W, D) => D.tr && D.tr.k === "out" && D.tr.m > .3 && D.tr.m < .7, 10)', 'me(.7, -.2, 1.05)', 'wait:7000'] },
    { name: 'arrest-car-along-the-fence', note: 3, title: '🚪 A patrol car that stands along the fence of the lot: the officers get in on its free side, the driver across the seat, and nobody goes through the fence', steps: ['scene(14, 12, 34, 0, -6)', 'till(L => L.cops.some(q => q.brd && q.brd.via !== q.brd.seat && q.brd.m > .25 && q.brd.m < .6), 60)', 'me(.5, -.25, 1.2)', 'wait:7000'] },
    { name: 'station-cars-at-the-kerb', note: 4, title: '🏛️ Three patrol cars sent from the police station at once: they come into the world at the kerb of its street one after another, none in the wall, on the front or inside another', steps: ['kerb()', 'wait:45000', 'kerb()', 'wait:20000', 'sent(3)', 'wait:8000'] },
  ],
};
