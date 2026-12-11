// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';
import {menuIds, workshopChecks} from './helpers/assembler-workshops.mjs';
import {byeSource, starterWorkshops, withAssembly} from '../examples/assembler/electron-starter.mjs';

const options = {machine: 'electron'};
const read = name => readFile(new URL('../examples/' + name + '.bas', import.meta.url), 'utf8');
const starter = id => id === 'bye' ? byeSource : read('electron-starter/' + id);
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

test('the workshop menu covers every Starter in this branch twice, with distinct English and German listings', async () => {
    const titles = new Set(starterWorkshops.map(row => row.title));
    const ids = Object.keys(workshopChecks);
    assert.equal(titles.size, 2 * ids.length);
    const manifest = JSON.parse(await readFile(new URL('../examples/electron-starter/manifest.json', import.meta.url)));
    assert.deepEqual([...ids].sort(), [...manifest.programs.map(row => row.id), 'bye'].sort());
    for (const lang of ['en', 'de']) {
        const rows = starterWorkshops.filter(row => row.lang === lang);
        assert.deepEqual(rows.map(row => row.id), ids);
        assert.ok(rows.every(row => row.hint.includes('&72') || row.hint.includes('&0072')));
    }
    const piano = await read('electron-starter/piano');
    assert.throws(() => withAssembly('piano', piano, 'fr'), /language/);
    assert.throws(() => withAssembly('piano', piano.replace('PROCmain', 'PROCother')), /changed/);
});

for (const {id, input, lang, title} of starterWorkshops) {
    test('Electron Starter mixed workshop · ' + title, async () => {
        const source = withAssembly(id, await starter(id), lang);
        const [byte, en, de] = workshopChecks[id];
        let count = 0;
        const {memory, electron, screen, variables, arrays} = run(source, {input}, step => {
            count += step.writes.filter(w => w.address === 0x72).length;
        });
        assert.equal(count, 1);
        assert.equal(memory[0x72], byte);
        assert.ok(String.fromCharCode(...screen.cells).includes(lang === 'de' ? de : en));
        assert.ok(electron.pixels.some(Boolean));
        if (id === 'patterns') {
            assert.equal(variables['patternGroups%'], 160);
            assert.equal(electron.palette[1], 2);
        }
        if (id === 'piano') assert.deepEqual([memory[0x73], variables['playPitch%']], [100, 100]);
        if (id === 'keyboard') assert.equal(variables['typingErrors%'], 1);
        if (id === 'biorhythms') assert.equal(variables['bar%'], 2);
        if (id === 'island') assert.equal(variables['bar%'], 160);
        if (id === 'rivergame') assert.deepEqual([variables['riverMoves%'], variables['riverStatus%']], [7, 3]);
        if (id === 'bugzap') assert.equal(variables.bolty, 156);
        if (id === 'dodgems') assert.equal(variables['want%'], 1);
        if (id === 'marslander') assert.equal(variables.angle, 7);
        if (id === 'gomoku') {
            assert.equal(variables['packed%'], 0x56);
            assert.equal(variables['moves%'], 2);
            assert.equal(arrays['board%'].values[6 * 11 + 5], 1);
            assert.ok(arrays['board%'].values.includes(2));
        }
        if (id === 'bye') {
            assert.equal(variables['byeWords$'], 'Hello!');
            assert.equal(variables['byeInk%'], 3);
            assert.equal(String.fromCharCode(...screen.cells).split('Hello!').length, 4);
        }
        if (id === 'intro') assert.equal(variables['starter$'], 'piano');
        if (id === 'clock') assert.equal(variables['marker%'], 70);
        if (id === 'sketch' || id === 'turtle') assert.equal(memory[variables['stampAt%']], 102);
        if (id === 'planets') assert.equal(memory[0x3026], 136);
        if (id === 'solver') assert.equal(memory[0x7d83], 255);
    });
}

// Run the same journeys again with an initially empty keyboard. No key
// exists until the program is actually waiting for it.
for (const lang of ['en', 'de']) {
    test('each ' + lang + ' workshop waits for its player and consumes one live character at a time', async () => {
        for (const {id, input} of starterWorkshops.filter(w => w.lang === lang)) {
            const source = withAssembly(id, await starter(id), lang);
            const vm = createAssemblyInterpreter(source, {...options, live: true});
            let index = 0, writes = 0;
            for (const event of vm.events) {
                if (event.kind === 'input' && event.mode === 'wait') {
                    // A full SOUND queue consumes guest time, no key.
                    assert.ok(event.remainingCs > 0 && event.remainingCs < 100);
                    vm.feed({elapsedCs: event.remainingCs});
                } else if (event.kind === 'input') {
                    assert.ok(index < input.length, id + ' requested unexpected input on line ' + event.line);
                    vm.feed({input: input[index++], elapsedCs: 1});
                }
                if (event.step?.writes.some(w => w.address === 0x72)) writes++;
            }
            assert.equal(index, input.length, id);
            assert.equal(writes, 1, id);
            const result = vm.snapshot();
            assert.equal(result.memory[0x72], workshopChecks[id][0], id);
            assert.ok(result.electron.pixels.some(Boolean), id);
            assert.ok(result.electron.cycles >= index * 20000, id);
        }
    });

    test('INTRO ' + lang + ' maps validated numbers to the matching local edition and supports cancel', async () => {
        const source = withAssembly('intro', await read('electron-starter/intro'), lang);
        for (const [i, id] of menuIds.entries()) {
            const state = run(source, {input: ' ' + (i + 1) + '\n'});
            assert.equal(state.variables['starter$'], id);
            assert.ok(starterWorkshops.some(w => w.lang === lang && w.id === id));
            assert.equal(state.memory[0x72], i + 1);
        }
        for (const input of ['Q', ' D\nQ', ' 0\n19\nno\nN\nQ\n']) {
            const state = run(source, {input});
            assert.equal(state.variables['starter$'], '');
            assert.equal(state.memory[0x72], 0);
        }
    });
}

test('CLOCK can end before its time is set', async () => {
    const clock = withAssembly('clock', await read('electron-starter/clock'));
    for (const input of ['Q\n', '10\nQ\n', '10\n20\nQ\n']) {
        assert.equal(run(clock, {input}).variables['marker%'], 0);
    }
});

async function liveWorkshop(t, name, lang = 'en') {
    const source = withAssembly(name, await starter(name), lang);
    const session = await createAssemblySession(source, {...options, live: true});
    t.after(() => session.stop());
    async function play(input = '', elapsedCs = 0, watches = []) {
        let state = await session.resume('continue', {input, elapsedCs, watches});
        for (let i = 0; state.reason === 'slice' && i < 100; i++)
            state = await session.resume('continue', {watches});
        assert.notEqual(state.reason, 'slice', name + ' failed to reach an input or debugger stop');
        return state;
    }
    assert.equal((await play()).reason, 'input');
    return {session, play, source};
}

test('PIANO plays the same key before and after an in-place octave edit, preserving the suspended note', async t => {
    const {session, play, source} = await liveWorkshop(t, 'piano', 'de');
    const first = await play('a', 1);
    assert.equal(first.variables['playPitch%'], 100);
    const stop = await play('a', 30, [0x72]);
    assert.equal(stop.reason, 'write');
    assert.equal(stop.variables['note%'], 0);
    assert.equal(stop.memory[0x72], 100);
    assert.equal((await session.resume('step')).lastStep.text, 'CLC');
    const patched = await session.resume('patch', {source: source.replace('ADC #0', 'ADC #48')});
    assert.equal(patched.reason, 'patch', patched.message);
    const resumed = await play();
    assert.equal(resumed.memory[0x73], 148);
    assert.equal(resumed.variables['playPitch%'], 148);
    assert.deepEqual(resumed.electron.sound.notes.map(n => n.pitch), [100, 148]);
    assert.ok(String.fromCharCode(...resumed.screen.cells).includes('Tonhoehe 148'));
    const high = await play('k', 30);
    assert.equal(high.memory[0x73], 196);
    const end = await play('q', 1);
    assert.equal(end.reason, 'end');
    assert.equal(end.electron.sound.notes.at(-1).action, 'off');
});

test('the live games progress, restart in place and finish via Q', async t => {
    const lander = await liveWorkshop(t, 'marslander');
    await lander.play('DW', 12);
    const flight = (await lander.play('', 4)).variables;
    assert.ok(flight.fuel < 100 && flight.angle === 7);
    const reset = (await lander.play('R', 1)).variables;
    assert.deepEqual([reset.fuel, reset.angle], [100, 0]);

    const bug = await liveWorkshop(t, 'bugzap', 'de');
    const fired = await bug.play('D ', 1);
    assert.equal(fired.variables.bolty, 156);
    assert.equal(fired.electron.sound.notes.at(-1).pitch, 176);
    assert.ok((await bug.play('', 12)).variables.bolty > 156);
    assert.equal((await bug.play('R', 1)).variables['shot%'], 0);

    const car = await liveWorkshop(t, 'dodgems');
    const first = await car.play('W', 14);
    assert.equal(first.variables['score%'], 10);
    assert.equal(first.electron.sound.notes.at(-1).pitch, 140);
    assert.equal((await car.play('', 14)).variables['py%'], 2);
    assert.equal((await car.play('R', 1)).variables['score%'], 0);

    const game = await liveWorkshop(t, 'gomoku', 'de');
    assert.equal((await game.play('D ', 1)).variables['moves%'], 2);
    assert.equal((await game.play('R', 1)).variables['moves%'], 0);
    for (const {play} of [lander, bug, car, game]) assert.equal((await play('Q')).reason, 'end');
});

test('BYE counts distinct activity bits and supports an editable bilingual finale with undo and redo', () => {
    const source = withAssembly('bye', byeSource, 'de');
    // Set three activity bits plus one above the range. INTRO and BYE
    // should never contribute to the visit total.
    const recap = run('Z%=&454C53:S%=&30009\n' + source, {input: 'Q'});
    assert.match(recap.text, /Programme besucht +3 \/ 17/);
    const custom = run(source.replace('ADC #0', 'ADC #48'), {input: 'LEHallo\n2\x89\x8bUU\n!'});
    assert.deepEqual([custom.variables['byeWords$'], custom.variables['byeCount%'], custom.variables['byeInk%']],
        ['Hallo', 4, 2]);
    assert.deepEqual([custom.memory[0x72], custom.memory[0x73]], [85, 133]);
    assert.equal(String.fromCharCode(...custom.screen.cells).split('Hallo').length, 5);
    assert.deepEqual(custom.electron.sound.notes.map(n => n.pitch), [133, 133, 133, 133]);
    const simple = run(source, {input: ' !'});
    assert.match(simple.text, /Bis zum naechsten Mal!/);
    assert.deepEqual(simple.electron.sound.notes.map(n => n.pitch), [81, 69, 53]);
});
