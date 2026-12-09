// CrispBASIC Compact regression suite: the 23 programs in cases.mjs, exact output.
//   node compact/tests/run-tests.mjs host                  host build (compact/build/host/cbasic)
//   node compact/tests/run-tests.mjs compact/build/cpc     Z80 image on the chips CPC core (needs BW_CHIPS)
// Several targets may be given; with none, `host` is used.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cases } from './cases.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const HOST = path.join(here, '..', 'build', 'host', 'cbasic');
const targets = process.argv.slice(2).length ? process.argv.slice(2) : ['host'];
let cpc = null;
function clean(s) {
  return s.replace(/\r/g, '').split('\n').filter(l => l !== 'Ready' && l !== 'CrispBASIC Compact').join('\n');
}
let fails = 0, n = 0;
for (const t of targets) {
  let run;
  if (t === 'host') run = (text) => execFileSync(HOST, { input: text + '\n' }).toString('latin1');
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
