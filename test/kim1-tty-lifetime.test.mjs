// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {kim1T} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-l10n.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-machines/kim1-tty.js', import.meta.url), 'utf8');
const factory = source.replace(/^import .*;$/m, '').replace('export async function', 'async function')
    .replace(/await import\(\/\*[^]*?\*\/ 'bw-board\/kim1-machine\.js'\)/, 'engine');

async function terminalHarness (options = {}) {
    const scheduled = new Set();
    const writes = [];
    const subscriberErrors = [];
    let steps = 0;
    let frame = {};
    let rejectInput;
    const machine = {
        cpu: {cycles: 0}, running: true, ttyOutput: '', frontPanel: {incoming: []},
        corshamDisk: {exportFiles: () => []}
    };
    const engine = {
        createKim1Machine: () => machine,
        controlKim1Machine (_machine, verb, input) {
            if (verb !== 'sendTty') return true;
            writes.push(input);
            return input !== rejectInput;
        },
        stepKim1Machine () {
            steps++;
            const {text = '', incoming, error, elapsed = 100_000, advance = elapsed} = frame;
            frame = {};
            machine.ttyOutput += text;
            if (incoming !== undefined) machine.frontPanel.incoming = incoming;
            if (error) machine.error = error;
            machine.cpu.cycles += advance;
            return elapsed;
        }
    };
    const create = Function('engine', 'setTimeout', 'clearTimeout', 'kim1T', 'console',
        `${factory}\nreturn createKim1Tty;`)(
        engine,
        callback => { scheduled.add(callback); return callback; },
        callback => scheduled.delete(callback),
        kim1T,
        {error: (_message, error) => subscriberErrors.push(error)}
    );
    const terminal = await create({setup () {}, boot: '0200 G', bootPrompt: /GUEST>$/, ...options});
    let shown = '';
    terminal.subscribe(text => { shown = text; });
    const tick = (nextFrame = {}) => {
        const [callback] = scheduled;
        assert.ok(scheduled.delete(callback), 'the terminal must have a scheduled step');
        frame = nextFrame;
        callback();
        return callback;
    };
    const boot = () => {
        terminal.start();
        tick({text: 'KIM>'});
        tick({text: '\r\nGUEST>'});
    };
    return {
        terminal, scheduled, tick, boot, writes, subscriberErrors,
        get shown () { return shown; }, get steps () { return steps; },
        reject (input) { rejectInput = input; }
    };
}

function outcome (promise) {
    return Promise.race([
        promise.then(() => null, error => error),
        new Promise(resolve => setImmediate(() => resolve('still pending')))
    ]);
}

test('KIM-1 ignores KIM> embedded in startup output before the monitor prompt', async () => {
    const guest = await terminalHarness();
    guest.terminal.start();
    guest.tick({text: 'KIM> mentioned in banner\r\nProbing memory'});
    assert.deepEqual(guest.writes, []);
    guest.tick({text: '\r\nKIM>'});
    assert.deepEqual(guest.writes, ['0200 G']);
});

test('KIM-1 waits for monitor input to drain before sending the boot command', async () => {
    const guest = await terminalHarness();
    guest.terminal.start();
    guest.tick({text: 'KIM>', incoming: [1]});
    assert.deepEqual(guest.writes, []);
    guest.tick({incoming: []});
    assert.deepEqual(guest.writes, ['0200 G']);
});

test('KIM-1 waits for boot input to drain before allowing user commands', async () => {
    const guest = await terminalHarness();
    guest.terminal.start();
    guest.tick({text: 'KIM>'});
    guest.tick({text: '\r\nGUEST>', incoming: [1]});
    assert.equal(guest.terminal.send('FIRST'), false);
    guest.tick({incoming: []});
    assert.equal(guest.terminal.send('FIRST'), true);
});

test('KIM-1 cannot reuse the monitor output as the result of its boot command', async () => {
    const guest = await terminalHarness({bootPrompt: />$/});
    guest.terminal.start();
    guest.tick({text: 'KIM>'});
    guest.tick();
    assert.equal(guest.terminal.send('FIRST'), false);
    guest.tick({text: '\r\nGUEST>'});
    assert.equal(guest.terminal.send('FIRST'), true);
});

test('KIM-1 waits for input to drain when a regular-expression command prompt appears', async () => {
    const guest = await terminalHarness({commandPrompt: /REPLY>$/});
    guest.boot();
    assert.equal(guest.terminal.send('FIRST'), true);
    guest.tick({text: '\r\nREPLY>', incoming: [1]});
    assert.equal(guest.terminal.send('SECOND'), false);
    guest.tick({incoming: []});
    assert.equal(guest.terminal.send('SECOND'), true);
});

test('KIM-1 regular-expression command prompts match the current reply without old output', async () => {
    const guest = await terminalHarness({commandPrompt: /^REPLY>$/});
    guest.boot();
    assert.equal(guest.terminal.send('FIRST'), true);
    guest.tick({text: 'REPLY>'});
    assert.equal(guest.terminal.send('SECOND'), true);
});

test('KIM-1 accepts a repeated global prompt without inheriting the caller’s regex position', async () => {
    const pattern = /REPLY>/g;
    const guest = await terminalHarness({commandPrompt: pattern});
    guest.boot();
    assert.equal(guest.terminal.send('FIRST'), true);
    guest.tick({text: '\r\nREPLY>'});
    assert.equal(pattern.lastIndex, 0);
    assert.equal(guest.terminal.send('SECOND'), true);
    guest.tick({text: '\r\nREPLY>'});
    assert.equal(guest.terminal.send('THIRD'), true);
});

test('KIM-1 stops immediately when the guest step makes no progress', async () => {
    const guest = await terminalHarness();
    const ready = guest.terminal.prepare();
    guest.tick({elapsed: 0});
    assert.equal((await outcome(ready))?.message, 'The KIM-1 stopped before it could return a prompt.');
    assert.equal(guest.scheduled.size, 0);
});

test('KIM-1 catches zero cycle progress even if the engine reports a positive instruction time', async () => {
    const guest = await terminalHarness();
    guest.terminal.start();
    guest.tick({elapsed: 1, advance: 0});
    assert.equal(guest.steps, 1);
    assert.match(guest.shown, /stopped before it could return a prompt/);
    assert.equal(guest.scheduled.size, 0);
});

test('KIM-1 shows new guest output alongside a terminal failure', async () => {
    const guest = await terminalHarness();
    guest.terminal.start();
    guest.tick({text: 'Disk read error\r\n', error: 'Drive stopped'});
    assert.match(guest.shown, /Disk read error[\s\S]*Drive stopped/);
});

test('KIM-1 retains a valid boot prompt reached exactly at the execution budget', async () => {
    const guest = await terminalHarness();
    const ready = guest.terminal.prepare();
    guest.tick({text: 'KIM>'});
    guest.tick({text: '\r\nGUEST>', elapsed: 23_900_000});
    assert.equal(await outcome(ready), null);
    assert.equal(guest.terminal.send('NEXT'), true);
});

test('KIM-1 rejects manual input while scripted startup owns the guest', async () => {
    const guest = await terminalHarness({startup: [{line: 'PREPARE', check: () => null}]});
    guest.boot();
    assert.equal(guest.terminal.send('USER'), false);
});

test('KIM-1 reports a rejected startup command while keeping the guest prompt usable', async () => {
    const guest = await terminalHarness({
        startup: [{line: 'PREPARE', check: () => 'Startup refused'}, {line: 'RUN', check: assert.fail}],
        startupPrompt: /GUEST>$/
    });
    const ready = guest.terminal.prepare();
    guest.tick({text: 'KIM>'});
    guest.tick({text: '\r\nGUEST>'});
    assert.equal(guest.terminal.send('EARLY'), false);
    guest.tick({text: '\r\nStartup output\r\nGUEST>'});
    assert.equal((await outcome(ready))?.message, 'Startup refused');
    assert.match(guest.shown, /Startup output[\s\S]*Startup refused/);
    assert.equal(guest.terminal.send('USER'), true);
    assert.deepEqual(guest.writes, ['0200 G', 'PREPARE\r', 'USER\r']);
});

test('KIM-1 preserves the reason for cancelling a preparation', async () => {
    const controller = new AbortController();
    const guest = await terminalHarness();
    const ready = guest.terminal.prepare(controller.signal);
    const reason = new Error('another terminal was selected');
    controller.abort(reason);
    assert.equal(await outcome(ready), reason);
    assert.equal(guest.scheduled.size, 0);
});

test('KIM-1 refuses preparation of an already closed terminal as a cancellation', async () => {
    const guest = await terminalHarness();
    guest.terminal.dispose();
    await assert.rejects(guest.terminal.prepare(), {name: 'AbortError'});
});

test('a late KIM-1 timer callback cannot step a disposed guest', async () => {
    const guest = await terminalHarness();
    guest.terminal.start();
    const callback = guest.tick({text: 'KIM>'});
    const steps = guest.steps;
    guest.terminal.dispose();
    callback();
    assert.equal(guest.steps, steps);
});

test('KIM-1 does not hand out old display text to subscribers after disposal', async () => {
    const guest = await terminalHarness();
    guest.boot();
    guest.terminal.dispose();
    let called = false;
    guest.terminal.subscribe(() => { called = true; });
    assert.equal(called, false);
});

test('KIM-1 removes a listener whose initial callback throws', async () => {
    const guest = await terminalHarness();
    let calls = 0;
    const failure = new Error('view was removed');
    assert.throws(() => guest.terminal.subscribe(() => { calls++; throw failure; }), failure);
    guest.boot();
    assert.equal(calls, 1);
});

test('one broken KIM-1 listener cannot stop the guest or block another listener', async () => {
    const guest = await terminalHarness();
    const failure = new Error('view was removed');
    guest.terminal.subscribe(text => { if (text === 'KIM>') throw failure; });
    guest.boot();
    assert.deepEqual(guest.subscriberErrors, [failure]);
    assert.match(guest.shown, /GUEST>$/);
    assert.equal(guest.terminal.send('NEXT'), true);
});

test('a subscriber added during KIM-1 output receives just one copy of the current text', async () => {
    const guest = await terminalHarness();
    const received = [];
    guest.terminal.subscribe(text => {
        if (text === 'KIM>') guest.terminal.subscribe(value => received.push(value));
    });
    guest.terminal.start();
    guest.tick({text: 'KIM>'});
    assert.deepEqual(received, ['KIM>']);
});

test('KIM-1 reports a rejected input command without throwing out of the Controller handler', async () => {
    const guest = await terminalHarness();
    guest.boot();
    guest.reject('BAD\r');
    assert.equal(guest.terminal.send('BAD'), false);
    assert.match(guest.shown, /KIM-1 rejected sendTty/);
    assert.equal(guest.terminal.send('GOOD'), true);
});

test('KIM-1 can recover from a rejected command that was waiting in its input queue', async () => {
    const guest = await terminalHarness();
    guest.boot();
    guest.terminal.send('FIRST');
    guest.reject('BAD\r');
    assert.equal(guest.terminal.send('BAD'), true);
    for (let frame = 0; frame < 8; frame++) guest.tick();
    assert.match(guest.shown, /KIM-1 rejected sendTty/);
    assert.equal(guest.terminal.send('GOOD'), true);
});

test('KIM-1 allows only one file or disk export at a time', async () => {
    const archive = Promise.withResolvers();
    const guest = await terminalHarness({exportFiles: () => archive.promise,
        exportImage: () => 'disk', captureImage: () => new Uint8Array(512)});
    const pending = guest.terminal.exportFiles();
    await assert.rejects(guest.terminal.exportImage(), /current export/);
    archive.resolve('files');
    assert.equal(await pending, 'files');
    assert.equal(await guest.terminal.exportImage(), 'disk');
});
