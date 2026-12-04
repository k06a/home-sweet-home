// The first place two plans of a settlement differ, as a path ('' when they are the same): tools/planx.test.mjs (node) and
// tools/planfact.test.mjs (in the page: the function goes there as text, so it leans on nothing outside itself).
// Functions are not compared, nor the fields that stay behind when a plan crosses threads (Settle.cross, src/game/34_settle.js): the
// land and the settlement it hangs on, the toolkit of its squares, the function of its districts, the dice of its districts.
export const differ = (a, b, p, seen) => {
  const SKIP = ['L', 's', '_pk', 'zoneAt'], is = (o, n) => Object.prototype.toString.call(o) === '[object ' + n + ']', differ = (a, b, p) => {   // (is: a map of another realm is a map too, a node vm's)
    if (a === b) return ''; if (typeof a !== typeof b || a === null || b === null) return `${p}: ${String(a).slice(0, 30)} against ${String(b).slice(0, 30)}`;
    if (typeof a === 'function') return ''; if (typeof a !== 'object') return Number.isNaN(a) && Number.isNaN(b) ? '' : `${p}: ${a} against ${b}`;
    if (seen.get(a) === b) return ''; seen.set(a, b);
    if (ArrayBuffer.isView(a)) { if (a.constructor.name !== b.constructor.name || a.length !== b.length) return `${p}: an array of another kind or length`; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return `${p}[${i}]: ${a[i]} against ${b[i]}`; return ''; }
    if (is(a, 'Map')) { if (!is(b, 'Map') || a.size !== b.size) return `${p}: a map of another size`; for (const [k, v] of a) { const d = differ(v, b.get(k), `${p}<${k}>`); if (d) return d; } return ''; }
    if (is(a, 'Set')) { if (!is(b, 'Set') || a.size !== b.size) return `${p}: a set of another size`; for (const v of a) if (typeof v !== 'object' && !b.has(v)) return `${p}: a set without ${v}`; return ''; }
    if (Array.isArray(a)) { if (!Array.isArray(b) || a.length !== b.length) return `${p}: a list of ${a.length} against ${b && b.length}`; for (let i = 0; i < a.length; i++) { const d = differ(a[i], b[i], `${p}[${i}]`); if (d) return d; } return ''; }
    const ka = Object.keys(a).filter(k => !SKIP.includes(k) && typeof a[k] !== 'function'), kb = Object.keys(b).filter(k => !SKIP.includes(k) && typeof b[k] !== 'function');
    if (ka.length !== kb.length) return `${p}: fields ${ka.filter(k => !kb.includes(k)).concat(kb.filter(k => !ka.includes(k)).map(k => '+' + k)).join(' ')}`;
    for (const k of ka) { if (p === 'P.urb' && k === 'R') continue; const d = differ(a[k], b[k], `${p}.${k}`); if (d) return d; }
    return '';
  };
  return differ(a, b, p);
};
