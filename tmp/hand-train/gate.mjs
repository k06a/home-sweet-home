// two PRs took the same generator number: this one moves to the next. FROM=71 TO=72 (gw), the PR's own lines only.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const FROM = +process.env.FROM, TO = +process.env.TO, RX = new RegExp(`(\\bgw:? ?|_GW = )${FROM}\\b`, 'g');
const SKIP = f => /^(index\.html|version\.json|build\/notes\.mjs|src\/game\/75_seed\.js|tools\/gen\/golden\.json)$/.test(f);
export default {
  pre({ W, base, cur, head, git, show }) {
    const U = git('diff', '--name-only', '--diff-filter=U').split('\n').filter(Boolean);
    // 75_seed.js: main's, the PR's comment before GENV under the new number, GENV one up
    // (hunks: the last one is the PR's own block before GENV; an earlier one that only rewords comment lines is laid over the train's text)
    const hunks = git('diff', '-U0', base, head, '--', 'src/game/75_seed.js').split('\n@@').slice(1).map(h => h.split('\n').slice(1).filter(l => /^[+-]/.test(l)));
    const reword = hunks.slice(0, -1), d = hunks.length ? hunks[hunks.length - 1] : [];
    for (const h of reword) if (h.some(l => !l.slice(1).startsWith('//')) || !h.some(l => l[0] === '-')) throw new Error('75_seed.js: more than comments reworded in this PR');
    const add = d.filter(l => l[0] === '+').map(l => l.slice(1)), del = d.filter(l => l[0] === '-');
    const hasG = del.length === 1 && /^-const GENV = /.test(del[0]) && /^const GENV = /.test(add[add.length - 1]);   // (a PR that merged main in keeps main's GENV and only adds its comment)
    if ((!hasG && del.length) || (hasG ? add.slice(0, -1) : add).some(l => !l.startsWith('//'))) throw new Error('75_seed.js: more than a comment and GENV in this PR');
    if (!hasG) add.push('');
    let S = show(cur, 'src/game/75_seed.js'); const m = /^const GENV = \{ gh: (\d+), gl: (\d+), gw: (\d+) \};$/m.exec(S);
    if (!m || +m[3] !== TO - 1) throw new Error('GENV of the train is not ' + (TO - 1) + ': ' + (m && m[0]));
    for (const h of reword) { const from = h.filter(l => l[0] === '-').map(l => l.slice(1)).join('\n'), to = h.filter(l => l[0] === '+').map(l => l.slice(1)).join('\n'); if (S.split(from).length !== 2) throw new Error('75_seed.js: the reworded comment is not once in the train: ' + from.slice(0, 80)); S = S.replace(from, () => to); console.log('  reworded: 75_seed.js, ' + from.split('\n').length + ' lines'); }
    S = S.replace(m[0], add.slice(0, -1).map(l => l.replace(RX, '$1' + TO)).join('\n') + `\nconst GENV = { gh: ${m[1]}, gl: ${m[2]}, gw: ${TO} };`);
    fs.writeFileSync(path.join(W, 'src/game/75_seed.js'), S); git('add', '--', 'src/game/75_seed.js');
    // the golden hashes: main's now, the PR's new worlds are hashed in post()
    if (U.includes('tools/gen/golden.json')) git('checkout', cur, '--', 'tools/gen/golden.json');
    // the list of golden worlds: both took the end of it, main's first
    const done = new Set();
    if (U.includes('tools/gen/golden.mjs')) {
      const tmp = fs.mkdtempSync('/tmp/gm-'), w = (n, t) => { fs.writeFileSync(path.join(tmp, n), t); return path.join(tmp, n); };
      const r = execFileSync('git', ['merge-file', '-p', '--union', w('m', show(cur, 'tools/gen/golden.mjs')), w('b', show(base, 'tools/gen/golden.mjs')), w('p', show(head, 'tools/gen/golden.mjs'))], { encoding: 'utf8' });
      fs.writeFileSync(path.join(W, 'tools/gen/golden.mjs'), r); done.add('tools/gen/golden.mjs');
    }
    // the PR's own lines that name the number, in the files it touched
    for (const f of git('diff', '--name-only', base, head).split('\n').filter(f => f && !SKIP(f))) {
      const fp = path.join(W, f); if (!fs.existsSync(fp)) continue;
      const mine = new Set(git('diff', '-U0', base, head, '--', f).split('\n').filter(l => /^\+[^+]/.test(l) || l === '+').map(l => l.slice(1)).filter(l => RX.test(l) | (RX.lastIndex = 0)));
      if (!mine.size) continue; let k = 0;
      const t = fs.readFileSync(fp, 'utf8').split('\n').map(l => mine.has(l) ? (k++, l.replace(RX, '$1' + TO)) : l).join('\n');
      fs.writeFileSync(fp, t); console.log(`  gate ${FROM} → ${TO}: ${f}, ${k} lines`); if (!U.includes(f) || done.has(f)) git('add', '--', f); done.delete(f);
    }
    for (const f of done) git('add', '--', f);
  },
  post({ W, cur, git }) {
    // what merged as text but not as meaning: [file, from, to] (SUBS, a JSON list)
    for (const [f, a, b] of JSON.parse(process.env.SUBS || '[]')) { const fp = path.join(W, f), t = fs.readFileSync(fp, 'utf8'); if (t.split(a).length !== 2) throw new Error('SUBS: not once in ' + f + ': ' + a); fs.writeFileSync(fp, t.replace(a, () => b)); git('add', '--', f); console.log('  by hand: ' + f); }

    execFileSync('node', ['tools/gen.test.mjs', 'golden'], { cwd: W, env: { ...process.env, UPDATE: 'new' }, stdio: ['ignore', 2, 2] });
    const d = git('diff', '--numstat', cur, '--', 'tools/gen/golden.json'); console.log('  golden: ' + d.replace(/\s+/g, ' '));
    git('add', '--', 'tools/gen/golden.json');   // (the tool writes the worlds of its list: hashes of worlds below the floor leave the file)
  },
};
