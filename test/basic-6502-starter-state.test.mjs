// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {examplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {workshopTarget} from '../overlay/scratch-gui/src/lib/basic-electron-live.js';
import {prepareStarter, validStarterState} from '../overlay/scratch-gui/src/lib/basic-electron-starter-state.js';
import {createAssemblyInterpreter} from '../packages/crisp-basic/src/assembler/interpreter.mjs';
import {createAssemblySession} from '../packages/crisp-basic/src/assembler/session.mjs';

const prefix = 'basic-electron6502-starter-';
const lessons = examplesForCode.filter(row => row.id.startsWith(prefix));
const lesson = name => lessons.find(row => row.id === prefix + name);
const options = {machine: 'electron', assembler: 'nmos6502'};
const run = (name, input, seed, elapsedCs = 0) => {
    const {source} = lesson(name);
    const starter = prepareStarter(lessons, source, seed);
    const machine = createAssemblyInterpreter(starter.source, {...options, live: true});
    machine.feed({input, elapsedCs});
    for (const event of machine.events) assert.notEqual(event.kind, 'input', name);
    const stop = {reason: 'end', live: true, ...machine.snapshot()};
    const state = starter.finish(stop);
    return {state, stop, next: workshopTarget(lessons, source, stop)};
};

test('only original Starter entries can seed a session, using bounded integers on existing lines', () => {
    assert.equal(lessons.length, 76);
    const state = {clockCs: 8639999, selection: 2, tour: 3};
    assert.ok(validStarterState(state));
    assert.ok(validStarterState(undefined));
    for (const invalid of [null, {}, [], {...state, tour: 4}, {...state, selection: 17},
        {...state, dodgems: [-1, 1]}, {...state, dodgems: [0, '3:END']}, {...state, dodgems: [1, 2, 3]},
        {...state, clockCs: 8640000}, {...state, clockCs: '0:PRINT 1'}, {...state, extra: 0}]) {
        assert.equal(validStarterState(invalid), false);
        assert.throws(() => prepareStarter(lessons, '', {state: invalid}), /progress/);
    }
    for (const {source, id} of lessons) {
        const prepared = prepareStarter(lessons, source, {state, compiled: true, visits: 131071});
        assert.equal(prepared.id, id);
        assert.equal(prepared.source.split('\n').length, source.split('\n').length);
        const edited = source + 'REM draft';
        assert.equal(prepareStarter(lessons, edited, {state}).source, edited);
        assert.throws(() => prepareStarter(lessons, edited, {state, id}), /does not match/);
    }
    assert.throws(() => prepareStarter(lessons, '', {visits: 131072}), /progress/);
});

test('expanded clock runs through midnight in another workshop, retaining fractions and language', () => {
    const menu = run('intro-en-expanded', 'L T\n23:59:58\n3\n');
    assert.equal(menu.next, lesson('piano-de-expanded'));
    assert.equal(menu.state.clockCs, 8639800);
    const piano = run('piano-de-expanded', 'Q', menu, 235);
    assert.equal(piano.state.clockCs, 35);
    assert.equal(piano.next, lesson('intro-de-expanded'));
    const second = run('intro-de-expanded', '1\n', {...piano, visits: 4});
    assert.equal(second.stop.variables['S%'], 4);
    assert.equal(second.next, lesson('clock-de-expanded'));
    const clock = run('clock-de-expanded', 'Q', second, 150);
    assert.equal(clock.stop.variables['clockSeconds%'], 1);
    assert.equal(clock.state.clockCs, 185);
    const reset = run('clock-de-expanded', 'R12\n00\n05\nQ', clock);
    assert.equal(reset.state.clockCs, 4320500);
    const quit = run('intro-de-expanded', 'Q\n', {...reset, visits: 5});
    assert.equal(quit.next, null);
    assert.equal(quit.state, undefined);
});

test('cassette and book tours resume at the next card and activate guided lessons', () => {
    const menu = run('intro-en-expanded', 'G  ');
    assert.equal(menu.next, lesson('keyboard-en-expanded'));
    const keyboard = run('keyboard-en-expanded', 'Q', menu);
    const second = run('intro-en-expanded', ' ', {...keyboard, visits: 16});
    assert.equal(second.next, lesson('sketch-en-expanded'));
    const sketch = run('sketch-en-expanded', 'Q', second);
    const third = run('intro-en-expanded', ' ', {...sketch, visits: 18});
    assert.equal(third.next, lesson('piano-en-expanded'));
    assert.equal(run('piano-en-expanded', 'Q', third).stop.variables['pianoWide%'], -1);
    const book = run('intro-de-expanded', 'B  ');
    assert.equal(book.next, lesson('greeter-de-expanded'));
    const greeter = run('greeter-de-expanded', 'Ada\nQ', book);
    assert.equal(greeter.state.tour, 15);
    assert.equal(run('intro-de-expanded', ' ', {...greeter, visits: 8192}).next, lesson('rivergame-de-expanded'));
});

test('DODGEMS preserves street and ring records across languages and keeps practice scores separate', () => {
    const drive = run('dodgems-en-expanded', 'NNTNNNQ');
    assert.deepEqual(drive.state.dodgems, [2, 3]);
    const menu = run('intro-en-expanded', 'L\n6\n', {...drive, visits: 32});
    assert.equal(menu.next, lesson('dodgems-de-expanded'));
    const again = run('dodgems-de-expanded', 'VNNNNQ', menu);
    assert.equal(again.stop.variables['score%'], 4);
    assert.equal(again.stop.variables['best%'], 2);
    assert.equal(again.stop.variables['otherBest%'], 3);
    assert.deepEqual(again.state.dodgems, [2, 3]);
});

test('restoring an edited source checkpoint reuses the same clock and immediate operand', async t => {
    const {source, id} = lesson('clock-en-expanded');
    const state = {clockCs: 129025, selection: 0, tour: 6};
    const starter = prepareStarter(lessons, source, {state});
    const open = async listing => {
        const worker = await createAssemblySession(listing, {...options, live: true});
        t.after(() => worker.stop());
        return worker;
    };
    const worker = await open(starter.source);
    const watch = await worker.resume('continue', {watches: [0x72]});
    assert.equal(watch.reason, 'write');
    const edited = source.replace('ADC #0', 'ADC #5');
    assert.equal((await worker.resume('patch', {source: starter.adapt(edited)})).reason, 'patch');
    const {checkpoint} = await worker.resume('checkpoint');
    worker.stop();
    const restored = prepareStarter(lessons, edited, {id, state});
    assert.equal(restored.source, starter.adapt(edited));
    assert.throws(() => prepareStarter(lessons, source.replace('ADC #0', 'ADC #256'), {id, state}), /does not match/);
    const resumed = await open(restored.source);
    assert.equal((await resumed.resume('restore', {checkpoint})).reason, 'restored');
    const stop = await resumed.resume('continue', {input: 'Q'});
    assert.equal(stop.reason, 'end');
    assert.equal(stop.memory[0x73], 35);
    assert.deepEqual(restored.finish(stop), state);
});

test('real WASI and Brickwright modules exchange menu choices, clock and visits with the gallery', {
    skip: !process.env.WASI_SDK_PATH && !process.env.WASI_CC && !process.env.EMCC,
    timeout: 120000
}, async () => {
    const {buildCrispBasicWasm} = await import('../services/crispbasic-wasm/server.mjs');
    const {runCompiledWasmInWorker} = await import('../packages/crisp-basic/src/compiled-wasm-session.mjs');
    async function compiled (name, input, target, seed) {
        const {source} = lesson(name);
        const starter = prepareStarter(lessons, source, {...seed, compiled: true});
        const bytes = await buildCrispBasicWasm({source: starter.source, target, assembler: options.assembler});
        const stop = await runCompiledWasmInWorker(bytes, {...options, input, timeoutMs: 15000,
            onElectronStop: frame => {
                if (frame.reason === 'input') throw new Error('Incomplete input for ' + name);
                return {};
            }});
        assert.equal(stop.exitCode, 0);
        Object.assign(stop, {live: true, reason: 'end'});
        const state = starter.finish(stop);
        return {state, stop, next: workshopTarget(lessons, source, stop)};
    }
    const intro = await compiled('intro-en-expanded', 'L T\n12:05:04\n1\n', 'wasm32-wasi');
    assert.equal(intro.next, lesson('clock-de-expanded'));
    assert.equal(intro.state.clockCs, 4350400);
    const clock = await compiled('clock-de-expanded', 'Q', 'wasm32-brickwright', intro);
    assert.deepEqual(clock.state, intro.state);
    const menu = await compiled('intro-de-expanded', 'B\n  ', 'wasm32-brickwright', {...clock, visits: 1});
    assert.equal(menu.state.tour, 15);
    assert.equal(menu.next, lesson('greeter-de-expanded'));
    const drive = await compiled('dodgems-en-expanded', 'NNTNNNQ', 'wasm32-wasi');
    assert.deepEqual(drive.state.dodgems, [2, 3]);
    const next = await compiled('dodgems-de-expanded', 'NNNNQ', 'wasm32-brickwright', drive);
    assert.deepEqual(next.state.dodgems, [4, 3]);
    const teaching = await compiled('intro-de', ' 18\n', 'wasm32-wasi');
    assert.equal(teaching.next, lesson('bye-de'));
    const bye = await compiled('bye-de', 'Q', 'wasm32-brickwright', {visits: 5});
    assert.match(bye.stop.text, /Programme besucht\s*2 \/ 17/);
});
