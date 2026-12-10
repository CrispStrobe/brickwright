// run.mjs -- the toolchain comparison runner: the regression suite
// (tests/cases.mjs), the accuracy check (as tests/accuracy.mjs, but on the
// emulated machine) and the benchmarks (bench/programs.mjs) on one image.
//
//   node compact/toolchains/run.mjs DIR [--suite] [--accuracy] [--bench] [--only BM1,BM2] [--json FILE]
//
// DIR holds either an SDCC build (cbasic.map + cbasic.full, as hal/cpc/build.sh
// writes it), a cc65 build (cbasic.prg + cbasic.lbl, as hal/c64/build.sh), or
// any other compiler's image described by DIR/image.json:
//   {"machine": "cpc", "bin": "cbasic.bin", "mark": <addr of hal_mark>}
//       a flat Z80 image loaded at 0 (the harness/cpc.mjs machine: the first
//       16 KiB are also the lower ROM, the startup switches ROMs off; console
//       rings at &BD00-&BFFF as in hal/cpc/hal_cpc.c)
//   {"machine": "c64", "prg": "cbasic.prg", "mark": <addr>, "waiting": <addr or -1>}
//       a C64 program with a BASIC SYS stub (harness/c64.mjs: KERNAL CHRIN
//       input, capture ring in the cassette buffer as in hal/c64/hal_c64.c)
// Needs BW_CHIPS (and C64_ROMS for the C64), like the harnesses. The accuracy
// check needs the host build (sh compact/hal/host/build.sh) for the
// bit-identity column.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cases } from '../tests/cases.mjs';
import { programs } from '../bench/programs.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const dir = args.find(a => !a.startsWith('--') && !/^BM|,/.test(a));
const flag = (f) => args.includes(f);
const opt = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const all = !flag('--suite') && !flag('--accuracy') && !flag('--bench');

let desc = null;
if (fs.existsSync(path.join(dir, 'image.json'))) desc = JSON.parse(fs.readFileSync(path.join(dir, 'image.json'), 'utf8'));
else if (fs.existsSync(path.join(dir, 'cbasic.map')) && fs.existsSync(path.join(dir, 'cbasic.full'))) desc = { machine: 'cpc', sdcc: true };
else if (fs.existsSync(path.join(dir, 'cbasic.lbl'))) desc = { machine: 'c64', cc65: true };
else throw new Error(`${dir}: no image.json, SDCC map or cc65 label file`);

const H = desc.machine === 'cpc' ? await import('../harness/cpc.mjs') : await import('../harness/c64.mjs');
let img;
if (desc.sdcc || desc.cc65) img = H.loadImage(dir);
else if (desc.machine === 'cpc') {
  const bytes = new Uint8Array(fs.readFileSync(path.join(dir, desc.bin)));
  img = { bytes, codeEnd: bytes.length, mark: desc.mark };
} else {
  img = { prg: new Uint8Array(fs.readFileSync(path.join(dir, desc.prg))), mark: desc.mark, waiting: desc.waiting ?? -1 };
}
const run = (text, o = {}) => H.runBasic(img, text, o);
const clean = (s) => s.replace(/\r/g, '').split('\n').filter(l => l !== 'Ready' && l !== 'CrispBASIC Compact').join('\n');
const res = { dir: path.relative(path.join(here, '..', '..'), path.resolve(dir)), machine: desc.machine };

if (all || flag('--suite')) {
  let pass = 0; const failed = [];
  for (const c of cases) {
    let got;
    try { got = clean(run(c.in + '\n', { timing: false, maxSeconds: 300 }).out); } catch (e) { got = 'EXC ' + e.message; }
    const want = c.out.replace(/\n$/, '') + (c.out ? '\n' : '');
    const g2 = got.replace(/\n+$/, '\n');
    if (g2 === want || (got === '' && want === '')) pass++;
    else { failed.push(c.name); console.error(`FAIL ${c.name}\n  want ${JSON.stringify(want).slice(0, 300)}\n  got  ${JSON.stringify(g2).slice(0, 300)}`); }
  }
  res.suite = { pass, total: cases.length, failed };
  console.log(`suite ${pass}/${cases.length}${failed.length ? ' failed: ' + failed.join(', ') : ''}`);
}

if (all || flag('--accuracy')) {
  // the inputs of tests/accuracy.mjs
  const fns = { SIN: Math.sin, COS: Math.cos, SQR: Math.sqrt, EXP: Math.exp, LOG: Math.log };
  const xs = { SIN: [], COS: [], SQR: [], EXP: [], LOG: [] };
  for (let i = 1; i <= 60; i++) {
    const x = (i * 0.37) - 11; xs.SIN.push(x); xs.COS.push(x);
    xs.SQR.push(i * i * 0.731); xs.EXP.push(i / 3 - 10); xs.LOG.push(i * 1.7);
  }
  let prog = '';
  for (const [f, a] of Object.entries(xs)) for (const x of a) prog += `PRINT ${f}(${x})\n`;
  const lines = (s) => s.split('\n').filter(l => l && l !== 'Ready' && !l.startsWith('Crisp'));
  const got = lines(run(prog, { timing: false, maxSeconds: 600 }).out);
  const hostBin = path.join(here, '..', 'build', 'host', 'cbasic');
  const host = fs.existsSync(hostBin) ? lines(execFileSync(hostBin, { input: prog }).toString('latin1')) : null;
  const acc = {}; let k = 0;
  for (const [f, a] of Object.entries(xs)) {
    let worst = 0;
    for (const x of a) {
      const want = fns[f](x), g = Number(got[k++]);
      const err = Number.isFinite(g) ? Math.abs(g - want) / Math.max(Math.abs(want), (f === 'SIN' || f === 'COS') ? 1 : 1e-30) : Infinity;
      if (err > worst) worst = err;
    }
    acc[f] = +(-Math.log10(worst)).toFixed(1);
  }
  const same = host ? got.filter((l, i) => l === host[i]).length : null;
  res.accuracy = { digits: acc, identicalToHost: same, lines: got.length, expected: 300 };
  console.log('accuracy (digits)', JSON.stringify(acc), host ? `identical to host: ${same}/300` : '');
}

if (all || flag('--bench')) {
  const only = opt('--only') ? opt('--only').split(',') : ['BM1', 'BM2', 'BM3', 'BM4', 'BM5', 'BM6', 'BM7', 'BM8'];
  res.bench = {}; res.cpuHz = H.CPU_HZ;
  for (const name of only) {
    let t = null;
    try {
      const r = run(programs[name] + '\nRUN\n');
      if (r.intervals.length && !/error|range|TIMEOUT/i.test(r.out)) t = r.intervals[0];
      else console.error(name, JSON.stringify(r.out.slice(0, 200)));
    } catch (e) { console.error(name, e.message); }
    res.bench[name] = t;
    console.log(name.padEnd(5), t === null ? 'failed' : `${t} ticks ${(t / H.CPU_HZ).toFixed(3)} s`);
  }
}
if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(res, null, 1) + '\n');
