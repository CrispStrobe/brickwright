// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {createCompiledWasmSession, runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {expandedWorkshops} from '../examples/assembler/electron-expanded.mjs';
import {withAssembly} from '../examples/assembler/electron-starter.mjs';

const options = {assembler: 'nmos6502', machine: 'electron'};
async function build(t, source, target = 'wasm32-wasi', debug = false) {
    const dir = await mkdtemp(join(tmpdir(), 'cb-live-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const output = join(dir, 'prog.wasm'), sourcePath = join(dir, 'prog.c');
    await writeFile(sourcePath, compileSource(source, {target, assembler: options.assembler, debug}).c);
    await buildCompiledC({target, output, sourcePath});
    return readFile(output);
}

const mixed = `10 MODE 0
20 DIM code% 63:P%=code%
30 [OPT 2
40 INC &70:JSR &FFE0:STA &71
50 LDA #129:LDX #4:LDY #0:JSR &FFF4
60 STY &72
70 LDX #190:LDY #255:LDA #129:JSR &FFF4
80 STX &73
90 RTS
100 ]
110 k%=GET
120 CALL code%
130 s%=INKEY(-1):a%=INKEY(-66)
140 PRINT ;k%;" ";s%;" ";a%;" ";?&71;" ";?&72;" ";?&73
150 WAIT 5
160 PRINT ;TIME
170 END`;

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(target + ' · resume a nested MOS call with its stack, time, keyboard, steps and video intact', async t => {
        const bytes = await build(t, mixed, target);
        const session = await createAssemblySession(mixed, {...options, live: true});
        t.after(() => session.stop());
        const script = [
            {input: 'Y', watches: [0x70]}, {command: 'step'}, {},
            {input: 'X', addresses: [0x2005]}, {}, {elapsedCs: 3}, {elapsedCs: 1, keys: [-1, -66], watches: [0x73]},
            {command: 'step'}, {}, {elapsedCs: 5}
        ];
        const expected = [];
        for (const request of [{}, ...script]) expected.push(await session.resume(request.command, request));
        assert.deepEqual(expected.map(s => s.reason), ['input', 'write', 'cpu', 'input', 'address', 'input', 'input',
            'write', 'cpu', 'input', 'end']);
        assert.equal(expected[3].lastStep.after.s, 0xfb);
        const compare = (a, b) => {
            for (const key of ['instructions', 'cycles', 'lastStep', 'memory', 'screen', 'electron'])
                assert.deepEqual(a[key], b[key], 'Different ' + key + ' at ' + b.reason);
        };
        for (const run of [runCompiledWasm, runCompiledWasmInWorker]) {
            let i = 0;
            function reply(s) {
                if (s.reason === 'entry') return {};
                const reference = expected[i];
                assert.equal(s.reason, reference.reason);
                assert.equal(s.event?.mode, reference.event?.mode);
                assert.equal(s.event?.remainingCs, reference.event?.remainingCs);
                compare(s, reference);
                s.memory.fill(0);
                s.electron.pixels.fill(0);
                if (s.lastStep) s.lastStep.after.a = -1;
                return script[i++];
            }
            const result = await run(bytes, {...options, onElectronStop: run === runCompiledWasm ? reply : async s => reply(s)});
            assert.equal(i, script.length);
            assert.equal(result.exitCode, 0);
            assert.match(result.text, /89 -1 -1 88 255 255\r\n9\r\n/);
            compare(result, expected.at(-1));
        }
    });

    test(target + ' · compiled PIANO accepts separate live notes, watches and quit', async t => {
        const source = withAssembly('piano', await readFile(new URL('../examples/electron-starter/piano.bas', import.meta.url), 'utf8'));
        const wasm = await build(t, source, target);
        const notes = [], keys = ['A', 'S', 'Q'], edits = [];
        const line = source.split('\n').findIndex(row => row.trim() === 'ADC #0') + 1;
        assert.ok(line);
        const change = {command: 'patch', line, mnemonic: 'ADC', before: 0, value: 48};
        const result = await runCompiledWasmInWorker(wasm, {...options, timeoutMs: 15000,
            async onElectronStop(s) {
                if (s.reason === 'input') {
                    assert.equal(s.event.mode, 'poll');
                    assert.ok(keys.length);
                    return {input: keys.shift(), elapsedCs: 2, watches: [0x72]};
                }
                if (s.reason === 'write') {
                    notes.push(s.memory[0x72]);
                    if (notes.length === 1) return {...change, before: 2};
                }
                if (s.reason === 'rejected') {
                    edits.push(s.reason);
                    assert.match(s.message, /changed/);
                    return change;
                }
                if (s.reason === 'patch') {
                    edits.push(s.reason);
                    assert.equal(s.memory[s.lastStep.after.pc + 2], 48);
                }
                return {};
            }});
        assert.equal(result.exitCode, 0);
        assert.deepEqual(keys, []);
        assert.deepEqual(notes, [100, 108]);
        assert.deepEqual(edits, ['rejected', 'patch']);
        assert.match(result.text, /Pitch 148/);
        assert.match(result.text, /Pitch 156/);
        assert.ok(result.electron.sound.notes.length >= 2);
    });
}

test('WASI BASIC breakpoints and variable inspection share the worker with live 6502 stepping', async t => {
    const wasm = await build(t, mixed, 'wasm32-wasi', true);
    const events = [];
    const result = await runCompiledWasmInWorker(wasm, {...options,
        async onDebug(e) {
            if (e.event === 'variables') {
                assert.equal(e.variables.find(v => v.name === 'k%').value, '89');
                return 'step';
            }
            events.push(e.basicLine);
            if (e.reason === 'entry') return {command: 'continue', lineKind: 'basic', breakpoints: [120]};
            return e.basicLine === 120 ? 'inspect' : 'continue';
        },
        async onElectronStop(s) {
            if (s.reason === 'entry') return {};
            if (s.reason === 'cpu') { events.push(s.lastStep.text); return {}; }
            return {input: s.event.mode === 'key' ? 'YX' : '', command: 'step', elapsedCs: s.event.remainingCs ?? 0};
        }});
    assert.deepEqual(events, [10, 120, 'INC $70', 'OSBYTE', 130]);
    assert.equal(result.exitCode, 0);
    await assert.rejects(runCompiledWasm(wasm, {...options, onDebug: () => 'continue'}), {code: 'invalid-abi'});
});

test('live worker renews a spinning CALL across 100,000 instructions, honours explicit bounds and releases keys', async t => {
    const wasm = await build(t, `DIM code% 31:P%=code%
[OPT 2
INC &70
LDA #8:STA &FE05
.loop LDA &AFFF:AND #4:BEQ loop
LDA &9FFF:STA &72
RTS
]
CALL code%:PRINT ;INKEY(-1)`);
    let slices = 0;
    const result = await runCompiledWasmInWorker(wasm, {...options, timeoutMs: 15000,
        async onElectronStop(s) {
            if (s.reason === 'entry') return {};
            if (s.reason === 'slice') {
                if (++slices <= 50) return {};
                return {keys: [-1, -66], watches: [0x72]};
            }
            assert.equal(s.reason, 'write');
            assert.equal(s.memory[0x72], 8);
            return {keys: []};
        }});
    assert.equal(slices, 51);
    assert.ok(result.instructions > 100000);
    assert.equal(result.memory[0x70], 1);
    assert.equal(result.text, '0\r\n');
    await assert.rejects(runCompiledWasm(wasm, {...options, maxGuestInstructions: 2,
        onElectronStop: () => ({command: 'step'})}), /instruction limit/);
});

test('edited INPUT, GET$, MOS line reads and INKEY use one queue without buffered read-ahead', async t => {
    const line = await readFile(new URL('../examples/assembler/nmos6502/line.bas', import.meta.url), 'utf8');
    const wasm = await build(t, 'INPUT LINE a$:b$=GET$:c%=INKEY(2):PRINT a$;b$;c%\n' + line.replace(/^\d+ /gm, ''));
    const replies = [{input: 'Ax'}, {input: '\x7fda\r\nB'}, {elapsedCs: 2}, {input: 'Ax'}, {input: '\x7fda\r'}];
    const modes = [];
    const result = await runCompiledWasmInWorker(wasm, {...options,
        async onElectronStop(s) {
            if (s.reason === 'entry') return {};
            modes.push(s.event.mode);
            assert.ok(replies.length);
            return replies.shift();
        }});
    assert.deepEqual(modes, ['line', 'line', 'poll', 'line', 'line']);
    assert.match(result.text, /AdaB-1/);
    assert.match(result.text, /Name\? Ax\x7fda\n\rHello, Ada/);
    assert.equal(result.memory[0x70], 3);
});

test('live transport rejects malformed replies, preserves cancellation, and leaves scripted runs independent', async t => {
    const wasm = await build(t, 'PRINT "Ready":k%=GET:PRINT ;k%');
    await assert.rejects(runCompiledWasm(wasm, {onElectronStop: () => ({})}), {code: 'invalid-options'});
    await assert.rejects(runCompiledWasm(wasm, {...options, onElectronStop: async () => ({})}), {code: 'async-electron'});
    for (const reply of [{keys: [66]}, {input: '♩'}, {command: 'back'}, {watches: [-1]}, {elapsedCs: -1}, {untilInstruction: -1}])
        await assert.rejects(runCompiledWasm(wasm, {...options, onElectronStop: () => reply}), {code: 'invalid-electron'});
    await assert.rejects(runCompiledWasmInWorker(wasm, {...options, onElectronStop: () => ({input: '♩'})}),
        {code: 'electron-callback', message: /Latin-1/});
    const session = createCompiledWasmSession();
    t.after(() => session.dispose());
    let aborted = false;
    await assert.rejects(session.run(wasm, {...options, onElectronStop(s, {signal}) {
        if (s.reason === 'entry') return {};
        signal.addEventListener('abort', () => { aborted = true; }, {once: true});
        session.cancel();
        return new Promise(() => {});
    }}), e => e.code === 'cancelled' && Buffer.from(e.stdout).toString() === 'Ready\r\n');
    assert.equal(aborted, true);
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'SharedArrayBuffer');
    try {
        Object.defineProperty(globalThis, 'SharedArrayBuffer', {...descriptor, value: undefined});
        await assert.rejects(session.run(wasm, {...options, onElectronStop: () => ({})}),
            {code: 'debug-unavailable', message: /cross-origin isolation/});
    } finally { Object.defineProperty(globalThis, 'SharedArrayBuffer', descriptor); }
    const fresh = await session.run(wasm, {...options, input: 'Y'});
    assert.equal(fresh.text, 'Ready\r\n89\r\n');
    assert.equal(fresh.memory, undefined);
});

test('a BASIC-only key scan and clock loop yields even with no linked guest imports', async t => {
    const wasm = await build(t, 'REPEAT:UNTIL INKEY(-1):REPEAT:UNTIL TIME>=5:PRINT ;TIME', 'wasm32-wasi', true);
    let slices = 0;
    const result = await runCompiledWasmInWorker(wasm, {...options, onDebug: () => 'continue',
        async onElectronStop(s) {
            if (s.reason === 'entry') return {};
            assert.equal(s.reason, 'slice');
            assert.ok(++slices <= 2);
            return slices === 1 ? {keys: [-1]} : {elapsedCs: 5};
        }});
    assert.equal(slices, 2);
    assert.equal(result.text, '5\r\n');
});

// The full matrix compiles 38 complete applications. Keep the German
// sketchbook and the nested TURTLE parser in the regular suite.
for (const {id, lang, source, input} of expandedWorkshops) {
    if (process.env.CRISP_BASIC_EXPANDED_WASM !== '1' && !(id === 'piano' && lang === 'de') &&
        !(id === 'turtle' && lang === 'en')) continue;
    const target = lang === 'en' ? 'wasm32-wasi' : 'wasm32-brickwright';
    test(target + ' · expanded ' + id + ' · ' + lang + ' · each key reaches the same 6502 routine', async t => {
        const wasm = await build(t, source, target);
        const vm = createAssemblyInterpreter(source, {...options, live: true});
        let i = 0, events = 0, steps = 0;
        function feed(event) {
            if (event.mode === 'wait') return {elapsedCs: event.remainingCs};
            assert.ok(i < input.length, 'Unexpected extra keyboard wait');
            return {input: input[i++], elapsedCs: 1};
        }
        for (const event of vm.events) {
            assert.ok(++events <= 250000);
            if (event.step) steps++;
            if (event.kind === 'input') vm.feed(feed(event));
        }
        assert.equal(i, input.length);
        i = 0;
        const result = await runCompiledWasmInWorker(wasm, {...options, timeoutMs: 30000,
            onElectronStop: s => s.reason === 'input' ? feed(s.event) : {}});
        const expected = vm.snapshot();
        assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
        assert.equal(i, input.length);
        assert.ok(steps > 0);
        assert.equal(result.instructions, steps);
        assert.deepEqual(result.memory.slice(0x72, 0x74), expected.memory.slice(0x72, 0x74));
        assert.equal(result.screen.mode, 1);
        assert.ok(result.electron.pixels.some(Boolean) && result.electron.pixels.some(c => !c));
        if (id === 'piano') {
            assert.ok(String.fromCharCode(...result.screen.cells).includes(lang === 'de' ? 'NACH GEHÖR' : 'PLAY BY EAR'));
            assert.ok(result.electron.sound.notes.some(n => n.pitch === 61));
        }
    });
}

test('the larger Electron C stack stays inside fixed memory and respects explicit budgets and profiles', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'cb-electron-stack-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const target = 'wasm32-wasi', output = join(dir, 'app.wasm'), sourcePath = join(dir, 'app.c');
    for (const [assembler, source, limits, expectedKiB] of [
        ['nmos6502', 'k%=GET', {}, 512],
        ['nmos6502', 'k%=GET', {stackBytes: 65536}, 64],
        ['nmos6502', 'k%=GET', {memoryBytes: 1024 * 1024}, 64],
        ['nmos6502', 'DIM code% 7:PRINT code%', {}, 64],
        ['w65c02', 'k%=GET', {}, 64],
        [null, 'k%=GET', {}, 64]
    ]) {
        await writeFile(sourcePath, compileSource(source, {target, assembler}).c);
        const {resources} = await buildCompiledC({target, output, sourcePath, ...limits});
        assert.equal(resources.stackBytes, expectedKiB * 1024);
        assert.equal(resources.linearMemoryBytes, limits.memoryBytes ?? 16 * 1024 * 1024);
        assert.equal(resources.memoryGrowth, false);
    }
});

const replayListing = `10 MODE 0
20 DIM code% 31:P%=code%
30 [OPT 2
40 STA &72
50 CLC
60 ADC #0
70 STA &73
80 RTS
90 ]
100 A%=GET
110 CALL code%
120 PRINT ;?&73
130 PRINT GET$
140 END`;

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(target + ' · compiled debugger rewinds within Continue and restores a patched CALL', async t => {
        const {createCompiledElectronSession} = await import('../src/assembler/compiled-session.mjs');
        const original = await build(t, replayListing, target);
        let builds = 0;
        const open = source => {
            const session = createCompiledElectronSession(source, {target, async build(text, requested, {assembler}) {
                builds++;
                assert.equal(assembler, 'nmos6502');
                assert.equal(text, replayListing);
                assert.equal(requested, target);
                return {bytes: original, target};
            }});
            t.after(() => session.stop());
            return session;
        };
        const session = open(replayListing);
        assert.equal((await session.resume()).reason, 'input');
        const write = await session.resume('continue', {input: 'A', elapsedCs: 3, keys: [-66], watches: [0x73]});
        assert.equal(write.reason, 'write');
        assert.equal(write.memory[0x73], 65);
        assert.equal(write.listing.length, 5);
        assert.equal(write.event.step.source.line, 7);
        let back = await session.resume('back');
        assert.equal(back.instructions, write.instructions - 1);
        assert.equal(back.lastStep.text, 'ADC #$00');
        assert.equal(back.memory[0x73], 0);
        back = await session.resume('back');
        assert.equal(back.lastStep.text, 'CLC');
        assert.equal(back.memory[0x72], 65);
        assert.equal((await session.resume('patch', {source: replayListing + '\n150 END'})).reason, 'rejected');
        const edited = replayListing.replace('#0', '#&20');
        const patch = await session.resume('patch', {source: edited});
        assert.equal(patch.reason, 'patch');
        assert.equal(patch.canBack, false);
        assert.equal(patch.listing.find(row => row.line === 6).bytes[1], 32);
        assert.equal((await session.resume('step')).lastStep.after.a, 97);
        const paused = await session.resume('continue', {addresses: [0x2005]});
        assert.equal(paused.reason, 'address');
        assert.equal(paused.memory[0x73], 97);
        assert.equal(builds, 1);
        const {checkpoint} = await session.resume('checkpoint');
        session.stop();
        assert.ok(checkpoint.length < 2048);
        assert.ok(!checkpoint.includes('MODE 0'));
        const corrupted = JSON.parse(checkpoint);
        corrupted.rows[0][0].input = 'B';
        await assert.rejects(open(edited).resume('restore', {checkpoint: JSON.stringify(corrupted)}), /checkpoint/);
        await assert.rejects(open(replayListing).resume('restore', {checkpoint}), /checkpoint/);
        assert.equal(builds, 1);
        const fresh = open(edited);
        const restored = await fresh.resume('restore', {checkpoint});
        assert.equal(builds, 2);
        assert.deepEqual(restored, {...paused, reason: 'restored'});
        assert.equal((await fresh.resume('back')).lastStep.text, 'ADC #$20');
        assert.equal((await fresh.resume()).reason, 'input');
        const end = await fresh.resume('continue', {input: 'Z'});
        assert.equal(end.reason, 'end');
        assert.match(end.text, /97\r\nZ/);
    });
}

test('compiled debugger cancels a pending build and a non-yielding BASIC loop', async t => {
    const {createCompiledElectronSession} = await import('../src/assembler/compiled-session.mjs');
    const target = 'wasm32-wasi';
    const stalled = createCompiledElectronSession(replayListing, {target, build: (source, target, {signal}) =>
        new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)))});
    const running = stalled.resume();
    await assert.rejects(stalled.resume(), /already running/);
    stalled.stop();
    await assert.rejects(running, {code: 'cancelled'});
    const idle = createCompiledElectronSession(replayListing, {target, timeoutMs: 25, build: () => new Promise(() => {})});
    await assert.rejects(idle.resume(), {code: 'timeout'});
    const source = 'REPEAT:UNTIL FALSE';
    const bytes = await build(t, source);
    const loop = createCompiledElectronSession(source, {target, timeoutMs: 300, build: () => ({bytes, target})});
    await assert.rejects(loop.resume(), {code: 'timeout'});
});

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(target + ' · live Starter words survive an input pause, rebuild and replay', async t => {
        const {createCompiledElectronSession} = await import('../src/assembler/compiled-session.mjs');
        const source = 'DIM c% 3:P%=c%\n[OPT 2:RTS]\nCALL c%\na%=!&FC00:!&FC00=a%:k%=GET:!&FC00=!&FC00+k%';
        const bytes = await build(t, source, target);
        const open = value => {
            const starterData = Int32Array.of(-7, value);
            const worker = createCompiledElectronSession(source, {target, starterData, build: async listing => {
                assert.equal(listing, source);
                return {target, bytes};
            }});
            starterData.fill(0);
            t.after(() => worker.stop());
            return worker;
        };
        const worker = open(88);
        const pause = await worker.resume();
        assert.equal(pause.reason, 'input');
        assert.deepEqual(pause.electron.starter.output, Int32Array.of(-7));
        const {checkpoint} = await worker.resume('checkpoint');
        worker.stop();
        await assert.rejects(open(89).resume('restore', {checkpoint}), /diverged/);
        const restored = open(88);
        assert.equal((await restored.resume('restore', {checkpoint})).reason, 'restored');
        const frame = await restored.resume('continue', {input: 'A'});
        assert.equal(frame.reason, 'end');
        assert.deepEqual(frame.electron.starter.output, Int32Array.of(-7, 153));
    });
}

const pitched = `10 MODE 0
20 DIM extra% 31,notes%(1,12),labels$(2):P%=extra%
30 [OPT 2
40 STA &72
50 CLC
60 ADC #7
70 STA &73
80 RTS
90 ]
100 A%=35:notes%(1,11)=42:labels$(2)="C":wide%%=9007199254740993
110 pitch%=USR(extra%) AND 255
120 notes%(0,0)=pitch%:PRINT ;pitch%
130 END`;

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(target + ' · BASIC stops, indexed reads and replay on both sides of USR', async t => {
        const {createCompiledElectronSession} = await import('../src/assembler/compiled-session.mjs');
        const bytes = await build(t, pitched, target, true);
        const open = (listing = pitched) => {
            const session = createCompiledElectronSession(listing, {target, debug: true,
                build(text, selected, {debug, assembler}) {
                    assert.equal(text, pitched);
                    assert.equal(selected, target);
                    assert.equal(debug, true);
                    assert.equal(assembler, 'nmos6502');
                    return {target, bytes};
                }});
            t.after(() => session.stop());
            return session;
        };
        const session = open();
        const first = await session.resume('basic');
        assert.equal(first.event.line, 1);
        assert.equal(first.reason, 'basic');
        const before = await session.resume('continue', {lines: [11]});
        assert.equal(before.reason, 'breakpoint');
        assert.deepEqual(before.event, {kind: 'basic', line: 11, basicLine: 110, depth: 0});
        assert.equal(before.variables['A%'], '35');
        assert.equal(before.variables['wide%%'], '9007199254740993');
        assert.equal(before.variables['pitch%'], undefined);
        assert.equal(before.instructions, 0);
        assert.equal(before.memory[0x2003], 0x69);
        assert.deepEqual(before.arrays['labels$'].values, ['', '', 'C']);
        assert.deepEqual(before.arrays['notes%'].bounds, [1, 12]);
        assert.equal(before.arrays['notes%'].partial, true);
        const {checkpoint} = await session.resume('checkpoint');
        const read = indices => session.resume('inspect', {element: {name: 'notes%', indices}});
        assert.equal((await read([1, 11])).arrayCell.value, '42');
        assert.equal((await read([2, 0])).arrayCell.value, null);
        assert.equal((await read([1])).arrayCell.value, null);
        assert.equal((await session.resume('checkpoint')).checkpoint, checkpoint);
        session.stop();
        const fresh = open();
        assert.deepEqual(await fresh.resume('restore', {checkpoint}), {...before, reason: 'restored'});
        const cpu = await fresh.resume('step');
        assert.equal(cpu.reason, 'cpu');
        assert.equal(cpu.event.step.source.line, 4);
        assert.equal(cpu.lastStep.after.a, 35);
        assert.equal(cpu.memory[0x72], 35);
        assert.equal((await fresh.resume('back')).event.line, 11);
        const write = await fresh.resume('basic', {watches: [0x73]});
        assert.equal(write.reason, 'write');
        assert.equal(write.memory[0x73], 42);
        // Arm a new source breakpoint while suspended in the guest.
        const after = await fresh.resume('continue', {lines: [12]});
        assert.equal(after.reason, 'breakpoint');
        assert.equal(after.lastStep.text, 'RTS');
        assert.equal(after.variables['pitch%'], '42');
        assert.equal(after.arrays['notes%'].values[0], '0');
        const next = await fresh.resume('basic');
        assert.equal(next.reason, 'basic');
        assert.equal(next.event.line, 12);
        assert.equal(next.arrays['notes%'].values[0], '42');
        assert.equal((await fresh.resume('back')).arrays['notes%'].values[0], '0');
        assert.equal((await fresh.resume('back')).lastStep.text, 'RTS');
        assert.equal((await fresh.resume('basic')).variables['pitch%'], '42');
        assert.match((await fresh.resume()).text, /42\r\n$/);

        const patched = open();
        assert.equal((await patched.resume('continue', {lines: [1]})).reason, 'breakpoint');
        await patched.resume('continue', {lines: [11]});
        await patched.resume('inspect', {element: {name: 'notes%', indices: [1, 11]}});
        const source = pitched.replace('ADC #7', 'ADC #8');
        assert.equal((await patched.resume('patch', {source})).event.line, 11);
        const saved = await patched.resume('checkpoint');
        const resumed = open(source);
        assert.equal((await resumed.resume('restore', saved)).event.line, 11);
        assert.equal((await resumed.resume('basic')).variables['pitch%'], '43');
        assert.match((await resumed.resume()).text, /43\r\n$/);
    });
}

test('mixed debugger rejects missing instrumentation and invalid controls before continuing', async t => {
    const {createCompiledElectronSession} = await import('../src/assembler/compiled-session.mjs');
    const target = 'wasm32-wasi';
    const bytes = await build(t, pitched, target);
    const session = () => createCompiledElectronSession(pitched, {target, debug: true, build: () => ({target, bytes})});
    await assert.rejects(session().resume('basic'), {code: 'missing-debug'});
    await assert.rejects(session().resume('continue', {lines: [0]}), /breakpoint/);
    await assert.rejects(session().resume('continue', {lines: Array(65).fill(1)}), /at most 64/);
    await assert.rejects(runCompiledWasm(bytes, {...options, mixedDebug: true}), {code: 'invalid-options'});
});

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(target + ' · open an earlier CPU-only PIANO checkpoint and finish the held note in BASIC', async t => {
        const {createCompiledElectronSession} = await import('../src/assembler/compiled-session.mjs');
        const source = withAssembly('piano', await readFile(new URL('../examples/electron-starter/piano.bas', import.meta.url), 'utf8'));
        const site = source.split('\n').findIndex(line => line.includes('playPitch%=USR(extra%)')) + 1;
        assert.ok(site);
        const open = debug => {
            const session = createCompiledElectronSession(source, {target, debug,
                build: async text => ({bytes: await build(t, text, target, debug), target})});
            t.after(() => session.stop());
            return session;
        };
        const legacy = open(false);
        const cpu = await legacy.resume('continue', {input: 'a', watches: [0x72]});
        assert.equal(cpu.reason, 'write');
        const saved = await legacy.resume('checkpoint');
        legacy.stop();
        const current = open(true);
        const restored = await current.resume('restore', saved);
        assert.deepEqual(restored, {...cpu, reason: 'restored'});
        const returned = await current.resume('basic');
        assert.equal(returned.event.line, site + 1);
        assert.equal(returned.variables['playPitch%'], '100');
        assert.equal(returned.lastStep.text, 'RTS');
        const second = await current.resume('continue', {input: 'a', lines: [site]});
        assert.equal(second.reason, 'breakpoint');
        assert.equal(second.variables['A%'], '100');
        assert.ok(second.event.depth > 0);
        assert.equal((await current.resume('step')).memory[0x72], 100);
        const edit = source.replace('ADC #0', 'ADC #48');
        assert.equal((await current.resume('patch', {source: edit})).reason, 'patch');
        const higher = await current.resume('basic');
        assert.equal(higher.variables['playPitch%'], '148');
        assert.equal(higher.memory[0x73], 148);
        assert.equal((await current.resume('continue', {input: 'q'})).reason, 'end');
    });
}
