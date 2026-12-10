// node compact/tools/bench-table.mjs LABEL=results.json ...
// Markdown table (seconds of CPC time, ratio to published Locomotive BASIC times)
// from `node compact/bench/run-bench.mjs DIR --json` outputs.
import fs from 'node:fs';
import { published } from '../bench/programs.mjs';
const cols = process.argv.slice(2).map(a => { const i = a.indexOf('='); return [a.slice(0, i), JSON.parse(fs.readFileSync(a.slice(i + 1), 'utf8'))]; });
const names = Object.keys(cols[0][1]);
const loco = published.CPC;
const s = (t) => (t / 4e6).toFixed(2);
const rows = [`| benchmark | ${cols.map(c => c[0] + ' (s)').join(' | ')} | Locomotive (s) | ${cols.map(c => c[0] + ' / Loco').join(' | ')} |`,
  `|---|${cols.map(() => '---:').join('|')}|---:|${cols.map(() => '---:').join('|')}|`];
for (const n of names) {
  rows.push(`| ${n} | ${cols.map(c => s(c[1][n])).join(' | ')} | ${loco[n] ?? ''} | ${cols.map(c => loco[n] ? (c[1][n] / 4e6 / loco[n]).toFixed(2) : '').join(' | ')} |`);
}
const bm = ['BM1', 'BM2', 'BM3', 'BM4', 'BM5', 'BM6', 'BM7'];
const geo = (c) => Math.exp(bm.reduce((a, k) => a + Math.log(c[k] / 4e6 / loco[k]), 0) / bm.length).toFixed(2);
rows.push(`| geo-mean BM1-7 vs Locomotive | ${cols.map(() => '').join(' | ')} | | ${cols.map(c => '**' + geo(c[1]) + '**').join(' | ')} |`);
console.log(rows.join('\n'));
