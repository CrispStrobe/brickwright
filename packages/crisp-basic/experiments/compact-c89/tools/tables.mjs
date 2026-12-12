// node tools/tables.mjs  -- markdown tables from results/*.json
import fs from 'node:fs';
import { published } from '../bench/programs.mjs';
const V = (process.env.VARIANTS || 'default size speed alloc cc0 asm asm-size asm-alloc asm-opt').split(' ');
const flags = { default: '(none; sdcccall(1))', size: '--opt-code-size', speed: '--opt-code-speed', alloc: '--max-allocs-per-node 100000', cc0: '--sdcccall 0', asm: '-DFP_ASM (asm float core)', 'asm-size': '-DFP_ASM --opt-code-size', 'asm-alloc': '-DFP_ASM --max-allocs-per-node 100000', 'asm-opt': '-DFP_ASM + 3 C hot-path fixes (results/opt-eval.patch)' };
const rd = (f) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
const S = {}, B = {};
for (const v of V) { S[v] = rd(`results/${v}.sizes.json`); B[v] = rd(`results/${v}.bench.json`); }
const vs = V.filter(v => S[v]);
const mods = ['token', 'stmt', 'expr', 'strs', 'fp', 'fp_z80', 'fpio', 'fmath', 'fconsts', 'hal_cpc', 'crt0'];
let o = '### Code size (bytes)\n\n| module | ' + vs.join(' | ') + ' |\n|---|' + vs.map(() => '---:').join('|') + '|\n';
for (const m of mods) o += `| ${m} | ` + vs.map(v => S[v].modules[m] ?? '-').join(' | ') + ' |\n';
o += '| SDCC runtime | ' + vs.map(v => S[v].libTotal).join(' | ') + ' |\n';
o += '| **total** | ' + vs.map(v => `**${S[v].total}**`).join(' | ') + ' |\n';
o += '| fits | ' + vs.map(v => S[v].total <= 16384 ? '16K' : S[v].total <= 32768 ? '32K' : '>32K').join(' | ') + ' |\n\n';
o += 'Flags: ' + vs.map(v => `\`${v}\` = ${flags[v]}`).join('; ') + '\n\n';
const bv = V.filter(v => B[v]);
if (bv.length) {
  o += '### Speed (seconds of CPC 6128 time, 4 MHz incl. wait states)\n\n| benchmark | ' + bv.join(' | ') + ' | Locomotive | BBC | Spectrum | C64 |\n|---|' + bv.map(() => '---:').join('|') + '|---:|---:|---:|---:|\n';
  for (const k of Object.keys(B[bv[0]])) {
    o += `| ${k} | ` + bv.map(v => (B[v][k] / 4e6).toFixed(2)).join(' | ') + ' | ' + ['CPC', 'BBC', 'Spectrum', 'C64'].map(m => published[m][k] ?? '').join(' | ') + ' |\n';
  }
  o += '\n### Ratio to Locomotive BASIC (published CPC times; >1 = slower)\n\n| benchmark | ' + bv.join(' | ') + ' |\n|---|' + bv.map(() => '---:').join('|') + '|\n';
  const gm = {};
  for (const k of Object.keys(published.CPC)) {
    o += `| ${k} | ` + bv.map(v => { const r = B[v][k] / 4e6 / published.CPC[k]; gm[v] = (gm[v] || 0) + Math.log(r); return r.toFixed(2); }).join(' | ') + ' |\n';
  }
  o += '| geo-mean BM1-7 | ' + bv.map(v => { let s = 0; for (let i = 1; i <= 7; i++) s += Math.log(B[v]['BM' + i] / 4e6 / published.CPC['BM' + i]); return Math.exp(s / 7).toFixed(2); }).join(' | ') + ' |\n';
  o += '\n### Raw CPU ticks\n\n| benchmark | ' + bv.join(' | ') + ' |\n|---|' + bv.map(() => '---:').join('|') + '|\n';
  for (const k of Object.keys(B[bv[0]])) o += `| ${k} | ` + bv.map(v => B[v][k]).join(' | ') + ' |\n';
}
console.log(o);
