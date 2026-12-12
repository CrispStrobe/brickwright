// aout2prg.mjs IN.out OUT.prg START -- an ACK ack.out (led output, no
// relocations) as a C64 PRG: load address $0801, a one-line BASIC stub
// "10 SYS <START>", zeros up to START, then every initialised section at its
// base up to the last initialised byte. Sections below $0801 (the zero page
// pseudo registers of toolchains/ack/6502/c64head.s) must hold only zeros:
// they are set up at run time.
import fs from 'node:fs';
const [inp, outp, startArg] = process.argv.slice(2);
const start = Number(startArg);
const f = fs.readFileSync(inp);
const u16 = (o) => f[o] | f[o + 1] << 8, u32 = (o) => (u16(o) | u16(o + 2) << 16) >>> 0;
const nsect = u16(6);
const mem = new Uint8Array(0x10000); let end = start;
for (let i = 0; i < nsect; i++) {
  const o = 20 + 20 * i;
  const s = { base: u32(o), size: u32(o + 4), foff: u32(o + 8), flen: u32(o + 12) };
  if (!s.flen) continue;
  const bytes = f.subarray(s.foff, s.foff + s.flen);
  if (s.base < 0x0801) {
    if (bytes.some(b => b)) throw new Error(`section ${i} at ${s.base.toString(16)} has initialised bytes below $0801`);
    continue;
  }
  if (s.base < start) throw new Error(`section ${i} at ${s.base.toString(16)} overlaps the BASIC stub`);
  if (s.base + s.flen > 0xD000) throw new Error(`section ${i} ends at ${(s.base + s.flen).toString(16)}, above $CFFF`);
  mem.set(bytes, s.base); end = Math.max(end, s.base + s.flen);
}
const sys = String(start);
const stub = [0, 0, 10, 0, 0x9E, ...Buffer.from(sys, 'latin1'), 0, 0, 0];
const next = 0x0801 + 4 + 1 + sys.length + 1;
stub[0] = next & 255; stub[1] = next >> 8;
mem.set(stub, 0x0801);
const prg = Buffer.concat([Buffer.from([0x01, 0x08]), Buffer.from(mem.subarray(0x0801, end))]);
fs.writeFileSync(outp, prg);
