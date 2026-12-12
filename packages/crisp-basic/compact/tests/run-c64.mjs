// CrispBASIC Compact on the Commodore 64: the 23 regression programs of cases.mjs
// on compact/build/c64/cbasic.prg inside the floooh/chips C64 core, booted on
// Pascual's BASIC + KERNAL, plus C64-specific checks (start-up via RUN from
// BASIC, screen output, PEEK/POKE, RUN/STOP).
//   BW_CHIPS=... C64_ROMS=... node compact/tests/run-c64.mjs [compact/build/c64]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cases } from './cases.mjs';
import * as c64 from '../harness/c64.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = process.argv[2] || path.join(here, '..', 'build', 'c64');
const img = c64.loadImage(dir);
function clean(s) {
  return s.replace(/\r/g, '').split('\n').filter(l => l !== 'Ready' && l !== 'CrispBASIC Compact').join('\n');
}
let fails = 0, n = 0;
function check(name, ok, detail) {
  n++;
  if (ok) console.log(`ok   c64: ${name}`);
  else { fails++; console.log(`FAIL c64: ${name}\n  ${detail}`); }
}
for (const c of cases) {
  const long = c.in.split('\n').find(l => l.length > 79);
  if (long) { check(c.name, false, `line longer than the C64 screen editor's 80 columns: ${long}`); continue; }
  const got = clean(c64.runBasic(img, c.in + '\n', { timing: false }).out);
  const want = c.out.replace(/\n$/, '') + (c.out ? '\n' : '');
  const g2 = got.replace(/\n+$/, '\n');
  check(c.name, g2 === want || (got === '' && want === ''), `want ${JSON.stringify(want)}\n  got  ${JSON.stringify(g2)}`);
}

// Start-up: Pascual's BASIC RUNs the PRG's SYS stub; Compact clears the screen,
// switches to the lower/upper case set and prints its banner via CHROUT.
{
  const r = c64.runBasic(img, 'PRINT "Hello, C64";6*7\n', { timing: false, screen: true });
  const scr = r.screen;
  check('starts from BASIC via RUN (capture)', r.out.startsWith('CrispBASIC Compact\nReady\nHello, C64 42 \n'), JSON.stringify(r.out));
  check('screen RAM shows banner and output', scr[0] === 'CrispBASIC Compact' && scr[1] === 'Ready' &&
    scr[2] === 'PRINT "Hello, C64";6*7' && scr[3] === 'Hello, C64 42', JSON.stringify(scr.slice(0, 5)));
}
// PEEK/POKE: border colour register, screen RAM, cassette-buffer RAM
{
  const r = c64.runBasic(img, 'POKE 53280,2:POKE 1024+999,1:POKE 49152,123:PRINT PEEK(49152);PEEK(1024+999)\n' +
    '10 FOR I=0 TO 3:POKE 828+100+I,I*10:NEXT:PRINT PEEK(931);PEEK(-1)\nRUN\nLIST\nPOKE 1,256\nPRINT PEEK(65536)\n', { timing: false, screen: true });
  check('PEEK/POKE', clean(r.out) === ' 123  1 \n 30  255 \n' +
    '10 FOR I=0 TO 3:POKE 828+100+I,I*10:NEXT:PRINT PEEK(931);PEEK(-1)\nImproper argument\nOverflow\n', JSON.stringify(clean(r.out)));
}
// RUN/STOP breaks a running program (GOTO loop, NEXT loop), Compact keeps working
{
  const r = c64.runBasic(img, '10 GOTO 10\nRUN\n10 FOR I=1 TO 1E9:NEXT\nRUN\nPRINT "OK"\n', { timing: false, stopKey: [1.5, 3.5], maxSeconds: 30 });
  check('RUN/STOP', /^Break in 10\nBreak in 10\nOK\nReady\n$/m.test(r.out.replace(/^CrispBASIC Compact\nReady\n/, "")), JSON.stringify(r.out));
}
// The 6502 float core (src/m6502/fp_6502.s) against the C one: the same
// pseudo-random + - * / and comparisons, and SIN/COS/SQR/EXP/LOG/^ over a
// range, must print identically on the host build (pure C floats).
{
  const host = path.join(here, '..', 'build', 'host', 'cbasic');
  if (!fs.existsSync(host)) check('float core vs host', false, 'no host build: run sh compact/hal/host/build.sh');
  else {
    let seed = 12345;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const num = () => rnd() < 0.2 ? String(Math.floor(rnd() * 100)) :
      ((rnd() * 2 - 1) * Math.pow(10, Math.floor(rnd() * 16 - 8))).toPrecision(1 + Math.floor(rnd() * 9)).replace('e+', 'E').replace('e', 'E');
    const ops = ['+', '-', '*', '/'], lines = [];
    for (let i = 0; i < 200; i++) {
      const a = num(), b = num(), c = num();
      const l = `PRINT (${a})${ops[i % 4]}(${b});(${a})${ops[(i + 1) % 4]}(${c});(${b})<(${c});(${a})=(${a})`;
      if (l.length < 80) lines.push(l);
    }
    const f = (x) => +x.toFixed(4);
    for (let i = 1; i <= 40; i++) lines.push(`PRINT SIN(${f(i * 0.37 - 7)});COS(${f(i * 0.37 - 7)});SQR(${f(i * i * 0.731)});EXP(${f(i / 3 - 7)});LOG(${f(i * 1.7)});${f(i / 7)}^${f(i / 5)}`);
    if (lines.some(l => l.length > 79)) throw new Error('test line too long for the C64 screen editor');
    const txt = lines.join('\n') + '\n';
    const want = execFileSync(host, { input: txt }).toString('latin1');
    const got = c64.runBasic(img, txt, { timing: false }).out;
    const W = want.split('\n'), G = got.split('\n');
    const bad = W.map((w, i) => [w, G[i], i]).filter(([w, g]) => w !== g);
    check(`float core vs host (${lines.length} lines)`, !bad.length && W.length === G.length,
      bad.slice(0, 3).map(([w, g, i]) => `line ${i}: host ${JSON.stringify(w)} c64 ${JSON.stringify(g)}`).join('\n  '));
  }
}
console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
