// node tests/run-tests.mjs [build/VARIANT ...]   (no args: host binary + build/default)
import { execFileSync } from 'node:child_process';
import { cases } from './cases.mjs';
const dirs = process.argv.slice(2);
const targets = dirs.length ? dirs : ['host', 'build/default'];
let cpc = null;
function clean(s) {
  return s.replace(/\r/g, '').split('\n').filter(l => l !== 'Ready' && l !== 'CrispBASIC Compact').join('\n');
}
let fails = 0, n = 0;
for (const t of targets) {
  let run;
  if (t === 'host') run = (text) => execFileSync('./host_basic', { input: text + '\n' }).toString('latin1');
  else {
    cpc = cpc || await import('../harness/cpc.mjs');
    const img = cpc.loadImage(t);
    run = (text) => cpc.runBasic(img, text + '\n', { timing: false }).out;
  }
  for (const c of cases) {
    n++;
    const got = clean(run(c.in));
    const want = c.out.replace(/\n$/, '') + (c.out ? '\n' : '');
    const g2 = got.replace(/\n+$/, '\n');
    if (g2 === want || (got === '' && want === '')) console.log(`ok   ${t}: ${c.name}`);
    else { fails++; console.log(`FAIL ${t}: ${c.name}\n  want ${JSON.stringify(want)}\n  got  ${JSON.stringify(g2)}`); }
  }
}
console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
