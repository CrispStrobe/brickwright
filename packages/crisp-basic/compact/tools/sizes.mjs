// node tools/sizes.mjs build/VARIANT [--json]  -- code size per module + SDCC runtime
import fs from 'node:fs';
import path from 'node:path';
export function sizes(dir) {
  const mods = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.rel'))) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8');
    let n = 0;
    for (const m of txt.matchAll(/^A (_CODE|_HOME|_INITIALIZER|_GSINIT|_GSFINAL|_HEADER\d*) size ([0-9A-F]+)/gm)) n += parseInt(m[2], 16);
    mods[f.replace('.rel', '')] = n;
  }
  const map = fs.readFileSync(path.join(dir, 'cbasic.map'), 'utf8');
  const areas = {};
  for (const m of map.matchAll(/^(_CODE|_HOME|_INITIALIZER|_GSINIT|_GSFINAL|_HEADER\d*)\s+[0-9A-F]{8}\s+([0-9A-F]{8})/gm)) areas[m[1]] = parseInt(m[2], 16);
  const total = Object.values(areas).reduce((a, b) => a + b, 0);
  // library modules: symbols whose module is not one of ours
  const ours = new Set(Object.keys(mods));
  const syms = [...map.matchAll(/^\s+([0-9A-F]{8})\s+(\S+)\s+(\S+)\s*$/gm)]
    .map(m => [parseInt(m[1], 16), m[2], m[3]]).filter(s => s[0] < 0x8000).sort((a, b) => a[0] - b[0]);
  const lib = {};
  const codeEnd = Math.max(...[...map.matchAll(/^(_CODE|_HOME|_GSFINAL|_GSINIT|_INITIALIZER)\s+([0-9A-F]{8})\s+([0-9A-F]{8})/gm)].map(m => parseInt(m[2], 16) + parseInt(m[3], 16)));
  for (let i = 0; i < syms.length; i++) {
    const [a, , mod] = syms[i];
    if (ours.has(mod)) continue;
    let j = i + 1; while (j < syms.length && syms[j][2] === mod) j++;
    const end = j < syms.length ? syms[j][0] : codeEnd;
    lib[mod] = (lib[mod] || 0) + (end - a);
    i = j - 1;
  }
  const libTotal = total - Object.values(mods).reduce((a, b) => a + b, 0);
  return { total, modules: mods, libTotal, lib };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const s = sizes(process.argv[2]);
  if (process.argv.includes('--json')) console.log(JSON.stringify(s));
  else {
    for (const [k, v] of Object.entries(s.modules).sort((a, b) => b[1] - a[1])) console.log(k.padEnd(16), v);
    console.log('SDCC runtime'.padEnd(16), s.libTotal, JSON.stringify(s.lib));
    console.log('TOTAL'.padEnd(16), s.total);
  }
}
