// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {GPASCAL} from 'bw-board/m6502-machine.js';
import {GPASCAL_ACTION, GPASCAL_ROM_SHA256, createGPascalSerial, gPascalSource, gPascalWaitingForAcknowledgement} from
    '../overlay/scratch-gui/src/lib/bw-machines/gpascal.js';
import {examplesForCode, groupCodeExamples, matchesCodeExampleScope} from
    '../overlay/scratch-gui/src/lib/code-example-library.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createCodeDocument, selectPascalEngine, editCodeDocument, readCodeDocument, serializeCodeDocument,
    pascalRouteRefusal, adoptLegacyPascalProfile} from '../overlay/scratch-gui/src/lib/code-source-document.js';

const rom = await readFile(new URL('../vendor/gpascal/gpascal.bin', import.meta.resolve('bw-board/m6502-machine.js')));
const config = {machine: 'gpascal', executionMode: 'functional', slots: {rom: {url: 'local-media:gpascal-v407'}}};

function board () {
    const adapter = createM6502Adapter({config: GPASCAL, rom});
    const machine = adapter.machine;
    let output = '';
    let sent = '';
    let afterStep = () => {};
    const next = () => {
        machine.advanceToMs(machine.tMs + 8);
        serial.tick();
        afterStep();
    };
    const serial = createGPascalSerial({timeMs: () => machine.tMs, sendByte: byte => {
        sent += String.fromCharCode(byte);
        return adapter.sendSerial(byte);
    }, atFinish: () => gPascalWaitingForAcknowledgement(machine), wait: next});
    adapter.onSerial(byte => { output += String.fromCharCode(byte); serial.receive(byte); });
    machine.reset();
    return {serial, machine, next, after: fn => { afterStep = fn; }, output: () => output, sent: () => sent};
}

test('the 6502 Breadboard G-Pascal gallery has twelve distinct, executable lessons', async t => {
    const expected = {
        greeting: 'Hello, Brickwright!',
        'rectangle-area': '42',
        'count-up': '1\n2\n3\n4\n5',
        'count-down': '5\n4\n3\n2\n1\nGo!',
        'choose-message': 'below limit',
        sum: '15',
        squares: '1\n4\n9\n16\n25',
        coordinates: '11\n12\n13\n21\n22\n23',
        'powers-of-two': '1\n2\n4\n8\n16\n32',
        swap: '25\n14',
        'minutes-and-seconds': '12\n34',
        while: '3\n6\n9\n12'
    };
    const catalog = examplesForCode.filter(example => matchesCodeExampleScope(example, {
        machine: 'eater6502', language: 'pascal', runProfile: GPASCAL_ACTION
    }) && example.routes?.includes('gpascal'));
    assert.equal(groupCodeExamples(catalog, example => example.title.en).length, Object.keys(expected).length);
    assert.deepEqual(catalog.map(example => example.id.replace('pascal-gpascal-', '')).sort(), Object.keys(expected).sort());
    for (const example of catalog) {
        await t.test(example.title.en, async () => {
            assert.equal(example.pascalEngine, 'gpascal');
            const guest = board();
            await guest.serial.run(example.source);
            const match = /Running\n([\s\S]*?)\n\nRun finished/.exec(guest.output());
            assert.ok(match, guest.output());
            assert.equal(match[1], expected[example.id.replace('pascal-gpascal-', '')]);
        });
    }
});

test('G-Pascal uploads the current source, refuses a failed compile and returns an interactive monitor', async () => {
    const guest = board();
    await guest.serial.run('begin\r\n writeln(6 * 7)\r\nend.');
    assert.match(guest.output(), /Running\n42\n\nRun finished/);
    await guest.serial.run('begin writeln(6 * 9) end.');
    assert.match(guest.output(), /Running\n54\n\nRun finished/);
    const from = guest.sent().length;
    await assert.rejects(guest.serial.run('begin writeln(6 * ) end.'), /1 begin writeln\(6 \* \) end\.[\s\S]*Illegal factor/);
    assert.doesNotMatch(guest.sent().slice(from), /RU\n/);
    await guest.serial.run('begin writeln(6 * 8) end.');
    assert.match(guest.output(), /Running\n48\n\nRun finished/);
    assert.ok(guest.serial.line('LIST ALL'));
    for (let i = 0; i < 100; i++) guest.next();
    assert.match(guest.output(), /1 begin writeln\(6 \* 8\) end\.\n\n: $/);
});

test('Stop during execution and reset during upload cancel the owner; the next run resends the source', async () => {
    const guest = board();
    const stop = new AbortController();
    guest.after(() => {
        if (guest.output().endsWith('Running\n')) stop.abort();
    });
    await assert.rejects(guest.serial.run('begin while 1 = 1 do begin end end.', {signal: stop.signal}), {name: 'AbortError'});
    guest.serial.reset();
    guest.machine.reset();
    let reset = false;
    guest.after(() => {
        if (!reset && guest.sent().endsWith('LOAD\nbeg')) {
            reset = true;
            guest.serial.reset();
            guest.machine.reset();
        }
    });
    await assert.rejects(guest.serial.run('begin writeln(99) end.'), {name: 'AbortError'});
    await guest.serial.run('begin writeln(48) end.');
    assert.match(guest.output(), /Running\n48\n/);
    assert.doesNotMatch(guest.output(), /Running\n99\n/);
});

test('the saved source, explicit target and dialect restore independently of the original ACK draft', async () => {
    const ack = adoptLegacyPascalProfile(createCodeDocument({lang: 'pascal', target: 'eater6502',
        code: 'program original(output); begin writeln(1) end.'}));
    const selected = selectPascalEngine(ack, 'gpascal');
    const edited = editCodeDocument(selected, {lang: 'pascal', code: 'begin\r\n writeln(54)\r\nend.'});
    const reopened = readCodeDocument(JSON.parse(serializeCodeDocument(edited)));
    assert.equal(reopened.code, edited.code);
    assert.equal(reopened.pascal.profiles.eater6502, GPASCAL_ACTION);
    assert.equal(pascalRouteRefusal(reopened, 'eater6502'), null);
    assert.match(pascalRouteRefusal(reopened, null), /6502 Breadboard/);
    assert.match(pascalRouteRefusal({...reopened, pascal: {...reopened.pascal, provider: 'standalone-pascal'}}, 'eater6502'), /provider/);
    assert.equal(selectPascalEngine(reopened, 'ack').code, ack.code);
    const guest = board();
    await guest.serial.run(reopened.code);
    assert.match(guest.output(), /Running\n54\n/);
});

test('only the pinned ROM can start the scripted lesson; a custom interactive import still boots', async () => {
    const custom = Uint8Array.from(rom);
    custom[0] ^= 1;
    let launches = 0;
    const opts = {onGPascalReady: () => {}, fetcher: () => ({bytes: custom, sha256: GPASCAL_ROM_SHA256}),
        dispatch: () => { launches++; }};
    await assert.rejects(runMachineConfig(config, opts), /original 32 KiB v4.07 ROM/);
    assert.equal(launches, 0);
    const accepted = await runMachineConfig(config, {...opts, fetcher: () => ({bytes: rom})});
    assert.equal(accepted.detail.profile, 'gpascal');
    assert.equal(accepted.detail.onGPascalReady, opts.onGPascalReady);
    const interactive = await runMachineConfig(config, {...opts, onGPascalReady: undefined});
    assert.equal(interactive.detail.bytes, custom);
    assert.equal(launches, 2);
    assert.throws(() => gPascalSource('begin(*\x1b*)end.'), /ASCII/);
    assert.throws(() => gPascalSource('begin(*λ*)end.'), /ASCII/);
});

test('program text resembling the resident completion prompt cannot acknowledge a running guest', async () => {
    const guest = board();
    const stop = new AbortController();
    let appeared;
    guest.after(() => {
        if (!appeared && guest.output().endsWith('Run finished - press a key ...')) appeared = guest.machine.tMs;
        if (appeared && guest.machine.tMs - appeared > 200) stop.abort();
    });
    const source = 'begin writeln; write("Run finished - press a key ..."); while 1=1 do begin end end.';
    await assert.rejects(guest.serial.run(source, {signal: stop.signal}), {name: 'AbortError'});
    assert.ok(appeared);
    assert.ok(guest.sent().endsWith('RU\n'));
});

test('LOAD retains the executable suffix beyond column 512 on one physical source line', async () => {
    const guest = board();
    const long = 'begin' + ' '.repeat(510) + 'writeln(6 * 9) end.';
    await guest.serial.run(long);
    assert.match(guest.output(), /Running\n54\n/);
    await guest.serial.run(long.replace('6 * 9', '6 * 8'));
    assert.match(guest.output(), /Running\n48\n/);
});

test('a debugger pause with no guest time advancing still allows a transfer to be cancelled', async () => {
    const controller = new AbortController();
    let now = 0;
    let count = 0;
    const output = [];
    const serial = createGPascalSerial({sendByte(byte) { output.push(byte); }, timeMs: () => now,
        atFinish: () => false, wait: () => {
            if (++count === 4) controller.abort();
        }});
    for (const ch of 'Type H for help.\n: ') serial.receive(ch.charCodeAt(0));
    await assert.rejects(serial.run('begin end.', {signal: controller.signal}), {name: 'AbortError'});
    assert.deepEqual(output, [68]); // first D of DEL ALL was sent before the pause
});

test('the real G-Pascal monitor completes a partially transferred LIST before the next Code run', async () => {
    const guest = board();
    await guest.serial.run('begin writeln(41) end.');
    const before = guest.output().length;
    const sent = guest.sent().length;
    assert.ok(guest.serial.line('LIST ALL'));
    guest.next();
    assert.equal(guest.sent().slice(sent), 'L');
    await guest.serial.run('begin writeln(42) end.');
    assert.match(guest.sent().slice(sent), /^LIST ALL\nDEL ALL\n/);
    assert.match(guest.output().slice(before), /1 begin writeln\(41\) end\.[\s\S]*Running\n42\n/);
});
