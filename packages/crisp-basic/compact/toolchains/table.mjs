// table.mjs -- the result tables of TOOLCHAINS.md from the measurements in
// compact/toolchains/results (NAME.json: run.mjs output plus the build's
// sizes.json and a note):
//   node compact/toolchains/table.mjs z80|6502
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const R = path.join(here, 'results');
const cpu = process.argv[2] || 'z80';
const all = fs.readdirSync(R).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')))
  .filter(r => r.cpu === cpu).sort((a, b) => a.order - b.order);
const MODS = ['fp', 'fpio', 'fmath', 'fconsts', 'strs', 'expr', 'stmt', 'prog', 'token', 'repl', 'out', 'machine'];
const BMS = ['BM1', 'BM2', 'BM3', 'BM4', 'BM5', 'BM6', 'BM7', 'BM8'];
const out = [];
const row = (cells) => out.push('| ' + cells.join(' | ') + ' |');
// sizes
row(['build', ...MODS, 'HAL', 'core sum', 'image total', 'builds?']);
row(Array(MODS.length + 5).fill('---').map((s, i) => i ? '---:' : s));
for (const r of all) {
  const m = r.sizes?.modules || {};
  const hal = m.hal_cpc ?? m.hal_c64 ?? '';
  const sum = MODS.reduce((s, k) => s + (m[k] || 0), 0);
  row([r.label, ...MODS.map(k => m[k] ?? ''), hal, sum || '', r.sizes?.total ?? '', r.builds]);
}
out.push('');
// run results
const base = all.find(r => r.baseline);
row(['build', 'suite', 'accuracy SIN/COS/SQR/EXP/LOG (digits)', '= host', ...BMS, 'BM1-8 vs ' + (base ? base.label : '-')]);
row(Array(BMS.length + 5).fill('---').map((s, i) => i ? '---:' : s));
for (const r of all) {
  const hz = r.cpuHz || (cpu === 'z80' ? 4e6 : 985248);
  const suite = r.suite ? `${r.suite.pass}/${r.suite.total}` : '-';
  const acc = r.accuracy ? ['SIN', 'COS', 'SQR', 'EXP', 'LOG'].map(k => r.accuracy.digits[k] ?? 'fail').join(' / ') : '-';
  const same = r.accuracy ? `${r.accuracy.identicalToHost}/300` : '-';
  const valid = r.suite && r.suite.pass === r.suite.total;
  const bm = BMS.map(k => r.bench && r.bench[k] != null ? (r.bench[k] / hz).toFixed(2) + (valid ? '' : '*') : '-');
  let ratio = '-';
  if (base && r.bench && BMS.every(k => r.bench[k] && base.bench[k])) {
    const t = BMS.reduce((s, k) => s + r.bench[k], 0), b = BMS.reduce((s, k) => s + base.bench[k], 0);
    ratio = (t / b).toFixed(2) + 'x' + (valid ? '' : '*');
  }
  row([r.label, suite, acc, same, ...bm, ratio]);
}
console.log(out.join('\n'));
