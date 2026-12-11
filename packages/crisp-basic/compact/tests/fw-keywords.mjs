// What the screen, graphics, sound and clock keywords do on the CPC firmware:
// the firmware-hosted build (build.sh cpc-fw) booted on Open CPC firmware,
// typed on the emulated keyboard, checked through screen RAM (bank 3), the
// rendered frame, the audio samples and the output stream.
//   BW_CHIPS=... CPC_FIRMWARE=.../cpc-firmware.rom CPC_FONT=.../charset.bin \
//     node compact/tests/fw-keywords.mjs compact/build/cpc-fw
import { boot, loadFwImage } from '../harness/cpc-fw.mjs';

const dir = process.argv[2] || new URL('../build/cpc-fw', import.meta.url).pathname;
const img = loadFwImage(dir);
let fails = 0, n = 0;
const ok = (cond, what) => { n++; if (cond) console.log(`ok   ${dir}: ${what}`); else { fails++; console.log(`FAIL ${dir}: ${what}`); } };

// a fresh machine at the Ready prompt; `cmd` types one line, waits for the
// prompt and returns the output after the line's echo
function machine() {
  const m = boot(img);
  if (!m.untilWaiting(500)) throw new Error('no Ready prompt');
  m.cmd = (line) => { const s = m.out.length; m.type(line + '\n'); m.untilWaiting(); return Buffer.from(m.out.slice(s)).toString('latin1').replace(/\r/g, '').replace(/^[^\n]*\n/, ''); };
  return m;
}

{ // MODE clears; PLOT and DRAW set mode 1 pixels in user coordinates 640x400
  const m = machine();
  m.cmd('PRINT "JUNK"');
  m.cmd('MODE 1:PLOT 0,0,1:PLOT 100,100,2:MOVE 0,200:DRAW 638,0,3');
  ok(m.pixel(0, 0) === 1, 'PLOT 0,0,1 sets pixel (0,0) to pen 1');
  ok(m.pixel(50, 50) === 2, 'PLOT 100,100,2 sets pixel (50,50) to pen 2');
  ok(m.pixel(0, 100) === 3 && m.pixel(319, 0) === 3, 'DRAW from (0,200) to (638,0) in pen 3: both ends');
  ok([49, 50, 51].some(y => m.pixel(160, y) === 3), 'DRAW: the middle of the line');
  ok(m.pixel(1, 1) === 0 && m.pixel(200, 150) === 0, 'other pixels stay paper');
  ok(!m.screenText().includes('JUNK'), 'MODE cleared the screen');
  m.cmd('DRAW 0,0');      // the graphics pen stays 3, from the last point (638,0)
  ok(m.pixel(100, 0) === 3, 'DRAW without a pen keeps the last pen and starts at the last point');
  m.destroy();
}

{ // LOCATE moves the text cursor; PRINT's comma zones follow it
  const m = machine();
  m.cmd('CLS:LOCATE 10,5:PRINT "X","Y"');
  ok(m.cellChar(9, 4) === 'X', 'LOCATE 10,5 puts the next character at column 10, row 5');
  ok(m.cellChar(13, 4) === 'Y', 'the comma zone after LOCATE counts from the new column');
  ok(m.screenText().split('\n')[0] === '', 'CLS cleared the top row');
  m.destroy();
}

{ // PEN and PAPER colour text
  const m = machine();
  m.cmd('CLS:PEN 2:PAPER 3:LOCATE 1,10:PRINT "P";:PEN 1:PAPER 0');
  const pens = m.cellPens(0, 9).flat();
  ok(m.cellChar(0, 9) === 'P', 'the character is there');
  ok(pens.every(p => p === 2 || p === 3) && pens.includes(2) && pens.includes(3), 'PEN 2 / PAPER 3: glyph in pen 2 on pen 3');
  const after = m.cellPens(0, 10).flat();   // "Ready" in pen 1 on paper 0 on the next row
  ok(after.every(p => p === 0 || p === 1) && after.includes(1), 'PEN 1 / PAPER 0 restored');
  m.destroy();
}

{ // BORDER and INK change the colours on the rendered frame
  const m = machine();
  m.run(2);
  const before = m.rgbaAt(4, 4).join();
  m.cmd('BORDER 6');
  m.run(2);
  const red = m.rgbaAt(4, 4).join();
  ok(red !== before, 'BORDER 6 changed the border colour');
  const w = m.M._bw_screen_width(m.h), hgt = m.M._bw_screen_height(m.h);
  const mid = () => m.rgbaAt(w >> 1, hgt >> 1).join();   // paper (ink 0) in the middle
  const paper = mid();
  m.cmd('INK 0,6');
  m.run(2);
  ok(paper !== red && mid() === red, 'INK 0,6 shows the paper in the border\'s colour 6');
  m.destroy();
}

{ // INKEY$ returns "" at once, and a key once one is pressed
  const m = machine();
  m.cmd('10 N=0');
  m.cmd('20 A$=INKEY$:N=N+1:IF A$="" THEN 20');
  m.cmd('30 PRINT "KEY ";A$;N>1');
  const s = m.out.length;
  m.type('RUN\n');
  m.run(20);
  ok(!m.waiting(), 'the INKEY$ loop runs without waiting for a key');
  m.press('q'.charCodeAt(0));
  m.untilWaiting();
  ok(Buffer.from(m.out.slice(s)).toString('latin1').includes('KEY q-1'), 'INKEY$ returned the key after polling ""');
  m.destroy();
}

{ // SOUND plays a tone for its duration; a busy channel makes SOUND wait
  const m = machine();
  m.cmd('SOUND 1,142,50,15');
  m.audioLevel();
  m.run(5);
  ok(m.audioLevel() > 0.01, 'SOUND 1,142,50,15: a tone while the note lasts');
  m.run(40);
  m.audioLevel();
  m.run(5);
  ok(m.audioLevel() < 0.001, 'silent after 0.5 s');
  // the firmware queues four sounds behind the one playing: the sixth waits
  const out = m.cmd('T=TIME:FOR I=1 TO 6:SOUND 1,142,30,15:NEXT:PRINT TIME-T>=80');
  ok(out.split('\n')[0].trim() === '-1', 'the sixth SOUND on channel A waited for the first to end (0.3 s)');
  const quick = m.cmd('SOUND 2,142,100,15:T=TIME:SOUND 2,200,100,15:PRINT TIME-T<10');
  ok(quick.split('\n')[0].trim() === '-1', 'a second SOUND on a busy channel is queued at once');
  m.destroy();
}

{ // ENV: a volume envelope; duration 0 = as long as the envelope
  const m = machine();
  m.cmd('ENV 1,15,-1,2');
  m.audio();
  m.type('SOUND 1,142,0,15,1\n');
  m.run(1);
  m.audio();
  m.run(4);
  const early = m.audioLevel();
  m.run(6);
  const late = m.audioLevel();
  m.run(15);
  m.audio();
  m.run(5);
  const after = m.audioLevel();
  ok(early > 0.01 && late > 0.0005 && late < early * 0.7, `the volume falls along the envelope (${early.toFixed(4)} -> ${late.toFixed(4)})`);
  ok(after < 0.001, 'the sound ends with the envelope (0.3 s)');
  m.destroy();
}

{ // ENT: a tone envelope moves the pitch; noise; LIST shows ENV and ENT
  const m = machine();
  const crossings = (s) => { let mean = 0; for (const v of s) mean += v; mean /= s.length || 1; let c = 0; for (let i = 1; i < s.length; i++) if ((s[i - 1] - mean) * (s[i] - mean) < 0) c++; return c / (s.length || 1); };
  m.cmd('ENT 1,20,20,2');
  m.audio();
  m.type('SOUND 1,100,80,15,0,1\n');
  m.run(2);
  m.audio();
  m.run(2);
  const hi = crossings(m.audio());
  m.run(18);
  m.audio();
  m.run(4);
  const lo = crossings(m.audio());
  ok(hi > 0 && lo > 0 && hi / lo > 2, `ENT 1,20,20,2 lowers the pitch: period 100 -> 500 (${(hi / lo).toFixed(2)}x)`);
  m.untilWaiting();
  m.run(40);
  m.cmd('SOUND 1,0,30,15');
  m.run(1);                     // past the step as the volume comes on (a click, not a tone)
  m.audio();
  m.run(5);
  const none = m.audioLevel();
  m.run(15);
  m.cmd('SOUND 1,0,30,15,0,0,15');
  m.audio();
  m.run(5);
  const noise = m.audioLevel();
  ok(none < 0.001 && noise > 0.01, `noise period 15 sounds with tone period 0 (${none.toFixed(4)} -> ${noise.toFixed(4)})`);
  m.cmd('10 ENV 1,15,-1,2,=9,500:ENT -2,5,20,1,=300,4');
  const list = m.cmd('LIST');
  ok(list.split('\n')[0] === '10 ENV 1,15,-1,2,=9,500:ENT -2,5,20,1,=300,4', `LIST: ${list.split('\n')[0]}`);
  ok(m.cmd('ENV 1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1').startsWith('Improper argument'), 'ENV takes at most 5 sections');
  ok(m.cmd('ENT 0,1,1,1').startsWith('Improper argument'), 'ENT 0 is refused');
  ok(m.cmd('SOUND 1,100,-2,15,1').startsWith('Ready'), 'a negative duration repeats the envelope');
  m.destroy();
}

{ // ESC stops a running program
  const m = machine();
  m.cmd('10 GOTO 10');
  m.cmd('20 REM');
  let s = m.out.length;
  m.type('RUN\n');
  m.run(20);
  ok(!m.waiting(), 'the endless loop runs');
  m.press(3);                               // chips: ESC is key code 3
  m.run(10);
  ok(!m.waiting() && !m.text().includes('Break'), 'the first ESC pauses the program');
  m.press(3);                               // the second breaks
  m.untilWaiting(200);
  ok(m.waiting() && Buffer.from(m.out.slice(s)).toString('latin1').includes('Break in 10'), 'a second ESC: "Break in 10"');
  m.cmd('NEW');
  m.cmd('10 PRINT "x";:GOTO 10');
  m.type('RUN\n');
  m.run(10);
  m.press(3, 2);  // two frames: a one-frame tap can fall between two 50 Hz keyboard scans
  m.run(5);
  const l1 = m.out.length;
  m.run(20);
  ok(m.out.length === l1, 'paused: no output');
  m.press('a'.charCodeAt(0));               // any other key carries on
  m.run(20);
  ok(m.out.length > l1 && !m.waiting(), 'another key resumes the paused program');
  m.press(3); m.run(5); m.press(3);
  m.untilWaiting(200);
  ok(m.text().includes('Break in 10'), 'ESC twice breaks it');
  m.cmd('NEW');
  m.cmd('10 FOR I=1 TO 30000:A$=INKEY$:NEXT');
  s = m.out.length;
  m.type('RUN\n');
  m.run(20);
  m.press(3);
  m.run(5);
  m.press(3);
  m.untilWaiting(200);
  ok(Buffer.from(m.out.slice(s)).toString('latin1').includes('Break in 10'), 'ESC breaks an INKEY$ loop too (INKEY$ does not return ESC)');
  ok(m.cmd('PRINT 1+1') === ' 2 \nReady\n', 'the prompt works after the break');
  m.destroy();
}

{ // Brickwright's CPC face taps ESC: one key down/up held about two frames,
  // here at several timings, during a bare loop and a printing loop. The
  // first tap pauses, the second breaks; the interpreter then waits at its
  // prompt and answers the next command with Ready.
  const tap = (m) => { m.M._bw_key_down(m.h, 3); m.run(2); m.M._bw_key_up(m.h, 3); m.run(15); };
  for (const [name, lines] of [['10 GOTO 10', ['10 GOTO 10']],
    ['a printing loop', ['10 MODE 1', '20 PRINT "HELLO FROM THE CPC ";', '30 GOTO 20']]]) {
    let good = 0;
    for (let phase = 0; phase < 4; phase++) {
      const m = machine();
      for (const l of lines) m.cmd(l);
      const s = m.out.length;
      m.type('RUN\n');
      m.run(20 + phase);
      for (let i = 0; i < phase * 23; i++) m.M._bw_exec(m.h, 250);
      tap(m);
      const paused = !m.waiting();
      tap(m);
      m.untilWaiting(200);
      const out = Buffer.from(m.out.slice(s)).toString('latin1').replace(/\r/g, '');
      // Compact prints no Ready after an error: the prompt is the input wait
      if (paused && m.waiting() && /\nBreak in (10|20|30)\n$/.test(out) && m.cmd('PRINT 6*7') === ' 42 \nReady\n') good++;
      m.destroy();
    }
    ok(good === 4, `two short ESC taps during ${name}: "Break in", then the Ready prompt (${good}/4 timings)`);
  }
}

{ // MODE 0 and MODE 2 with LOCATE, PLOT and DRAW
  const m = machine();
  m.cmd('MODE 0:LOCATE 3,2:PRINT "A";:PLOT 0,0,15:DRAW 639,0,9');
  ok(m.cellChar(2, 1, 0) === 'A', 'MODE 0: LOCATE 3,2 in 20 columns');
  ok(m.pixel(0, 0, 0) === 9 && m.pixel(159, 0, 0) === 9 && m.pixel(80, 0, 0) === 9, 'MODE 0: DRAW in pen 9 across 160 pixels');
  m.cmd('PLOT 4,2,15');
  ok(m.pixel(1, 1, 0) === 15 && m.pixel(0, 1, 0) === 0 && m.pixel(2, 1, 0) === 0, 'MODE 0: PLOT 4,2 is pixel (1,1), pen 15 of 16');
  m.cmd('MODE 2:LOCATE 80,1:PRINT "Z";:PLOT 639,0,1:PLOT 1,0,1');
  ok(m.cellChar(79, 0, 2) === 'Z', 'MODE 2: LOCATE 80,1 in 80 columns');
  ok(m.cellChar(0, 1, 2) === 'R', 'MODE 2: a character in the last column, then a new line: no empty line');
  ok(m.pixel(639, 0, 2) === 1 && m.pixel(1, 0, 2) === 1 && m.pixel(0, 0, 2) === 0 && m.pixel(638, 0, 2) === 0, 'MODE 2: PLOT 639,0 and 1,0 are single pixels of 640');
  m.cmd('MODE 1');
  ok(m.cellChar(0, 0) === 'R', 'MODE 1 again: 40 columns');
  m.destroy();
}

{ // the cursor blob shows where the next character goes while BASIC waits
  const m = machine();
  m.cmd('CLS');
  const solid = (c, r) => m.cellPens(c, r).flat().every(p => p === 1);
  ok(m.cellChar(0, 0) === 'R' && solid(0, 1), 'the blob below Ready');
  m.type('AB');
  m.run(3);
  ok(m.cellChar(0, 1) === 'A' && m.cellChar(1, 1) === 'B' && solid(2, 1) && !solid(0, 1), 'the blob moves on as keys are typed');
  m.type('\n');
  m.untilWaiting();
  ok(!m.cellPens(2, 1).flat().some(p => p === 1), 'no blob left behind');
  m.destroy();
}

{ // TIME counts 1/300 s
  const m = machine();
  const t1 = parseFloat(m.cmd('PRINT TIME')), f1 = m.frames();
  m.run(150);
  const t2 = parseFloat(m.cmd('PRINT TIME')), f2 = m.frames();
  const ratio = (t2 - t1) / ((f2 - f1) * 6);   // 6 ticks per 20 ms frame
  ok(t1 > 0 && Math.abs(ratio - 1) < 0.05, `TIME advances 300 per second (${t2 - t1} ticks in ${f2 - f1} frames)`);
  const loop = m.cmd('T=TIME:FOR I=1 TO 300:NEXT:PRINT TIME-T');
  ok(parseFloat(loop) > 0, 'TIME advances while a program runs');
  m.destroy();
}

{ // DEL edits the line being typed
  const m = machine();
  const s = m.out.length;
  m.type('PRINT 12\x7f3\n');
  m.untilWaiting();
  ok(Buffer.from(m.out.slice(s)).toString('latin1') === 'PRINT 12\b \b3\r\n 13 \r\nReady\r\n', 'DEL removes the last character typed');
  m.destroy();
}

// ---- Locomotive extensions (CB_LOCO, src/loco.c) on the firmware ----------

{ // ORIGIN, DRAWR/PLOTR/MOVER, XPOS/YPOS, TEST/TESTR
  const m = machine();
  m.cmd('MODE 1:ORIGIN 100,100:PLOT 0,0,1:MOVER 20,0:PLOTR 2,0,2:MOVE 0,10:DRAWR 40,0,3');
  ok(m.pixel(50, 50) === 1, 'ORIGIN 100,100: PLOT 0,0 is pixel (50,50)');
  ok(m.pixel(61, 50) === 2, 'MOVER 20,0 then PLOTR 2,0 from the origin point: pixel (61,50)');
  ok(m.pixel(50, 55) === 3 && m.pixel(70, 55) === 3, 'DRAWR 40,0 draws from the current point');
  ok(m.cmd('PRINT XPOS;YPOS').startsWith(' 40  10 '), 'XPOS/YPOS: the graphics cursor relative to the origin');
  ok(m.cmd('PRINT TEST(0,0);TEST(2,2);TESTR(-2,-2);TEST(22,0)').startsWith(' 1  0  1  2 '), 'TEST/TESTR read the pen of a point');
  m.destroy();
}

{ // CLG, GRAPHICS PEN/PAPER, ORIGIN with a graphics window, ink mode
  const m = machine();
  m.cmd('MODE 1:GRAPHICS PAPER 2:CLG:GRAPHICS PEN 3:PLOT 0,0');
  ok(m.pixel(100, 100) === 2 && m.pixel(0, 0) === 3, 'GRAPHICS PAPER 2 + CLG fill the screen; GRAPHICS PEN 3 plots');
  m.cmd('ORIGIN 0,0,0,99,199,0:CLG 1');
  ok(m.pixel(10, 10) === 1 && m.pixel(200, 10) === 2, 'ORIGIN x,y,l,r,t,b: CLG 1 clears only the graphics window');
  m.cmd('MODE 1:PLOT 10,10,1:PLOT 10,10,3,1');
  ok(m.pixel(5, 5) === 2, 'PLOT x,y,pen,1 XORs the pen (1 XOR 3 = 2)');
  m.destroy();
}

{ // WINDOW, streams, TAG
  const m = machine();
  m.cmd('MODE 1:WINDOW #1,21,40,1,5:PAPER #1,2:CLS #1:PRINT #1,"W";:PRINT "M";');
  ok(m.cellChar(20, 0) === 'W' && m.cellPens(30, 2).flat().every(p => p === 2), 'WINDOW #1 and PAPER #1/CLS #1/PRINT #1 use stream 1');
  ok(m.screenText().split('\n').some(l => l.startsWith('M')), 'PRINT without # stays on stream 0');
  m.cmd('CLS:TAG:MOVE 0,399:PRINT "T";:TAGOFF');
  ok(m.cellChar(0, 0) === 'T', 'TAG prints at the graphics cursor');
  m.destroy();
}

{ // FILL, SYMBOL, INK flashing, INKEY, FRAME
  const m = machine();
  m.cmd('MODE 1:MOVE 100,100:DRAW 200,100,1:DRAW 200,200:DRAW 100,200:DRAW 100,100:MOVE 150,150:FILL 2');
  ok(m.pixel(75, 75) === 2 && m.pixel(40, 40) === 0, 'FILL 2 fills inside the box and not outside');
  m.cmd('SYMBOL 240,255,0,255,0,255,0,255,0:LOCATE 1,10:PRINT CHR$(240);');
  ok(m.cellPens(0, 9)[0].every(p => p === 1) && m.cellPens(0, 9)[1].every(p => p === 0), 'SYMBOL redefines character 240');
  ok(m.cmd('SYMBOL AFTER 256:SYMBOL 240,1').startsWith('Improper argument'), 'SYMBOL AFTER 256: no user characters');
  const w = m.M._bw_screen_width(m.h), hgt = m.M._bw_screen_height(m.h);
  m.cmd('CLS:SPEED INK 5,5:INK 0,6,24');
  const seen = new Set();
  for (let i = 0; i < 12; i++) { m.run(2); seen.add(m.rgbaAt(w >> 1, hgt >> 1).join()); }
  ok(seen.size >= 2, 'INK 0,6,24 flashes between two colours');
  m.cmd('10 T=TIME:FOR I=1 TO 5:FRAME:NEXT:PRINT TIME-T');
  const ticks = parseFloat(m.cmd('RUN'));
  ok(ticks >= 18 && ticks <= 36, `FRAME waits for the flyback: 5 frames = ${ticks} ticks`);
  m.cmd('NEW');
  m.cmd('10 IF INKEY(47)<>0 THEN 10');
  m.cmd('20 PRINT "SPACE"');
  const s = m.out.length;
  m.type('RUN\n');
  m.run(20);
  ok(!m.waiting(), 'INKEY(47) is -1 while space is up');
  m.M._bw_key_down(m.h, 32); m.run(4); m.M._bw_key_up(m.h, 32);
  m.untilWaiting(100);
  ok(Buffer.from(m.out.slice(s)).toString('latin1').includes('SPACE'), 'INKEY(47) is 0 while space is down');
  m.destroy();
}

{ // EVERY / AFTER timers call their subroutines while the program runs
  const m = machine();
  m.cmd('10 EVERY 5 GOSUB 100:AFTER 30,1 GOSUB 200');
  m.cmd('20 IF D=0 THEN 20');
  m.cmd('30 PRINT N>=4;N<=8:END');
  m.cmd('100 N=N+1:RETURN');
  m.cmd('200 D=1:RETURN');
  const out = m.cmd('RUN');
  ok(out.startsWith('-1 -1 '), `EVERY 5 ran 4-8 times before AFTER 30 fired (${out.split('\n')[0]})`);
  m.destroy();
}

{ // PEEK/POKE reach RAM under the ROMs; MEMORY makes room for machine code;
  // CALL passes A = argument count and IX -> the arguments (last first)
  const m = machine();
  // RAM as on a CPC 6128 without a disc ROM: HIMEM &AB7F after boot
  ok(m.cmd('PRINT HIMEM').startsWith(' 43903 '), 'HIMEM after boot is &AB7F (43903), as on a 6128');
  m.cmd('MODE 1:POKE &C640,255');            // character row 20, below the text
  ok(m.pixel(0, 39) === 3 && m.pixel(3, 39) === 3 && m.pixel(4, 39) === 0, 'POKE &C640,255 sets four mode 1 pixels in pen 3');
  ok(m.cmd('PRINT PEEK(&C640);PEEK(&C641)').startsWith(' 255  0 '), 'PEEK reads screen RAM under the upper ROM');
  m.cmd('10 DATA &32,&20,&90,&DD,&7E,0,&32,&21,&90,&DD,&7E,2,&32,&22,&90,&C9');
  m.cmd('MEMORY &8FFF:RESTORE:FOR I=0 TO 15:READ B:POKE &9000+I,B:NEXT');
  ok(m.cmd('CALL &9000,7,300:PRINT PEEK(&9020);PEEK(&9021);PEEK(&9022)').startsWith(' 2  44  7 '),
    'CALL &9000,7,300: A = 2, (IX+0) = low byte of the last argument, (IX+2) = the first');
  ok(m.cmd('PRINT HIMEM').startsWith(' 36863 '), 'HIMEM after MEMORY &8FFF');
  m.cmd('CLS:LOCATE 3,6:PRINT "Q";');
  ok(m.cmd('LOCATE 3,6:A$=COPYCHR$(#0):LOCATE 1,10:PRINT A$;LEN(COPYCHR$(#0))').includes('Q 1'), 'COPYCHR$(#0) reads the character at the cursor');
  m.cmd('CALL &BC02');
  ok(m.cmd('PRINT 1').startsWith(' 1 '), 'CALL of a firmware entry (SCR RESET) returns to BASIC');
  m.destroy();
}

{ // SOUND: the period goes to the sound chip unchanged; the chip divides its
  // 1 MHz clock by 16 x period, so SOUND 1,284 is 1000000 / (16 * 284) = 220 Hz
  const m = machine();
  m.cmd('SOUND 1,284,100,15');
  m.run(10);
  m.audio();
  m.run(25);
  const a = m.audio();
  let mean = 0; for (const v of a) mean += v; mean /= a.length;
  let c = 0; for (let i = 1; i < a.length; i++) if ((a[i - 1] - mean) * (a[i] - mean) < 0) c++;
  const hz = c / 2 / (a.length / 44100);
  ok(Math.abs(hz - 62500 / 284) < 8, `SOUND 1,284 sounds at ${hz.toFixed(0)} Hz (1 MHz / 16 / 284 = ${(62500 / 284).toFixed(0)})`);
  m.destroy();
}

{ // MEMORY takes real addresses: HIMEM moves, variables and strings stay; too low is "Memory full"
  const m = machine();
  m.cmd('10 REM a line');
  ok(m.cmd('A$="KEEP":B$=A$+"!":C=7:MEMORY &7FFF:PRINT A$;B$;C;HIMEM').startsWith('KEEPKEEP! 7  32767 '),
    'MEMORY &7FFF keeps the variables and sets HIMEM 32767');
  ok(m.cmd('MEMORY &6190').startsWith('Memory full'), 'MEMORY in the program area, below the program: Memory full');
  ok(m.cmd('PRINT B$;HIMEM').startsWith('KEEP! 32767 '), 'after the refused MEMORY nothing changed');
  ok(m.cmd('MEMORY &AB7F:PRINT B$;HIMEM').startsWith('KEEP! 43903 '), 'MEMORY &AB7F: back to the 6128 HIMEM');
  m.destroy();
}

{ // MEMORY below Compact's RAM (&4000-&617F: code and data) is accepted; writes into Compact's RAM are not
  const m = machine();
  m.cmd('10 A=1:FOR I=1 TO 3:A=A*2:NEXT:PRINT "ran";A');
  ok(m.cmd('MEMORY &3FFF:PRINT HIMEM').startsWith(' 43903 '), 'MEMORY &3FFF is accepted (HIMEM stays)');
  ok(m.cmd('RUN').startsWith('ran 8 '), 'and programs run normally after it');
  ok(m.cmd('POKE &3000,42:PRINT PEEK(&3000)').startsWith(' 42 '), 'POKE into the free RAM below &4000 works');
  ok(m.cmd('POKE &4000,1').startsWith('Memory full'), 'POKE &4000 (Compact\'s code): Memory full');
  ok(m.cmd('POKE &6200,1').startsWith('Memory full'), 'POKE into the arena below HIMEM: Memory full');
  ok(m.cmd('CALL &5000').startsWith('Memory full'), 'CALL into Compact\'s data: Memory full');
  m.mountFiles({ 'B.BIN': { type: 2, addr: 0x3F00, data: [1, 2, 3] } });
  ok(m.cmd('LOAD "B.BIN",&4000').startsWith('Memory full'), 'LOAD "file",&4000: Memory full');
  ok(m.cmd('LOAD "B.BIN",&3E00:PRINT PEEK(&3E02)').startsWith(' 3 '), 'LOAD "file",&3E00 below &4000 works');
  m.destroy();
}

{ // files with no host serving the firmware's file doorbell: opening fails
  const m = machine();
  ok(m.cmd('OPENIN "DATA.TXT"').startsWith('File not found'), 'OPENIN with no host: File not found');
  ok(m.cmd('LOAD "GAME.BIN",&8000').startsWith('File not found'), 'LOAD "file",addr: File not found');
  ok(m.cmd('CLOSEIN:CLOSEOUT:PRINT EOF').startsWith('-1 '), 'CLOSEIN, CLOSEOUT with nothing open; EOF -1');
  m.destroy();
}

{ // files through the firmware's cassette entries (the harness hosts the files)
  const m = machine();
  const files = m.mountFiles({ 'IN.TXT': 'first line\r\n"a,b",12\r\nlast\r\n\x1a',
    'B.BIN': { type: 2, addr: 0x8100, data: [7, 8, 9] } });
  m.cmd('10 OPENOUT "OUT.TXT":PRINT #9,"x";1:WRITE #9,"q",2.5:CLOSEOUT');
  m.cmd('20 OPENIN "!in.txt":LINE INPUT #9,A$:INPUT #9,B$,C:WHILE NOT EOF:INPUT #9,D$:WEND:CLOSEIN');
  m.cmd('RUN');
  ok(m.cmd('PRINT A$;"|";B$;"|";C;"|";D$;EOF').startsWith('first line|a,b| 12 |last-1 '),
    'OPENIN, LINE INPUT #9, INPUT #9 with quotes, EOF, CLOSEIN');
  ok(files['OUT.TXT'] === 'x 1 \r\n"q",2.5\r\n', 'OPENOUT, PRINT #9, WRITE #9, CLOSEOUT write the file');
  m.cmd('SAVE "PROG.BAS"');
  ok(/^10 OPENOUT "OUT.TXT".*\r\n20 OPENIN/.test(files['PROG.BAS'] || ''), 'SAVE writes the program as text');
  m.cmd('NEW');
  m.cmd('LOAD "PROG.BAS"');
  ok(m.cmd('LIST').startsWith('10 OPENOUT "OUT.TXT"'), 'LOAD reads it back');
  // a file the host does not have: the firmware reports it as AMSDOS does
  // (its own message, A = &92 "already reported", zero true), which is File
  // not found, not Escape
  // (the firmware's own message goes to the screen, not through hal_putc)
  const nf = m.cmd('OPENIN "NONE.TXT"');
  ok(nf.startsWith('File not found') && /NONE {4}\.TXT not found/.test(m.screenText()),
    'OPENIN, a missing file the host reports: the firmware\'s "not found", then File not found (not Escape)');
  const nl = m.cmd('LOAD "GONE.BIN",&8000');
  ok(/File not found/.test(nl) && !/Escape/.test(nl), 'LOAD "file",addr, a missing file: File not found');
  m.destroy();
}

{ // RUN "file", CHAIN "file",line, binary LOAD and SAVE
  const m = machine();
  const files = m.mountFiles({ 'R.BAS': '10 PRINT "start"\r\n20 PRINT "line 20"\r\n',
    'B.BIN': { type: 2, addr: 0x8100, data: [7, 8, 9] } });
  ok(m.cmd('RUN "R.BAS"').startsWith('start\nline 20\n'), 'RUN "file" loads and runs');
  ok(m.cmd('CHAIN "R.BAS",20').startsWith('line 20\n'), 'CHAIN "file",20 runs from line 20');
  m.cmd('MEMORY &7FFF');
  ok(m.cmd('LOAD "B.BIN",&8000:LOAD "B.BIN":PRINT PEEK(&8000);PEEK(&8002);PEEK(&8100)').startsWith(' 7  9  7 '),
    'LOAD "file",&8000 and LOAD "file" (to its own address)');
  m.cmd('SAVE "C.BIN",B,&8000,3');
  ok(files['C.BIN'] && files['C.BIN'].type === 2 && Array.from(files['C.BIN'].data).join() === '7,8,9', 'SAVE "file",B,&8000,3');
  m.destroy();
}

console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
