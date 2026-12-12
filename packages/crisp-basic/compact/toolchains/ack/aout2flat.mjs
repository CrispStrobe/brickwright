// aout2flat.mjs IN.out OUT.bin -- an ACK ack.out (led output, no relocations)
// as a flat memory image from address 0: every section's initialised bytes at
// its base, zeros in between, up to the end of the last initialised byte.
// Used instead of aslod when the sections are not contiguous (the CPC map of
// toolchains/ack/z80/build.sh: text at 0, rom/data/bss above the console rings).
import fs from 'node:fs';
const [inp, outp] = process.argv.slice(2);
const f = fs.readFileSync(inp);
const u16 = (o) => f[o] | f[o + 1] << 8, u32 = (o) => (u16(o) | u16(o + 2) << 16) >>> 0;
const nsect = u16(6);
let end = 0; const sects = [];
for (let i = 0; i < nsect; i++) {
  const o = 20 + 20 * i;
  const s = { base: u32(o), size: u32(o + 4), foff: u32(o + 8), flen: u32(o + 12) };
  sects.push(s);
  if (s.flen) end = Math.max(end, s.base + s.flen);
}
if (end > 0x10000) throw new Error('image above 64 KiB');
const img = new Uint8Array(end);
for (const s of sects) if (s.flen) img.set(f.subarray(s.foff, s.foff + s.flen), s.base);
fs.writeFileSync(outp, img);
console.log(sects.map((s, i) => `${i}: ${s.base.toString(16)} size ${s.size} init ${s.flen}`).join('\n'));
