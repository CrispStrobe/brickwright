import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate as tick} from 'node:timers/promises';
import {createRequire} from 'node:module';
import {createPicoBasicConsole} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-console.js';
import {picoBasicCommands, picoBasicConsoleSpec} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-source.js';
import {basicProfilesFor} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {loadPicoBasicFirmware} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {capturePicoFlashProject, decodePicoFlashProject, mountPicoFlashStorage, PICOBB_FLASH, restorePicoFlashProject}
    from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-flash.js';

const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const {Terminal} = requireGui('@xterm/xterm');
const cursor = () => new Terminal({cols: 80, rows: 24, scrollback: 0, allowProposedApi: true});

// Compiled BASIC builds its own firmware through the C toolchain. Only the
// interpreter profiles have reviewed downloadable UART firmware to qualify.
const selectFirmwareProfiles = profiles => profiles.filter(profile => profile.media && !profile.compiled);
const hardwareProfiles = selectFirmwareProfiles(basicProfilesFor('pico'));
// PicoBB also runs the CrispBASIC library. Qualify its firmware once.
const firmwareProfiles = hardwareProfiles.filter((profile, index) =>
    hardwareProfiles.findIndex(other => other.media === profile.media) === index);

test('Pico firmware qualification covers four profiles on three interpreter images', () => {
    assert.deepEqual(hardwareProfiles.map(({id, dialect, media, library}) => ({id, dialect, media, library})), [
        {id: 'pico-bbcbasic', dialect: 'bbc', media: 'picobb-rp2040', library: undefined},
        {id: 'pico-piccolo', dialect: 'piccolo', media: 'piccolobasic-rp2040', library: undefined},
        {id: 'pico-stefan', dialect: 'stefan', media: 'stefan-basic-rp2040', library: undefined},
        {id: 'pico-crispbasic', dialect: 'bbc', media: 'picobb-rp2040', library: 'crispbasic'}
    ]);
    assert.equal(firmwareProfiles.length, 3);
    const compiled = {id: 'bbc-c99', device: 'pico', dialect: 'bbc', compiled: true};
    assert.deepEqual(selectFirmwareProfiles([...hardwareProfiles, compiled]), hardwareProfiles,
        'compiled profiles must not enter either firmware downloads or UART boots');
});


/** Observe actual delivered serial chunks. Timers bound failures; they never
 * stand in for a parser callback or assume a number of event-loop turns. */
function observeTerminal (terminal) {
    let text = '';
    let disposed = false;
    const waiters = new Set();
    const unsubscribe = terminal.subscribe(bytes => {
        text += Buffer.from(bytes).toString();
        for (const waiter of [...waiters]) waiter.check();
    });
    return {
        get text () { return text; },
        until (predicate, timeoutMs = 1000) {
            if (disposed) return Promise.reject(new Error('Terminal observer disposed'));
            if (predicate(text)) return Promise.resolve(text);
            return new Promise((resolve, reject) => {
                let timeout;
                const waiter = {
                    finish (error) {
                        clearTimeout(timeout);
                        waiters.delete(waiter);
                        if (error) reject(error);
                        else resolve(text);
                    },
                    check () { if (predicate(text)) waiter.finish(); }
                };
                waiters.add(waiter);
                timeout = setTimeout(() => waiter.finish(
                    new Error('Expected serial output was not delivered; received ' + JSON.stringify(text))), timeoutMs);
                waiter.check();
            });
        },
        dispose () {
            disposed = true;
            unsubscribe();
            for (const waiter of [...waiters]) waiter.finish(new Error('Terminal observer disposed'));
        }
    };
}

function serialFixture (dialect) {
    const spec = picoBasicConsoleSpec(dialect);
    const prompt = '> '.slice(0, spec.promptWidth);
    const writes = [];
    let received = '';
    let closed = false;
    const readable = [];
    let release;
    const receive = text => {
        if (release) {
            const resolve = release;
            release = null;
            resolve(text);
        } else readable.push(text);
    };
    return {writes, receive, transport: {
        async read () {
            if (readable.length) return readable.shift();
            if (closed) return '';
            return new Promise(resolve => { release = resolve; });
        },
        async write (text) {
            received += text;
            if (!received.endsWith('\r')) return;
            const command = received.slice(0, -1);
            received = '';
            writes.push(command);
            if (command === 'RUN') receive('RUN\r\n? ');
            else if (command === '21') receive('21\r\n42\r\n' + prompt);
            else if (command === '' && spec.wake) receive(spec.banner + '\r\n' + prompt);
            else {
                receive(command + '\r\n');
                queueMicrotask(() => receive(prompt));
            }
        },
        async close () {
            closed = true;
            receive('');
        }
    }, get closed () { return closed; }};
}

for (const dialect of ['bbc', 'piccolo', 'stefan']) {
    test(`${dialect} confirms the runtime, paces listing lines and keeps input interactive`, async () => {
        const fake = serialFixture(dialect);
        const session = createPicoBasicConsole({transport: fake.transport, cursor: cursor(), dialect, bootTimeout: 1000});
        const commands = picoBasicCommands(dialect === 'piccolo' ? 'print "wait"' : '10 INPUT A\n20 PRINT A*2', dialect);
        const output = observeTerminal(session.terminal);
        try {
            const run = session.run(commands);
            const spec = picoBasicConsoleSpec(dialect);
            const partialBanner = spec.wake ? 'Waiting for connec' : spec.banner.slice(0, 5);
            fake.receive(partialBanner);
            await output.until(text => text.includes(partialBanner));
            assert.deepEqual(fake.writes, [], 'consuming an incomplete banner must not start an upload');
            if (spec.wake) fake.receive('tion\r\n');
            else fake.receive(spec.banner.slice(5) + '\r\n' + '> '.slice(0, spec.promptWidth));
            await run;
            assert.deepEqual(fake.writes, [...(spec.wake ? [''] : []), 'NEW', ...commands]);
            assert.equal(session.terminal.send(Buffer.from('21\r')), true);
            await output.until(text => /\r\n42\r\n/.test(text));
            assert.match(output.text, /\r\n42\r\n/);
        } finally {
            output.dispose();
            await session.close();
        }
        assert.equal(fake.closed, true);
    });
}

test('an unexpected firmware prompt does not erase its listing', async () => {
    const fake = serialFixture('stefan');
    const session = createPicoBasicConsole({transport: fake.transport, cursor: cursor(), dialect: 'stefan', bootTimeout: 30});
    try {
        fake.receive('PiccoloBASIC UART\r\n> ');
        await assert.rejects(session.run(['10 PRINT 42', 'RUN']), /No matching Pico BASIC prompt/);
        assert.deepEqual(fake.writes, []);
    } finally {
        await session.close();
    }
});

test('disconnect releases a pending startup and its transport', async () => {
    const fake = serialFixture('piccolo');
    const session = createPicoBasicConsole({transport: fake.transport, cursor: cursor(), dialect: 'piccolo'});
    const run = assert.rejects(session.run(['print 42', 'RUN']), /Pico serial connection closed/);
    await session.close();
    await run;
    assert.equal(fake.closed, true);
    assert.equal(session.terminal.send(Buffer.from([3])), false);
});

// CI requires the actual three reviewed UF2s through the production media loader.
// Local runs may opt in with an offline fixture directory keyed by profile ID.
const localMedia = process.env.PICO_BASIC_MEDIA_DIR;
const firmwareSkip = !(process.env.CI || localMedia) &&
    'set PICO_BASIC_MEDIA_DIR for a local firmware run; CI acquires the reviewed Pico BASIC media';
const firmwareFor = profile => localMedia ? readFileSync(`${localMedia}/${profile.id}.uf2`) :
    loadPicoBasicFirmware(profile);

async function bootFirmware (media, dialect, project) {
    const [{createRp2040jsAdapter}, {parseUF2}] = await Promise.all([
        import('bw-board/rp2040js-adapter.js'), import('bw-board/uf2.js')
    ]);
    const {image} = parseUF2(media);
    const adapter = createRp2040jsAdapter();
    adapter.bootFromFlash(image);
    const mounted = project && mountPicoFlashStorage(project, adapter.rp2040.flash, image.length, PICOBB_FLASH);
    const uart = adapter.rp2040.uart[0];
    let pending = '';
    let output = '';
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    const transport = {
        async write (text) { pending += text; },
        async read () {
            await tick();
            if (uart.rxFIFO.empty) {
                for (const ch of pending.slice(0, 16)) uart.feedByte(ch.charCodeAt(0));
                pending = pending.slice(16);
            }
            adapter.advanceNs(4e6);
            const chunk = output;
            output = '';
            return chunk;
        },
        async close () { mounted?.dispose(); }
    };
    // Emulated boot can take longer than a physical Pico under CI load.
    return createPicoBasicConsole({transport, cursor: cursor(), dialect, bootTimeout: 120_000});
}

for (const profile of firmwareProfiles) {
    test(`real ${profile.id} UART firmware accepts the host hardware protocol`,
        {skip: firmwareSkip, timeout: 150_000}, async () => {
            const session = await bootFirmware(await firmwareFor(profile), profile.dialect);
            const transcript = observeTerminal(session.terminal);
            const source = profile.dialect === 'piccolo' ? 'print "HW-PROOF ";6*7' : '10 PRINT "HW-PROOF ";6*7';
            try {
                await session.run(picoBasicCommands(source, profile.dialect));
                const visible = text => text.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
                await transcript.until(text => /\nHW-PROOF\s+42/.test(visible(text)), 5000);
                assert.match(visible(transcript.text), /\nHW-PROOF\s+42/);
            } finally {
                transcript.dispose();
                await session.close();
            }
        });
}

test('each hardware firmware download resolves its reviewed hash and dialect',
    {skip: !(process.env.CI || process.env.BW_TEST_LIVE_PICO_DOWNLOAD) &&
        'set BW_TEST_LIVE_PICO_DOWNLOAD for local acquisition proof; CI verifies the reviewed Pico BASIC downloads'}, async () => {
        for (const profile of firmwareProfiles) assert.ok((await loadPicoBasicFirmware(profile)).length > 0);
    });


test('real PicoBB saves a program to LittleFS and reopens it in a fresh project and emulator',
    {skip: firmwareSkip, timeout: 150_000}, async () => {
        const profile = firmwareProfiles.find(entry => entry.id === 'pico-bbcbasic');
        const media = await firmwareFor(profile);
        const stage = {};
        const visible = text => text.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
        const atPrompt = text => /(?:^|\n)>$/.test(visible(text));
        const command = async (session, transcript, text) => {
            const mark = transcript.text.length;
            assert.equal(session.terminal.send(Buffer.from(text + '\r')), true);
            return transcript.until(all => atPrompt(all.slice(mark)), 10_000);
        };
        const first = await bootFirmware(media, profile.dialect, stage);
        const firstOutput = observeTerminal(first.terminal);
        let saved;
        try {
            await first.run(picoBasicCommands('PRINT "RESTORED PICO ";6*7'));
            await firstOutput.until(text => /\nRESTORED PICO\s+42/.test(visible(text)) && atPrompt(text), 10_000);
            await command(first, firstOutput, 'SAVE "FLASH"');
            assert.match(firstOutput.text, /LittleFS image v2\.1/);
            assert.doesNotMatch(firstOutput.text, /Corrupted dir pair|Unable to locate LittleFS/);
            saved = capturePicoFlashProject(stage);
            assert.equal(saved?.partitions.length, 1);
        } finally {
            firstOutput.dispose();
            await first.close();
        }
        const reopened = {};
        restorePicoFlashProject(reopened, decodePicoFlashProject(saved));
        const second = await bootFirmware(media, profile.dialect, reopened);
        const secondOutput = observeTerminal(second.terminal);
        try {
            await secondOutput.until(atPrompt, 40_000);
            await command(second, secondOutput, 'LOAD "FLASH"');
            const result = await command(second, secondOutput, 'RUN');
            assert.match(visible(result), /\nRESTORED PICO\s+42/);
        } finally {
            secondOutput.dispose();
            await second.close();
        }
    });

function pendingValue () {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return {promise, resolve};
}

function interactiveConsole (write, options = {}) {
    const input = pendingValue();
    return createPicoBasicConsole({dialect: 'bbc', cursor: cursor(), transport: {
        read: () => input.promise,
        write,
        async close () { input.resolve(''); }
    }, ...options});
}

test('a malformed program handoff cannot send NEW or run an incomplete Pico listing', async () => {
    const fake = serialFixture('bbc');
    const session = createPicoBasicConsole({dialect: 'bbc', cursor: cursor(), transport: fake.transport, bootTimeout: 50});
    try {
        fake.receive('BBC BASIC for Pico Console\r\n>');
        for (const commands of [null, [], ['RUN'], ['10 PRINT 42', 'LIST'], ['10 PRINT 42\rNEW', 'RUN'],
            ['NEW', 'RUN'], [, 'RUN']]) {
            await assert.rejects(session.run(commands), /prepared Pico BASIC listing/);
        }
        assert.deepEqual(fake.writes, []);
    } finally { await session.close(); }
});

test('Pico upload owns the prepared listing while waiting for the boot prompt', async () => {
    const fake = serialFixture('bbc');
    const session = createPicoBasicConsole({dialect: 'bbc', cursor: cursor(), transport: fake.transport});
    const commands = ['10 PRINT 42', 'RUN'];
    try {
        const run = session.run(commands);
        commands[0] = '10 PRINT 93';
        commands[1] = 'LIST';
        fake.receive('BBC BASIC for Pico Console\r\n>');
        await run;
        assert.deepEqual(fake.writes, ['NEW', '10 PRINT 42', 'RUN']);
    } finally { await session.close(); }
});

test('Pico serial transport writes complete in order even when the next key arrives immediately', async () => {
    const first = pendingValue();
    const entered = pendingValue();
    const writes = [];
    const session = interactiveConsole(async text => {
        writes.push(text);
        if (text === 'A') { entered.resolve(); await first.promise; }
    });
    try {
        assert.equal(session.terminal.send([65]), true);
        await entered.promise;
        assert.equal(session.terminal.send([66]), true);
        await tick();
        assert.deepEqual(writes, ['A']);
        first.resolve();
        await tick();
        assert.deepEqual(writes, ['A', 'B']);
    } finally { first.resolve(); await session.close(); }
});

test('a queued Pico key cannot start a second native write after the session closes', async () => {
    const first = pendingValue();
    const entered = pendingValue();
    const writes = [];
    const session = interactiveConsole(async text => {
        writes.push(text);
        if (text === 'A') { entered.resolve(); await first.promise; }
    });
    try {
        session.terminal.send([65]);
        await entered.promise;
        session.terminal.send([66]);
        await session.close();
        first.resolve();
        await tick();
        assert.deepEqual(writes, ['A']);
    } finally { first.resolve(); await session.close(); }
});

test('Pico terminal pastes are paced within the UART chunk size without splitting Unicode', async () => {
    const finished = pendingValue();
    const writes = [];
    const text = 'X'.repeat(15) + '🌱é' + 'Y'.repeat(25) + '\r';
    const session = interactiveConsole(async chunk => {
        writes.push(chunk);
        if (chunk.endsWith('\r')) finished.resolve();
    });
    try {
        assert.equal(session.terminal.send(Buffer.from(text)), true);
        await finished.promise;
        assert.equal(writes.join(''), text);
        assert.ok(writes.every(chunk => Buffer.byteLength(chunk) <= 16));
    } finally { await session.close(); }
});

test('split UTF-8 input arrives once as a complete character and preserves an authored BOM byte sequence', async () => {
    const writes = [];
    const session = interactiveConsole(async text => { writes.push(text); });
    try {
        session.terminal.send([0xc3]);
        await tick();
        assert.deepEqual(writes, []);
        session.terminal.send([0xa9]);
        session.terminal.send(Buffer.from('\uFEFF!'));
        await tick();
        assert.deepEqual(writes, ['é', '\uFEFF!']);
    } finally { await session.close(); }
});

test('invalid terminal payloads do not get silently converted into Pico keystrokes', async () => {
    const writes = [];
    const session = interactiveConsole(async text => { writes.push(text); });
    try {
        for (const bytes of [[0x41, '42'], [256], [0xff], [, 65], {}]) {
            assert.equal(session.terminal.send(bytes), false);
        }
        assert.equal(session.terminal.send([65]), true);
        await tick();
        assert.deepEqual(writes, ['A']);
    } finally { await session.close(); }
});

test('a blocked transport cannot accept an unlimited Pico paste backlog', async () => {
    const gate = pendingValue();
    const session = interactiveConsole(() => gate.promise);
    try {
        assert.equal(session.terminal.send(new Uint8Array(64 * 1024).fill(65)), true);
        assert.equal(session.terminal.send([66]), false);
    } finally { await session.close(); gate.resolve(); }
});

test('a disconnected Pico transport settles the pending startup on its first EOF', async () => {
    let reads = 0;
    const errors = [];
    const fake = serialFixture('bbc');
    fake.transport.read = async () => {
        if (++reads === 1) return null;
        throw new Error('read after EOF');
    };
    const session = createPicoBasicConsole({dialect: 'bbc', cursor: cursor(), transport: fake.transport,
        onError: error => errors.push(error.message)});
    try {
        await assert.rejects(session.run(['10 PRINT 42', 'RUN']), /adapter disconnected/);
        assert.deepEqual(errors, ['The Pico serial adapter disconnected.']);
        assert.equal(reads, 1);
    } finally { await session.close(); }
});

test('an immediate empty Pico read yields to input and close timers', async () => {
    const input = pendingValue();
    const entered = pendingValue();
    let reads = 0;
    let timerFired = false;
    const timer = setTimeout(() => { timerFired = true; }, 0);
    const session = createPicoBasicConsole({dialect: 'bbc', cursor: cursor(), transport: {
        async read () {
            if (++reads <= 128) return '';
            entered.resolve(timerFired);
            return input.promise;
        },
        async close () { input.resolve(''); }
    }});
    try {
        assert.equal(await entered.promise, true);
    } finally { clearTimeout(timer); await session.close(); }
});

test('closing from an output subscriber prevents writes into a retired Pico prompt parser', async () => {
    const fake = serialFixture('bbc');
    const terminalCursor = cursor();
    const realWrite = terminalCursor.write.bind(terminalCursor);
    let cursorWrites = 0;
    terminalCursor.write = (...args) => { cursorWrites++; realWrite(...args); };
    const session = createPicoBasicConsole({dialect: 'bbc', cursor: terminalCursor, transport: fake.transport});
    const observed = pendingValue();
    session.terminal.subscribe(() => { observed.resolve(session.close()); });
    try {
        fake.receive('output\r\n');
        await observed.promise;
        assert.equal(cursorWrites, 0);
    } finally { await session.close(); }
});

test('disconnect cancels an upload waiting on its final serial write', async () => {
    const fake = serialFixture('bbc');
    const oldWrite = fake.transport.write;
    const writing = pendingValue();
    const blocked = pendingValue();
    fake.transport.write = text => {
        if (text === 'RUN\r') { writing.resolve(); return blocked.promise; }
        return oldWrite(text);
    };
    const session = createPicoBasicConsole({dialect: 'bbc', cursor: cursor(), transport: fake.transport});
    let result;
    try {
        fake.receive('BBC BASIC for Pico Console\r\n>');
        result = session.run(['10 PRINT 42', 'RUN']).then(() => null, error => error.message);
        await writing.promise;
        await session.close();
        assert.match(await Promise.race([result, tick('still blocked')]), /serial connection closed/);
    } finally {
        blocked.resolve();
        await result;
        await session.close();
    }
});
