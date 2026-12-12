// What the screen, graphics, sound and clock keywords do on the C64 build:
// compact/build/c64/cbasic.prg on the floooh/chips C64 core (Pascual's KERNAL),
// typed through the KERNAL keyboard buffer, checked through RAM (the bitmap
// under the KERNAL ROM, its colour matrix under the I/O area), colour RAM,
// screen RAM, the rendered frame (VIC-II registers are not readable through
// the core) and the SID's audio samples.
//   BW_CHIPS=... C64_ROMS=... node compact/tests/c64-keywords.mjs [compact/build/c64]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as c64 from '../harness/c64.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = process.argv[2] || path.join(here, '..', 'build', 'c64');
const img = c64.loadImage(dir);
let fails = 0, n = 0;
const ok = (cond, what) => { n++; if (cond) console.log(`ok   c64: ${what}`); else { fails++; console.log(`FAIL c64: ${what}`); } };

function machine() {
  const m = c64.machine(img);
  if (!m.untilWaiting()) throw new Error('no Ready prompt');
  return m;
}
// bitmap pixel (C64 coordinates) and the colour matrix cell holding it
const BM = 0xE000, BMCOL = 0xD000;
const pixel = (m, x, y) => (m.ram(BM + (y >> 3) * 320 + (x & ~7) + (y & 7)) >> (7 - (x & 7))) & 1;
const cell = (m, x, y) => m.ram(BMCOL + (y >> 3) * 40 + (x >> 3));
// the display window starts at (32, 36) of bw_rgba's 392x272 visible area
const DX = 32, DY = 36;

{ // MODE 2, PLOT, DRAW on the hires bitmap; 640x400 logical coordinates halved
  const m = machine();
  m.cmd('10 MODE 2:PLOT 0,0,1:PLOT 100,100,2:MOVE 0,200:DRAW 638,0,3');
  m.cmd('20 GOTO 20');
  m.type('RUN\n');
  m.run(150);
  ok(pixel(m, 0, 199) === 1 && cell(m, 0, 199) >> 4 === 7, 'PLOT 0,0,1: pixel (0,199) set, cell in pen 1 (yellow)');
  ok(pixel(m, 50, 149) === 1 && cell(m, 50, 149) >> 4 === 3, 'PLOT 100,100,2: pixel (50,149) set in pen 2 (cyan)');
  ok(pixel(m, 0, 99) === 1 && pixel(m, 319, 199) === 1, 'DRAW from (0,200) to (638,0): both ends');
  ok([129, 130, 131].some(y => pixel(m, 100, y)) && pixel(m, 100, 120) === 0, 'DRAW: a point in the middle of the line, nothing beside it');
  ok((cell(m, 160, 50) & 15) === 6 && pixel(m, 160, 50) === 0, 'the rest of the bitmap is paper (pen 0, blue)');
  ok(m.colourAt(DX, DY + 199) === 7 && m.colourAt(DX + 50, DY + 149) === 3 && m.colourAt(DX + 1, DY + 198) === 6,
    'the VIC-II shows the bitmap (bank 3, matrix $D000, bitmap $E000)');
  M_stop(m);
  const out = m.untilWaiting() && m.text();
  ok(/Break in 20\n$/.test(out), 'RUN/STOP stops the program' + (/Break in 20\n$/.test(out) ? '' : ': ' + JSON.stringify(m.text().slice(-60))));
  m.run(2);
  ok(m.colourAt(DX, DY + 199) === 6 && m.screen().some(l => l === 'Break in 20'), 'back to the text screen at Ready');
  m.cmd('DRAW 0,0');                 // from the last point (638,0), pen 3 kept; enters the bitmap again, cleared
  ok(pixel(m, 100, 199) === 1 && pixel(m, 50, 149) === 0, 'DRAW in text mode: a fresh bitmap, the last pen and position');
  m.destroy();
}
function M_stop(m) {
  m.M._bw_key_down(m.h, 0x03); m.run(5); m.M._bw_key_up(m.h, 0x03);
}

{ // pen 0 (the paper's colour) clears pixels; INK recolours bitmap cells
  const m = machine();
  m.cmd('10 MODE 2:MOVE 0,398:DRAW 100,398,1:PLOT 20,398,0:INK 1,6:INK 0,0');
  m.cmd('20 GOTO 20');
  m.type('RUN\n');
  m.run(150);
  ok(pixel(m, 5, 0) === 1 && pixel(m, 10, 0) === 0, 'PLOT in the paper pen clears the pixel');
  ok(cell(m, 5, 0) === 0x20, 'INK 1,6 / INK 0,0: the cell is red (CPC 6) on black (CPC 0)');
  M_stop(m); m.untilWaiting();
  m.destroy();
}

{ // LOCATE moves the text cursor; PRINT's comma zones follow it; CLS clears
  const m = machine();
  m.cmd('PRINT "JUNK"');
  m.cmd('CLS:LOCATE 10,5:PRINT "X","Y"');
  const s = m.screen();
  ok(s[4][9] === 'X', 'LOCATE 10,5 puts the next character at column 10, row 5');
  ok(s[4][13] === 'Y', 'the comma zone after LOCATE counts from the new column');
  ok(!s.some(l => l.includes('JUNK')) && s[0] === '', 'CLS cleared the screen');
  m.destroy();
}

{ // PEN colours text (colour RAM), PAPER the background, BORDER the border
  const m = machine();
  m.cmd('CLS:PEN 2:LOCATE 1,10:PRINT "P";:PEN 1');
  ok(m.mem(0xD800 + 9 * 40) === 3, 'PEN 2: the character in pen 2 (cyan) in colour RAM');
  ok(m.mem(0xD800 + 10 * 40) === 7, 'PEN 1: "Ready" in pen 1 (yellow)');
  m.cmd('BORDER 6:PAPER 3');
  m.run(2);
  const W = m.width(), H = m.height();
  ok(m.colourAt(4, 4) === 2, 'BORDER 6: the border is red');
  ok(m.colourAt(W >> 1, H >> 1) === 2, 'PAPER 3 (pen 3, red): the background is red');
  m.cmd('INK 3,20');
  m.run(2);
  ok(m.colourAt(W >> 1, H >> 1) === 3, 'INK 3,20 recolours the paper pen: background cyan');
  m.cmd('INK 2,24');
  ok(m.mem(0xD800 + 9 * 40) === 7, 'INK 2,24: text drawn in pen 2 becomes yellow');
  ok(/Improper argument/.test(m.cmd('BORDER 27')), 'BORDER 27: Improper argument');
  m.destroy();
}

{ // INKEY$ returns "" at once, and a key once one is pressed
  const m = machine();
  m.cmd('10 N=0');
  m.cmd('20 A$=INKEY$:N=N+1:IF A$="" THEN 20');
  m.cmd('30 PRINT "KEY ";A$;N>1');
  const s = m.out.length;
  m.type('RUN\n');
  m.run(30);
  ok(!/KEY/.test(Buffer.from(m.out.slice(s)).toString('latin1')), 'the INKEY$ loop runs without waiting for a key');
  m.key('q');
  m.untilWaiting();
  ok(Buffer.from(m.out.slice(s)).toString('latin1').includes('KEY q-1'), 'INKEY$ returned the key after polling ""');
  m.destroy();
}

{ // TIME counts 1/300 s
  const m = machine();
  const t1 = parseFloat(m.cmd('PRINT TIME')), s1 = m.slices();
  m.run(150);
  const t2 = parseFloat(m.cmd('PRINT TIME')), s2 = m.slices();
  const ratio = (t2 - t1) / ((s2 - s1) * 6);     // 6 ticks per 20 ms slice
  ok(t1 > 0 && Math.abs(ratio - 1) < 0.05, `TIME advances 300 per second (${t2 - t1} ticks in ${s2 - s1} slices)`);
  ok(parseFloat(m.cmd('T=TIME:FOR I=1 TO 300:NEXT:PRINT TIME-T')) > 0, 'TIME advances while a program runs');
  m.destroy();
}

{ // SOUND plays a SID tone for its duration; a busy voice makes SOUND wait
  const m = machine();
  m.cmd('SOUND 1,142,50,15');
  m.audioLevel();
  m.run(5);
  ok(m.audioLevel() > 0.01, 'SOUND 1,142,50,15: a tone while the note lasts');
  m.run(40);
  m.audioLevel();
  m.run(5);
  ok(m.audioLevel() < 0.001, 'silent after 0.5 s');
  m.cmd('SOUND 2,142,50,0');
  m.audioLevel(); m.run(5);
  ok(m.audioLevel() < 0.001, 'volume 0 is silent');
  m.run(30);
  const out = m.cmd('T=TIME:SOUND 4,142,30,15:SOUND 4,200,30,15:PRINT TIME-T>=80');
  ok(out.split('\n')[0].trim() === '-1', 'the second SOUND on channel C waited for the first (0.3 s)');
  const both = m.cmd('T=TIME:SOUND 1,142,30,15:SOUND 2,200,30,15:PRINT TIME-T<30');
  ok(both.split('\n')[0].trim() === '-1', 'SOUND on channel B does not wait for channel A');
  m.destroy();
}

// The SID frequency for a CPC tone period: register value and pitch
{
  const m = machine();
  m.cmd('10 SOUND 1,142,100,15');
  m.cmd('20 GOTO 20');
  m.type('RUN\n');
  m.run(10);
  m.audioLevel(); m.run(25);
  // count rising zero crossings over 0.5 s: 62500/142 = 440 Hz -> ~220
  const nS = m.M._bw_audio_count(m.h), p = m.M._bw_audio_ptr(m.h) >> 2;
  const a = Array.from(m.M.HEAPF32.subarray(p, p + nS));
  const mean = a.reduce((s, v) => s + v, 0) / a.length;
  let x = 0; for (let i = 1; i < a.length; i++) if (a[i - 1] < mean && a[i] >= mean) x++;
  const hz = x / (a.length / 44100);
  ok(Math.abs(hz - 440) < 10, `SOUND 1,142: 440 Hz (measured ${hz.toFixed(1)} Hz)`);
  M_stop(m); m.untilWaiting();
  m.destroy();
}

// Envelopes, noise: per-frame audio levels and pitch from the SID's samples
function frames(m, k) {                // k frames of samples, one array each
  const out = [];
  m.audioLevel();
  for (let i = 0; i < k; i++) {
    m.run(1);
    const nS = m.M._bw_audio_count(m.h), p = m.M._bw_audio_ptr(m.h) >> 2;
    out.push(Array.from(m.M.HEAPF32.subarray(p, p + nS)));
    m.M._bw_audio_clear(m.h);
  }
  return out;
}
const level = a => a.length ? Math.max(...a) - Math.min(...a) : 0;
function hz(a) {                       // rising crossings of the mean
  const mean = a.reduce((s, v) => s + v, 0) / a.length;
  let x = 0; for (let i = 1; i < a.length; i++) if (a[i - 1] < mean && a[i] >= mean) x++;
  return x / (a.length / 44100);
}
function sounding(lv) {                // first and last frame above the floor
  const on = lv.map(v => v > 0.005);
  return [on.indexOf(true), on.lastIndexOf(true)];
}
function runFor(prog, k) {
  const m = machine();
  prog.forEach(l => m.cmd(l));
  m.cmd('99 GOTO 99');
  m.type('RUN\n');
  const f = frames(m, k);
  M_stop(m); m.untilWaiting();
  m.destroy();
  return f;
}

{ // ENV: 15 steps of -1 every 4/100 s from volume 15, duration 0 = the envelope (0.6 s)
  const f = runFor(['10 ENV 1,15,-1,4:SOUND 1,142,0,15,1'], 60);
  const lv = f.map(level), [a, b] = sounding(lv);
  const len = b - a + 1;
  ok(a >= 0 && len >= 26 && len <= 34, `ENV 1,15,-1,4 with duration 0: sounds 0.6 s (${len} frames)`);
  const early = lv.slice(a, a + 6).reduce((s, v) => s + v, 0), late = lv.slice(b - 8, b - 2).reduce((s, v) => s + v, 0);
  ok(early > 3 * late, `the volume falls (${early.toFixed(3)} -> ${late.toFixed(3)})`);
}

{ // a negative duration repeats the envelope; ENV with a set duration holds the last volume
  const f = runFor(['10 ENV 1,3,-4,10:SOUND 1,142,-2,15,1'], 90);
  const [a, b] = sounding(f.map(level));
  ok(a >= 0 && Math.abs((b - a + 1) - 30) <= 4, `SOUND 1,142,-2,15,1: the 0.3 s envelope twice (${b - a + 1} frames)`);
  const g = runFor(['10 ENV 1,2,-5,5:SOUND 1,142,60,15,1'], 60);
  const lv = g.map(level), [c, d] = sounding(lv);
  ok(c >= 0 && Math.abs((d - c + 1) - 30) <= 4 && lv[c + 20] > 0.005, `ENV ends after 0.1 s, the duration (0.6 s) holds volume 5 (${d - c + 1} frames)`);
}

{ // a hardware envelope section: the SID's own decay over one cycle of the CPC's (3000 x 256 us)
  const f = runFor(['10 ENV 1,=0,3000:SOUND 1,142,0,15,1'], 60);
  const lv = f.map(level), [a, b] = sounding(lv);
  ok(a >= 0 && Math.abs((b - a + 1) - 39) <= 4, `ENV 1,=0,3000: sounds one cycle, 0.77 s (${b - a + 1} frames)`);
  ok(lv[a + 2] > 2 * lv[a + 30], `and decays (${lv[a + 2].toFixed(3)} -> ${lv[a + 30].toFixed(3)})`);
}

{ // ENT: an absolute period, and steps
  const f = runFor(['10 ENT 1,=142,200:SOUND 1,284,100,15,0,1'], 20);
  const h1 = hz([].concat(...f.slice(8, 17)));
  ok(Math.abs(h1 - 440) < 12, `ENT 1,=142,200 on period 284: 440 Hz (measured ${h1.toFixed(1)} Hz)`);
  const g = runFor(['10 ENT 2,2,-71,25:SOUND 1,284,150,15,0,2'], 60);
  const h2 = hz([].concat(...g.slice(4, 12))), h3 = hz([].concat(...g.slice(40, 49)));
  ok(Math.abs(h2 - 293) < 12 && Math.abs(h3 - 440) < 12, `ENT 2,2,-71,25 from 284: 293 Hz, then 440 Hz (measured ${h2.toFixed(1)}, ${h3.toFixed(1)})`);
  const r = runFor(['10 ENT -3,1,100,10,1,-100,10:SOUND 1,284,100,15,0,3'], 40);
  const hs = [0, 1, 2, 3, 4, 5].map(i => hz([].concat(...r.slice(4 + 5 * i, 8 + 5 * i))));
  ok(hs.filter(v => v > 150 && v < 180).length >= 2 && hs.filter(v => v > 205 && v < 235).length >= 2, `ENT -3 repeats: the pitch keeps alternating between 163 and 220 Hz (${hs.map(v => v.toFixed(0)).join(', ')} Hz)`);
}

{ // noise: SOUND's 7th argument plays the SID's noise waveform
  const f = runFor(['10 SOUND 1,0,50,15,0,0,10'], 20);
  const a = [].concat(...f.slice(6, 14));
  ok(level(a) > 0.01, 'SOUND 1,0,50,15,0,0,10: noise');
  // noise has no period: its crossing count varies from frame to frame
  const per = f.slice(6, 14).map(hz);
  ok(Math.max(...per) - Math.min(...per) > 100, `the noise is not a tone (${per.map(v => v.toFixed(0)).join(', ')} crossings/s)`);
}

{ // the bitmap stays after a program ends until a key is typed; an error shows text at once
  const m = machine();
  m.cmd('10 MODE 2:PLOT 0,0,1');
  m.type('RUN\n');
  m.untilWaiting();
  m.run(5);
  ok(m.colourAt(DX, DY + 199) === 7, 'after RUN ends, the bitmap stays at Ready');
  m.type('x');
  m.run(10);
  ok(m.colourAt(DX, DY + 199) === 6 && m.screen().some(l => l === 'Ready') && m.screen().some(l => l === 'x'),
    'the first key typed brings the text screen back, with the key');
  m.type('\n');
  m.untilWaiting();
  m.cmd('10 MODE 2:PLOT 0,0,1:X=1/0');
  m.type('RUN\n');
  m.untilWaiting();
  m.run(5);
  ok(m.colourAt(DX, DY + 199) === 6 && m.screen().some(l => /^Division by zero in 10/.test(l)),
    'an error message shows on the text screen at once: ' + m.screen().filter(l => l).slice(-2).join(' / '));
  m.destroy();
}

console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
