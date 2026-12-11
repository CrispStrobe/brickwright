// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';
import {starterWorkshops, withAssembly} from '../examples/assembler/electron-starter.mjs';

const options = {machine: 'electron'};
const read = name => readFile(new URL('../examples/' + name + '.bas', import.meta.url), 'utf8');
const lesson = name => read('assembler/electron/' + name);
function run(source, extra, visit) {
    const vm = createAssemblyInterpreter(source, {...options, ...extra});
    for (const event of vm.events) if (event.step) visit?.(event.step);
    return vm.snapshot();
}

test('a single live STA changes the screen before RTS and shares the MOS cursor with BASIC', async t => {
    const source = await lesson('pixels');
    const session = await createAssemblySession(source, options);
    t.after(() => session.stop());
    const before = await session.resume('continue', {addresses: [0x2009]});
    assert.equal(before.lastStep.source.basicLine, 110);
    assert.equal(before.memory[0x3000], 0);
    assert.equal(before.electron.pixels.some(Boolean), false);
    const after = await session.resume('step', {watches: [0x3000]});
    assert.equal(after.reason, 'write');
    assert.equal(after.lastStep.source.basicLine, 120);
    assert.equal(after.lastStep.after.done, false);
    assert.deepEqual([after.cycles, after.electron.cycles], [26, 26]);
    assert.deepEqual([after.screen.x, after.screen.y, after.memory[0x70], after.memory[0x71]], [5, 2, 5, 2]);
    assert.equal(after.memory[0x3000], 255);
    assert.deepEqual([...after.electron.pixels.slice(0, 9)], [7,7,7,7,7,7,7,7,0]);
    after.electron.pixels.fill(0);
    after.memory.fill(0);
    const end = await session.resume();
    assert.deepEqual([...end.electron.pixels.slice(640, 648)], [7,0,0,0,0,0,0,7]);
    assert.equal(end.electron.pixels[0], 7);
    assert.match(end.text, /Cursor 5 2\r\nByte 255/);
    const edit = run(source.replace('#&FF', '#&AA'));
    assert.deepEqual([...edit.electron.pixels.slice(0, 8)], [7,0,7,0,7,0,7,0]);
    assert.match(edit.text, /Byte 170/);
});

test('mapped RAM, palette and PLOT share logical pixels in both directions', async () => {
    const s = run('MODE 1:GCOL 0,3:PLOT 69,0,1023:a%=?&3000:?&3000=&80:b%=POINT(0,1023):VDU 19,2,6,0,0,0');
    assert.deepEqual([s.variables['a%'], s.variables['b%'], s.electron.pixels[0]], [136, 2, 6]);
    const bands = run(await lesson('colour'));
    assert.deepEqual(Array.from({length: 8}, (_, i) => bands.electron.pixels[i * 32 * 160]), [1,3,2,6,4,5,7,0]);
    const chords = run(await lesson('strings'));
    assert.deepEqual([...chords.memory.slice(0x5940, 0x5948)], [136,204,238,255,255,238,204,136]);
    assert.ok(chords.electron.pixels.includes(6) && chords.electron.pixels.includes(5));
});

test('VDU 23, raw writes, OSBYTE 135, deletion and scrolling see the same glyph memory', () => {
    const result = run(`MODE 0:VDU 23,224,128,64,32,16,8,4,2,1,224,30
A%=135:first%=(USR(&FFF4) DIV 256) AND 255
?&3000=255:second%=(USR(&FFF4) DIV 256) AND 255
VDU 9,127:third%=(USR(&FFF4) DIV 256) AND 255
?&3280=&AA:VDU 31,0,31,10`);
    assert.deepEqual(['first%', 'second%', 'third%'].map(k => result.variables[k]), [224, 0, 32]);
    assert.equal(result.memory[0x3000], 170);
    const moved = run('MODE 4:PRINT TAB(4,2);"A";:VDU 31,4,2:A%=135:k%=USR(&FFF4)');
    assert.equal((moved.variables['k%'] >>> 8) & 65535, 4 * 256 + 65);
});

test('key chords change at worker stops independently of queued input', async t => {
    const session = await createAssemblySession(await lesson('keys'), {...options, keys: [-1, -66]});
    t.after(() => session.stop());
    const first = await session.resume('continue', {watches: [0x70]});
    assert.match(first.text, /BASIC -1 -1/);
    assert.equal(first.memory[0x70], 255);
    const end = await session.resume('continue', {keys: [-1]});
    assert.match(end.text, /MOS 255 0/);
    assert.deepEqual(end.electron.keys, [-1]);
    const r = run('?&FE05=8:row%=?&AFFF:k%=INKEY(-66):b%=GET', {keys: [-66], input: 'G'});
    assert.deepEqual(r.variables, {'row%': 4, 'k%': -1, 'b%': 71});
    assert.throws(() => run('END', {keys: [66]}), /INKEY/);
    await assert.rejects(createAssemblySession('END', {keys: [-1]}), /Electron/);
});

test('tone register, OSBYTE 150/151 and OSWORD clocks agree with BASIC waits', async () => {
    const tone = run(await lesson('tone'));
    assert.equal(tone.electron.sound.enabled, true);
    assert.equal(tone.electron.sound.hz, 31250 / 71);
    const s = run(`TIME=9:k%=INKEY(4):t%=TIME
A%=1:X%=0:Y%=7:CALL &FFF1
A%=151:X%=6:Y%=124:CALL &FFF4
X%=7:Y%=2:CALL &FFF4
A%=150:X%=0:v%=(USR(&FFF4) DIV 65536) AND 255`);
    assert.deepEqual([s.variables['k%'], s.variables['t%'], s.memory[0x700], s.variables['v%']], [-1,13,13,12]);
    assert.equal(s.electron.sound.hz, 250);
    assert.equal(s.electron.cycles, 80024);
    assert.equal(s.electron.frame, 2);
});

test('timer IRQ pushes a frame, returns by RTI and resumes the suspended BASIC call', async () => {
    const trace = [];
    const source = await lesson('irq');
    const result = run(source, {}, step => {
        if (step.interrupt || step.text === 'RTI') trace.push([step.text, step.before.cycles, step.after.cycles,
            step.before.s, step.after.s, step.after.pc]);
    });
    assert.deepEqual(trace, [['IRQ',12802,12809,253,250,0x200c], ['RTI',12827,12833,250,253,0x2007]]);
    assert.equal(result.electron.irq, false);
    assert.equal(result.electron.cycles, 12844);
    assert.match(result.text, /IRQ 1/);
    assert.throws(() => run(source.replace('tick AND 255', '0').replace('tick DIV 256', '0')), {code: 'IRQ'});
    assert.throws(() => run(source, {maxInstructions: 50}), {code: 'LIMIT'});
});

test('Electron reserves video even in MODE 6 and leaves the original profiles alone', async () => {
    assert.equal(run('MODE 6:DIM a% 4095:MODE 0').variables['a%'], 8192);
    assert.throws(() => run('MODE 6:DIM a% 4096'), /DIM/);
    assert.throws(() => run('MODE 7'), /mode 0 to 6/);
    assert.throws(() => run('CALL &3000'), /outside DIM/);
    assert.throws(() => run('END', {assembler: 'z80'}), /nmos6502/);
    await assert.rejects(createAssemblySession('END', {assembler: 'w65c02', ...options}), /nmos6502/);
    assert.equal(run('?&8000=42:r%=?&8000').variables['r%'], 255);
    const original = run('DIM a% 24575:?&8000=42:r%=?&8000', {machine: undefined});
    assert.equal(original.variables['r%'], 42);
    assert.equal(original.electron, undefined);
});

for (const {id, input} of starterWorkshops) {
    test('Electron Starter mixed workshop · ' + id, async () => {
        const source = withAssembly(id, await read('electron-starter/' + id));
        let count = 0;
        const {memory, electron, text, variables} = run(source, {input}, step => {
            count += step.writes.filter(w => w.address === 0x72).length;
        });
        assert.equal(count, 1);
        assert.equal(memory[0x72], {patterns: 2, sketch: 208, turtle: 4, clock: 35, greeter: 97, solver: 3, planets: 5}[id]);
        assert.ok(electron.pixels.some(Boolean));
        if (id === 'patterns') {
            assert.equal(variables['patternGroups%'], 160);
            assert.equal(electron.palette[1], 2);
        }
        if (id === 'greeter') assert.match(text, /Make way for Ada!/);
        if (id === 'clock') assert.equal(variables['marker%'], 70);
        if (id === 'sketch' || id === 'turtle') assert.equal(memory[variables['stampAt%']], 102);
        if (id === 'planets') assert.equal(memory[0x3026], 136);
        if (id === 'solver') assert.equal(memory[0x7d83], 255);
    });
}
