// Accuracy of the 5-byte float maths vs IEEE double (host build of the same C code)
// node compact/tests/accuracy.mjs   (after sh compact/hal/host/build.sh)
import { execFileSync } from 'node:child_process';
const fns = { SIN: Math.sin, COS: Math.cos, SQR: Math.sqrt, EXP: Math.exp, LOG: Math.log };
const xs = { SIN: [], COS: [], SQR: [], EXP: [], LOG: [] };
for (let i = 1; i <= 60; i++) {
  const x = (i * 0.37) - 11; xs.SIN.push(x); xs.COS.push(x);
  xs.SQR.push(i * i * 0.731); xs.EXP.push(i / 3 - 10); xs.LOG.push(i * 1.7);
}
let prog = '';
for (const [f, a] of Object.entries(xs)) for (const x of a) prog += `PRINT ${f}(${x})\n`;
const out = execFileSync(new URL('../build/host/cbasic', import.meta.url).pathname, { input: prog }).toString().split('\n').filter(l => l && l !== 'Ready' && !l.startsWith('Crisp')).map(Number);
let k = 0;
for (const [f, a] of Object.entries(xs)) {
  let worst = 0;
  for (const x of a) { const want = fns[f](x), got = out[k++]; const err = Math.abs(got - want) / Math.max(Math.abs(want), (f === 'SIN' || f === 'COS') ? 1 : 1e-30); if (err > worst) worst = err; }
  console.log(f.padEnd(4), (f === 'SIN' || f === 'COS') ? 'max abs err' : 'max rel err', worst.toExponential(2), '~', (-Math.log10(worst)).toFixed(1), 'digits');
}
