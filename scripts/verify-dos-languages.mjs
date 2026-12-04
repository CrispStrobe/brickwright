// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {libraryMedia, openLibraryMedia, readLibraryCode} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const primes = '2 3 5 7 11 13 17 19 23 29 31 37 41 43 47';
const routes = new Map([
    ['ack-pascal', {slot: 'com', variant: '8086', output: /Primes up to 50:/,
        lines: [primes, 'done.']}],
    ['ack-c', {slot: 'com', variant: '8086', output: /Factorials, compiled by ACK, running on the 8086:/,
        lines: [1, 2, 6, 24, 120, 720, 5040, 40320].map((value, index) => `${index + 1}! = ${value}`)}],
    ['ack-modula2', {slot: 'com', variant: '8086', output: /Primes up to 50, from Modula-2:/,
        lines: [primes, 'done.']}],
    ['small-c', {slot: 'exe', variant: '8086', launchMs: 480_000, output: /^SMALL-C RESULT 42\s*$/}],
    ['fe-dos', {slot: 'exe', variant: '80186', source: 'PROG.FE',
        output: /^fe Lisp on DOS \(8086\)\s+6 \* 7 = 42\s+5! = 120\s+fib\(10\) = 55\s*$/}],
    ['forth-dos', {slot: 'exe', variant: '80186', source: 'PROG.FTH', seconds: 480,
        output: /^zForth on DOS \(8086\)\s+49\s+42\s+64\s+5\s+4\s+3\s+2\s+1\s*$/}],
    ['tcl-dos', {slot: 'exe', variant: '80186', source: 'PROG.TCL',
        output: /^partcl on DOS \(8086\)\s+42\s+120\s+720\s*$/}],
    ['ubasic-dos', {slot: 'exe', variant: '80186', source: 'PROG.BAS', output: /^42\s*$/}],
    ['f83', {slot: 'com', variant: '8086', banner: /8086 Forth 83 Model/}],
    ['volksforth', {slot: 'com', variant: '8086', banner: /volksFORTH-83 rev[.] 3[.]81[.]41/i}]
]);

const debugWindow = new EventTarget();

async function withCatalogConsole (id, route, exercise, {dosSource, smallCSource} = {}) {
    const item = libraryMedia.find(candidate => candidate.id === id);
    assert.ok(item, `Missing catalog entry for ${id}.`);
    const signal = AbortSignal.timeout(route.launchMs ?? 120_000);
    const config = await openLibraryMedia(item, {signal});
    let runner;
    try {
        const {mode} = await runMachineConfig(config, {
            signal, dosSource, smallCSource, awaitBoot: true,
            dispatch (detail) {
                async function attach () {
                    assert.equal(detail.kind, 'i8086');
                    assert.equal(detail.slotId, route.slot);
                    assert.equal(detail.dosVariant, route.variant);
                    if (route.source) assert.ok(detail.dosFiles?.get(route.source)?.length, `Missing ${route.source}.`);
                    if (dosSource) {
                        assert.match(new TextDecoder().decode(detail.dosFiles.get(dosSource.name)), /PRINT 6\*9/i);
                    }
                    const runtime = {targets: [], on () {}, off () {}, emit () {}};
                    runner = createDebugRunner({vm: {runtime}, targetKind: detail.kind, bootMedia: {
                        ...detail, slot: detail.slotId
                    }});
                    const started = await runner.start({paused: true});
                    const state = runner.state();
                    assert.ok(started?.accepted !== false && state.phase !== 'error', state.message);
                    assert.equal(runner.i8086MediaIo?.terminalName, 'DOS Console');
                    assert.equal(runner.i8086MediaIo?.dosKeyboard, true);
                }
                attach().then(detail.bootCompletion.resolve, detail.bootCompletion.reject);
            }
        });
        assert.equal(mode, 'functional');
        const target = debugWindow.__benchTarget;
        assert.ok(target, `The ${id} launch attached no CPU target.`);
        const inspect = () => {
            const state = runner.state();
            const serial = (state.serialOutput || []).join('\n').trim();
            const output = serial || runner.dosScreenText().join('\n').trim();
            return {...state, output};
        };
        const wait = (predicate, label, seconds = 30) => {
            for (let tick = 0; tick < seconds * 4; tick++) {
                target.run();
                target.runFor(250_000_000);
                const state = inspect();
                if (predicate(state)) return state;
                assert.notEqual(state.phase, 'error', state.message);
            }
            const {output, message} = inspect();
            assert.fail(`${id} did not reach ${label} in ${seconds}s of guest time. ${message || ''}\n${output}`);
        };
        await exercise({runner, wait});
    } finally {
        runner?.destroy();
        delete debugWindow.__benchTarget;
    }
}

function verifyBatchProgram ({wait}, route) {
    const {output, message} = wait(state => /exited with code \d+/i.test(state.message || ''),
        'DOS process exit', route.seconds);
    assert.equal(message, 'program exited with code 0');
    assert.match(output, route.output);
    const lines = output.split('\n').map(line => line.trim().replace(/ +/g, ' '));
    for (const line of route.lines || []) assert.ok(lines.includes(line), `Missing ${line} in:\n${output}`);
}

function verifyForthConsole ({runner, wait}, route) {
    wait(({output}) => route.banner.test(output), 'the named Forth banner');
    runner.sendSerial(': SQUARE DUP * ;\r');
    wait(({output}) => /SQUARE DUP \* ;\s+ok/i.test(output), 'acknowledgment of the new word');
    runner.sendSerial('7 SQUARE .\r');
    wait(({output}) => /7 SQUARE \.\s+49\s+ok/i.test(output), '49 from the compiled Forth word');
    runner.stop();
    assert.equal(runner.state().phase, 'idle');
}

async function verifyRoute (id) {
    const route = routes.get(id);
    if (id === 'small-c') {
        const item = libraryMedia.find(candidate => candidate.id === id);
        const {text} = await readLibraryCode(item, {signal: AbortSignal.timeout(30_000)});
        assert.match(text, /6 \* 7/);
        await withCatalogConsole(id, route, session => verifyBatchProgram(session, route), {smallCSource: text});
        const edited = {...route, output: /^SMALL-C RESULT 48\s*$/};
        await withCatalogConsole(id, edited, session => verifyBatchProgram(session, edited),
            {smallCSource: text.replace('6 * 7', '6 * 8')});
        assert.match(text, /stdio[.]h/);
        await assert.rejects(withCatalogConsole(id, route, () => assert.fail('Unexpected guest launch'),
            {smallCSource: text.replace('stdio.h', 'absent.h')}), /Small-C compiler failed.*open failure on include file/s);
        return 'original and edited C compiled inside DOS, then the missing header returned a compiler diagnostic';
    }
    if (route.banner) {
        await withCatalogConsole(id, route, session => verifyForthConsole(session, route));
        return 'the named Forth accepted a definition and printed 49 through the DOS Console';
    }
    await withCatalogConsole(id, route, session => verifyBatchProgram(session, route));
    if (id === 'ubasic-dos') {
        const dosSource = {name: route.source, text: '10 PRINT 6*9\n'};
        await withCatalogConsole(id, route, session => verifyBatchProgram(session, {...route, output: /^54\s*$/}), {dosSource});
        return 'the original program printed 42 and the edited Code source printed 54 in a fresh DOS session';
    }
    return 'the mounted catalog program produced the expected output and returned DOS exit code 0';
}

const requested = process.argv.slice(2);
if (requested.some(id => !routes.has(id))) {
    console.error(`Usage: node scripts/verify-dos-languages.mjs [${[...routes.keys()].join(' | ')}] …`);
    process.exitCode = 2;
} else {
    globalThis.window = debugWindow;
    try {
        for (const id of requested.length ? [...new Set(requested)] : routes.keys()) {
            try {
                console.log(`Starting ${id}`);
                const result = await verifyRoute(id);
                console.log(`PASS ${id}: ${result}`);
            } catch (error) {
                process.exitCode = 1;
                console.error(`FAIL ${id}: ${error.stack || error}`);
            }
        }
    } finally {
        delete globalThis.window;
    }
}
