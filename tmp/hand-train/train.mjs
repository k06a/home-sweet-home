// one train of every ready PR, built locally: node tmp/train.mjs <dir> <pr>...
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { combine, setW, REPO } from '../tools/queue.mjs';
const FIX = process.env.FIX ? (await import(path.resolve(process.env.FIX))).default : null;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const gh = p => JSON.parse(execFileSync('gh', ['api', p], { encoding: 'utf8', maxBuffer: 1 << 28 }));
const [dir, ...nums] = process.argv.slice(2);
git('fetch', '-q', 'origin', 'main', ...nums.map(n => `+refs/pull/${n}/head:refs/remotes/pr/${n}`));
if (fs.existsSync(dir)) { try { git('worktree', 'remove', '--force', dir); } catch (e) {} }
git('worktree', 'add', '-q', '--detach', dir, process.env.BASE || 'origin/main'); setW(dir);
fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
let cur = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim(); const prev = process.env.BASE && fs.existsSync(path.join(ROOT, 'tmp/train.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'tmp/train.json'), 'utf8')) : null, out = prev ? { ...prev, out: [] } : { base: cur, landed: [], out: [] };
const one = async n => {
  const P = gh(`repos/${REPO}/pulls/${n}`), t = Date.now();
  let r; try { r = await combine(cur, { number: +n, head: git('rev-parse', `refs/remotes/pr/${n}`), ref: P.head.ref, title: P.title }, { build: true, fix: FIX }); } catch (e) { r = { eject: 'error', files: [String(e.message).slice(0, 400)] }; execFileSync('git', ['reset', '-q', '--hard', cur], { cwd: dir }); try { execFileSync('git', ['merge', '--abort'], { cwd: dir, stdio: 'ignore' }); } catch (e2) {} execFileSync('git', ['clean', '-qfd', '-e', 'node_modules'], { cwd: dir }); }
  if (r.sha) { cur = r.sha; out.landed.push({ n: +n, builds: r.builds, title: P.title, head: P.head.sha, merged: r.merged }); console.log(`#${n}: in, builds ${r.builds.join(', ') || 'none'}${r.merged.length ? '; by meaning: ' + r.merged.join(', ') : ''} (${Math.round((Date.now() - t) / 1000)} s)`); return true; }
  console.log(`#${n}: ${r.skip || r.eject + ': ' + (r.files || []).join(', ')}`); return r.skip ? true : (r.why = r.eject + ': ' + (r.files || []).join(', '), out.last = r.why, false);
};
let left = []; for (const n of nums) if (!(await one(n))) left.push([n, out.last]);
out.out = left; out.tip = cur; git('branch', '-f', 'train-all', cur); fs.writeFileSync(path.join(ROOT, 'tmp/train.json'), JSON.stringify(out, null, 1)); console.log('tip', cur, 'left', JSON.stringify(left));
