// CrispBASIC Compact regression suite: the 23 programs in cases.mjs, exact output.
//   node compact/tests/run-tests.mjs host                  host build (compact/build/host/cbasic)
//   node compact/tests/run-tests.mjs compact/build/cpc     Z80 image on the chips CPC core (needs BW_CHIPS)
//   node compact/tests/run-tests.mjs compact/build/cpc-fw  firmware-hosted build, typed on the keyboard
//                                                          (needs BW_CHIPS and CPC_FIRMWARE)
// Several targets may be given; with none, `host` is used.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cases } from './cases.mjs';
import { locoCases } from './loco-cases.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const HOST = path.join(here, '..', 'build', 'host', 'cbasic');
const targets = process.argv.slice(2).length ? process.argv.slice(2) : ['host'];
let cpc = null, fw = null;
function clean(s) {
  return s.replace(/\r/g, '').split('\n').filter(l => l !== 'Ready' && l !== 'CrispBASIC Compact').join('\n');
}
let fails = 0, n = 0;
for (const t of targets) {
  let run, loco = false;   // targets built with CB_LOCO also run loco-cases.mjs
  if (t === 'host') loco = true;
  if (t === 'host') run = (text) => execFileSync(HOST, { input: text + '\n' }).toString('latin1');
  else if (fs.existsSync(path.join(t, 'banks.json')) && !fs.existsSync(path.join(t, 'lower.rom'))) {
    fw = fw || await import('../harness/cpc-fw.mjs');
    const img = fw.loadFwImage(t);
    loco = true;
    run = (text) => fw.runBasic(img, text + '\n');
  } else {
    cpc = cpc || await import('../harness/cpc.mjs');
    const img = cpc.loadImage(t);
    run = (text) => cpc.runBasic(img, text + '\n', { timing: false }).out;
  }
  for (const c of loco ? cases.concat(locoCases) : cases) {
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
