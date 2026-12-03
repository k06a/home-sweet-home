// v516: ten more odds and ends of the land (33_odds.js, GENV.gw 90, ODDS2_GW), each in a world where it stands near the house:
// igloo, bones of an ancient beast, overgrown pyramid, mushroom house, stone head, hunter's high seat, meteorite crater,
// woodcutter's glade, summit flags, sandcastle.
import { game, view } from './lib.mjs';
const SET = '(()=>{ G.Quality.lock = 3; G.Fp.on = false; G.Law.harm = () => false; G.Walk.dayT = 600; G.Wx.hold = 0; G.Wx.bolts.length = 0; G.Wx.setMode(1); return 1 })()';
// the camera dist cells from the thing of that kind nearest to (X, Z), hgt cells over the ground there, at angle ang off the thing's
// front (0: straight before it, to the side it turns its door, face or stair to)
const look = (kind, X, Z, dist, hgt, ang = .6, up = 3) => view(`G=>{ const T = G.Walk.w.T, o = G.Odds.near(T, '${kind}', ${X}, ${Z}, 400) || G.Odds.near(T, '${kind}', 0, 0, 2400);
  const dc = [1, 0, -1, 0][o.d], ds = [0, 1, 0, -1][o.d], c = Math.cos(${ang}) * ${dist}, s = Math.sin(${ang}) * ${dist}, x = o.x + ds * c + dc * s, z = o.z - dc * c + ds * s, y = Math.max(o.y, T.at(x, z)) + ${hgt};
  return [x, z, y, Math.atan2(o.x - x, o.z - z), -Math.atan2(y - o.y - ${up}, ${dist})] }`, 0, 20000, true);
const P = (site, biome) => ({ type: 'any', site, biome, town: 1 });
const SNOW = [...game(P(['mount', 'lake'], 'snow'), 11077), SET], SEA = [...game(P(['sea'], 'tropic'), 7777), SET];
export default {
  scenes: [
    // two shots a browser (far jumps in one page pile up land to load on the release runner)
    { id: 'snow', start: SNOW, shots: [
      { name: 'igloo', note: 1, title: '🧊 An igloo: a dome of snow blocks with an entrance tunnel, a bench with a fur and a lamp inside', steps: look('igloo', -54, -584, 34, 12, .7, 5) },
      { name: 'woodcutters-glade', note: 1, title: "🪓 A woodcutter's glade: stumps, a stack of logs between stakes, a sawhorse, an axe in the block, a felled trunk", steps: look('logs', -583, -141, 24, 11, .5) },
    ] },
    { id: 'snow-b', start: SNOW, shots: [
      { name: 'summit-flags', note: 1, title: '🚩 Summit flags: a pile of stones, a pole and strings of flags on the top of a mountain', steps: look('peak', 258, 907, 24, 7, .6, 6) },
      { name: 'mushroom-house', note: 1, title: '🛖 A mushroom house: a door and lit windows in the stalk, a spotted cap, a chimney', steps: look('mhouse', 49, -900, 30, 9, .5, 8) },
    ] },
    { id: 'jungle', start: SEA, shots: [
      { name: 'overgrown-pyramid', note: 1, title: '🛕 An overgrown pyramid in the jungle: three tiers, a stair up the front, a shrine with a golden idol', steps: look('temple', 589, -123, 42, 18, .45, 10) },
      { name: 'stone-head', note: 1, title: '🗿 A stone head sunk to the neck and leaning, moss on its crown', steps: look('head', -210, -216, 26, 10, .5, 9) },
    ] },
    { id: 'jungle-b', start: SEA, shots: [
      { name: 'sandcastle', note: 1, title: '🏰 A sandcastle on a beach: towers, battlements, a keep with a flag, a moat, the bucket and the spade', steps: look('castle', 1165, 221, 17, 8, .6, 2) },
      { name: 'high-seat', note: 1, title: "🪜 A hunter's high seat at the edge of a forest: a cabin on four legs with a ladder", steps: look('hide', -1175, -1150, 30, 14, .6, 14) },
    ] },
    { id: 'desert', start: [...game(P(['sea'], 'desert'), 5150), SET], shots: [
      { name: 'ancient-bones', note: 1, title: '🦴 The bones of an ancient beast in the desert: ribs, the spine, the tail and the skull', steps: look('fossil', -24, -441, 34, 12, .5, 4) },
      { name: 'meteorite-crater', note: 1, title: '☄️ A meteorite crater: a scorched bowl with a raised rim and the stone in the middle, its veins still glowing', steps: look('meteor', -1093, -279, 26, 14, .6, 0) },
    ] },
  ],
};
