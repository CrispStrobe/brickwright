// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {setImmediate as tick, setTimeout as delay} from 'node:timers/promises';
import {picoEdition, picoListing, picoVdu} from '../overlay/scratch-gui/src/lib/bw-basic/electron-pico.js';
import {PicoUart} from '../overlay/scratch-gui/src/lib/bw-basic/pico-uart.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const profile = {id: 'pico-bbcbasic', dialect: 'bbc', media: 'picobb-rp2040'};
const gui = new URL('../overlay/scratch-gui/', import.meta.url);
const program = picoListing({id: 'piano', language: 'en'}, [
    'REM SPDX-License-Identifier: BSD-3-Clause', 'PROCmain', 'END', 'DEF PROCmain',
    'A%=FALSE', 'MODE 1', 'PRINT "PLAY"', 'A%=GET', 'PRINT A%', 'DRAW -7,81',
    'SOUND 1,-12,53,4', 'ENDPROC'
].join('\n'));

async function firmwarePort () {
    const [{createRp2040jsAdapter}, {picoFlash}, uf2, lock] = await Promise.all([
        import('bw-board/rp2040js-adapter.js'), import('../overlay/scratch-gui/src/lib/bw-basic/live-pico.js'), readFile(process.env.PICOBB_UF2),
        readFile(new URL('../scripts/picobb/picobb.lock.json', import.meta.url), 'utf8').then(JSON.parse)
    ]);
    assert.equal(createHash('sha256').update(uf2).digest('hex'), lock.firmware.flash.sha256);
    const adapter = createRp2040jsAdapter({clockHz: 125000000});
    adapter.bootFromFlash(picoFlash(uf2));
    const uart = adapter.rp2040.uart[0];
    const incoming = [];
    const outgoing = [];
    let reading = false;
    adapter.onSerial(byte => outgoing.push(byte));
    return {
        async open ({baudRate}) {
            assert.equal(baudRate, 115200);
            reading = true;
            this.writable = new WritableStream({async write (bytes) {
                assert.ok(bytes.length <= 16, 'UART write must fit the hardware FIFO');
                incoming.push(...bytes);
                // Resolve only when the simulated FIFO accepts this write.
                while (reading && incoming.length) await tick();
            }});
            this.readable = new ReadableStream({async pull (controller) {
                try {
                    while (!outgoing.length) {
                        if (!reading) return;
                        const yieldAt = performance.now() + 2;
                        do {
                            if (uart.rxFIFO.empty) for (const byte of incoming.splice(0, 16)) uart.feedByte(byte);
                            adapter.advanceNs(75000);
                            assert.equal(adapter.takeResetRequest(), null, 'PicoBB reset during UART replay');
                        } while (!outgoing.length && performance.now() < yieldAt);
                        if (!outgoing.length) await tick();
                    }
                    controller.enqueue(Uint8Array.from(outgoing.splice(0)));
                } catch (error) {
                    reading = false;
                    throw error;
                }
            }, cancel () { reading = false; }});
        },
        async close () { this.closed = true; }
    };
}

const emulated = {skip: !process.env.PICOBB_UF2, timeout: 150000};

test('the Web Serial companion exchanges raw UART bytes with the pinned PicoBB firmware', emulated, async t => {
    const port = await firmwarePort();
    const notes = [];
    const run = new PicoUart({port, signal: t.signal, profile, pace: tick, onSound: note => notes.push(note),
        update: terminal => {
            if (terminal.output.includes('PLAY') && !terminal.interacted) assert.ok(run.feedKey(139));
        }});
    await run.run(program);
    assert.equal(port.closed, true);
    assert.ok(run.terminal.done);
    assert.match(run.terminal.output, /PLAY\s+139/);
    assert.ok(run.terminal.output.includes(picoVdu(5, -7, 81)));
    assert.deepEqual(notes.map(n => [n.pitch, n.amplitude, n.duration]), [[53, -12, 4]]);
});

// Sending all three full listings is CPU-bound on busy hosts. Keep the
// per-command acknowledgement deadline in PicoUart and bound each prompt
// below, so the overall deadline allows slow progress without hiding stalls.
test('one RP2040 boot runs edited INTRO, PIANO and a return to the visited menu',
    {...emulated, timeout: 240000}, async t => {
    const port = await firmwarePort();
    const load = async (id, language) => picoListing({id, language},
        await readFile(new URL('static/electron-wasm/' + id + '-' + language + '.bas', gui), 'utf8'));
    const intro = (await load('intro', 'en')).replace('WELCOME TO ELECTRON STARTER', 'UART WORKSHOP');
    const actions = [
        ['intro', 'UART WORKSHOP', ' '], ['intro', 'CHOOSE AN ACTIVITY', '3\r'],
        ['piano', 'P I A N O', 'a'], ['piano', 'Note C4   Pitch 53', 'q'], ['intro', 'visited', 'q\r']
    ];
    const pitches = [];
    const visited = [];
    let promptStarted;
    const run = new PicoUart({port, signal: t.signal, profile: {...profile, library: 'crispbasic'}, load, pace: tick,
        onSound: note => { if (note.action === 'note') pitches.push(note.pitch); },
        update: terminal => {
            if (!actions.length) return;
            const [id, label, keys] = actions[0];
            if (terminal.phase !== 'running' || terminal.finished) {
                promptStarted = undefined;
                return;
            }
            promptStarted ??= performance.now();
            if (terminal.activity.id === id && terminal.output.includes(label)) {
                for (const ch of keys) assert.ok(run.feedKey(ch.charCodeAt(0)));
                visited.push(id + ': ' + label);
                actions.shift();
                promptStarted = undefined;
            } else if (performance.now() - promptStarted > 15000) {
                assert.fail(`Expected "${label}" in ${id}, saw ${terminal.activity.id}: ${JSON.stringify(terminal.output.slice(-200))}`);
            }
        }});
    await run.run(intro);
    t.diagnostic(visited.join(' → '));
    assert.equal(port.closed, true);
    assert.deepEqual(actions, []);
    assert.ok(run.terminal.commands.some(line => line.includes('UART WORKSHOP')));
    assert.ok(pitches.includes(53));
});

const frame = (op, ...args) => {
    const data = new DataView(new ArrayBuffer(24));
    [0x5042ff, op, ...args].forEach((n, i) => data.setInt32(4 * i, n, true));
    return new Uint8Array(data.buffer);
};
const banner = 'BBC BASIC for Pico Console v0.50\r\n>';
const until = async condition => {
    const end = performance.now() + 3000;
    while (!condition()) {
        if (performance.now() >= end) assert.fail('PicoBB did not reach the expected state');
        await delay(5);
    }
};

// Binary and VT100 fragments can end anywhere inside one Web Serial read.
function serialPort () {
    let pending = '';
    let feed;
    const port = {
        commands: [], keys: [], closes: 0, runs: 0,
        async open ({baudRate}) {
            assert.equal(baudRate, 115200);
            this.readable = new ReadableStream({start (controller) { feed = controller; }});
            this.writable = new WritableStream({write (chunk) {
                assert.ok(chunk instanceof Uint8Array && chunk.length <= 16);
                if (port.running && chunk[0] !== 3) {
                    port.keys.push(...chunk);
                    return;
                }
                pending += String.fromCharCode(...chunk);
                if (!pending.endsWith('\r')) return;
                const command = pending.slice(0, -1);
                pending = '';
                port.commands.push(command);
                if (command === '') port.send(banner);
                else if (command === 'RUN') {
                    port.runs++;
                    port.running = true;
                    port.send('RU');
                    if (!port.pause) port.send('N\r\n');
                } else {
                    port.send(port.badEcho ? 'WRONG' : command);
                    port.send('\r\n>');
                }
            }});
        },
        send (chunk) { feed.enqueue(typeof chunk === 'string' ? new TextEncoder().encode(chunk) : chunk); },
        finish (...records) {
            this.running = false;
            for (const record of records) this.send(record);
            this.send('\r\n>');
        },
        disconnect () { feed.close(); },
        async close () {
            assert.equal(this.readable.locked || this.writable.locked, false);
            this.closes++;
        }
    };
    return port;
}

function fixture (options = {}) {
    const port = serialPort();
    const controller = new AbortController();
    const notes = [];
    const run = new PicoUart({profile, port, signal: controller.signal, update () {},
        onSound: note => notes.push(note), ...options});
    return {port, controller, notes, run};
}

test('a split RUN echo gates keys and binary notes retain signed arguments and embedded escape bytes', async () => {
    const {port, run, notes} = fixture();
    port.pause = true;
    const done = run.run(program);
    port.send('Waiting for connec');
    port.send('tion\r\n');
    await until(() => port.running);
    assert.equal(run.feedKey(65), false);
    assert.deepEqual(port.commands.slice(0, 2), ['', 'NEW']);
    assert.ok(port.commands.includes('6 A%=FALSE'));
    assert.ok(!port.commands.some(command => command.includes('PROCbwRestore') || command.includes('PROCbwSave')));
    port.send('N\r\nTITLE\x1b[2;');
    port.send('3H');
    const draw = frame(5, -7, 27);
    const note = frame(15, 1, -12, 53, 4);
    for (const byte of [...draw, ...note]) port.send(Uint8Array.of(byte));
    await until(() => notes.length === 1);
    assert.equal(run.terminal.output, 'TITLE' + String.fromCharCode(31, 2, 1) + picoVdu(5, -7, 27));
    assert.equal(notes[0].amplitude, -12);
    assert.equal(run.feedKey(139), true);
    await until(() => port.keys.length === 3);
    assert.deepEqual(port.keys, [27, 91, 65]);
    port.finish(frame(16), frame(32));
    await done;
    assert.equal(notes.at(-1).action, 'off');
    assert.equal(run.feedKey(65), false);
    assert.equal(port.closes, 1);
});

test('cursor keys enter the bounded UART queue as complete escape sequences', async () => {
    const {port, run} = fixture();
    const done = run.run(program);
    port.send(banner);
    await until(() => run.terminal.phase === 'running');
    for (let count = 0; count < 126; count++) assert.equal(run.feedKey(65), true);
    assert.equal(run.feedKey(139), false);
    assert.equal(run.feedKey(66), true);
    assert.equal(run.feedKey(67), true);
    assert.equal(run.feedKey(68), false);
    await until(() => port.keys.length === 128);
    assert.deepEqual(port.keys, [...Array(126).fill(65), 66, 67]);
    assert.equal(run.feedKey(139), true);
    await until(() => port.keys.length === 131);
    assert.deepEqual(port.keys.slice(-3), [27, 91, 65]);
    port.finish(frame(32));
    await done;
});

test('INTRO reuses one physical session and the edited menu, and verifies each fresh NEW', async () => {
    const intro = program.replace('en piano', 'en intro').replace('"PLAY"', '"EDIT"') +
        '\n20 DEF PROCcontrollerSwitch\n21 ENDPROC';
    const loads = [];
    const {port, run} = fixture({load: async (id, language) => {
        loads.push([id, language]);
        return program;
    }});
    const done = run.run(intro);
    port.send(banner);
    await until(() => port.runs === 1);
    port.finish(frame(30, 0, 0, 2, 0), frame(31, 0, 0, 0, 0x454c53));
    await until(() => port.runs === 2);
    port.finish(frame(30, 4, 0, 2, 0), frame(31, 0, 0, 0, 0x454c53));
    await until(() => port.runs === 3);
    port.finish(frame(32));
    await done;
    assert.deepEqual(loads, [['piano', 'en']]);
    assert.equal(port.commands.filter(line => line === 'NEW').length, 3);
    assert.equal(port.commands.filter(line => line.includes('"EDIT"')).length, 2);
    assert.ok(port.commands.some(line => line.includes('S%=4:')));
    assert.equal(port.closes, 1);
});

test('a foreign prompt never receives NEW and a wrong echo stops before the first listing line', async () => {
    for (const badEcho of [false, true]) {
        const {port, run} = fixture();
        port.badEcho = badEcho;
        const done = run.run(program);
        port.send(badEcho ? banner : 'Other BASIC\r\n>');
        await assert.rejects(done, badEcho ? /rejected line/ : /banner/);
        assert.deepEqual(port.commands, badEcho ? ['NEW'] : []);
        assert.equal(port.closes, 1);
    }
});

test('empty serial reads do not extend a partial record deadline', async () => {
    const {run} = fixture();
    run.prepare(program);
    const terminal = run.terminal;
    terminal.phase = 'running';
    terminal.serial(255);
    terminal.deadline = 42;
    const reads = [{value: new Uint8Array(0)}, {done: true}];
    run.reader = {async read () { return reads.shift(); }};
    await assert.rejects(run.receive(), /disconnected/);
    assert.equal(terminal.deadline, 42);
    assert.equal(terminal.frameLength, 1);
});

test('Stop, EOF, incomplete frames and file requests discard queued keys and silence the terminal', async () => {
    for (const mode of ['stop', 'eof', 'partial', 'file', 'signature']) {
        const {port, controller, run} = fixture({recordTimeout: 30});
        const done = run.run(program);
        port.send(banner);
        await until(() => run.terminal.phase === 'running');
        let silenced = false;
        run.terminal.sound.stop = () => { silenced = true; };
        if (mode === 'file') port.send(frame(40));
        else if (mode === 'signature') port.send(new Uint8Array(24).fill(255));
        else {
            port.send(frame(15, 1, -12, 53, 4).slice(0, 12));
            await until(() => run.terminal.frameLength === 12);
            if (mode === 'stop') {
                assert.ok(run.feedKey(65));
                controller.abort();
            } else if (mode === 'eof') port.disconnect();
        }
        await assert.rejects(done, {stop: /abort/i, eof: /disconnected/, partial: /Incomplete/,
            file: /Unknown PicoBB/, signature: /Invalid PicoBB/}[mode]);
        assert.equal(run.terminal.frameLength, 0);
        assert.equal(run.terminal.keys, '');
        assert.equal(port.closes, 1);
        assert.equal(silenced, true);
        assert.deepEqual(port.keys, []);
    }
});

test('Code owns the port selector, prompt, VDU and Direct keys until Stop or a source change', async () => {
    const {codeDocumentEditorClass, codeEditorMethod} = await import('./helpers/code-document-editor.mjs');
    const src = readPseudocodeImporterSource();
    // disposeCodeRun closes the Z80-bench BBC BASIC screen face since #2647.
    const methods = ['async runPicoCompanion (profile) {', 'disposeCodeRun ({retainBbcScreen = false, consoleAdmission} = {}) {', 'closeBbcZ80Screen () {',
        'syncCodeRunRoute () {', 'directBasicKey (event) {'].map(key => codeEditorMethod(src, key)).join('\n');
    const navigator = {serial: {}};
    const Editor = codeDocumentEditorClass(src, methods, {navigator, picoEdition, window: new EventTarget()});
    const editor = new Editor();
    editor.state = {lang: 'basic', libraryTarget: 'pico', basicProfile: profile.id, buffers: {basic: program},
        basicOutputRunId: 0};
    editor.props = {vm: {runtime: {}}};
    editor.activeCode = () => editor.state.buffers.basic;
    editor.picoBasicHardwareText = key => key;
    editor.setState = update => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        editor.syncCodeRunRoute();
    };
    editor.syncCodeRunRoute();

    let select;
    navigator.serial.requestPort = () => new Promise(resolve => { select = resolve; });
    const late = editor.runPicoCompanion(profile);
    assert.equal(editor.state.running, true);
    editor.disposeCodeRun();
    let opened = false;
    select({open () { opened = true; }});
    await late;
    assert.equal(opened, false);

    const port = serialPort();
    navigator.serial.requestPort = async () => port;
    const run = editor.runPicoCompanion(profile);
    await until(() => port.readable);
    assert.equal(editor.state.output, 'reset');
    assert.equal(editor.state.basicDirectKeys, false);
    port.send(banner);
    await until(() => port.running);
    port.send(frame(22, 1));
    await until(() => editor.state.basicRawOutput === picoVdu(22, 1));
    assert.equal(editor.state.basicDirectKeys, true);
    editor.directBasicKey({key: 'ArrowLeft', preventDefault () {}, stopPropagation () {}});
    await until(() => port.keys.length === 3);
    assert.deepEqual(port.keys, [27, 91, 68]);
    editor.setState({buffers: {basic: program + '\n99 REM changed'}});
    await run;
    assert.equal(editor.state.basicDirectKeys, false);
    assert.equal(editor.state.running, false);
    assert.equal(port.closes, 1);
    assert.equal(editor._retroBasicRun, null);
});
