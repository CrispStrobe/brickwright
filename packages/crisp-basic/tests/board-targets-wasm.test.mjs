// Execute the committed examples on the real BBCSDL WASM interpreter.
// These are logical GPIO/clock checks, not CPU firmware or circuit physics.
import assert from 'node:assert/strict';
import {access, readFile} from 'node:fs/promises';
import test from 'node:test';
import {createWasmSession, createTargetSimulationHost, listBoardTargets} from '../browser.mjs';

import {BOARD_PROFILE_CASES, BOARD_PROFILE_ALIAS_CASES, BOARD_PROFILE_EXPECTED_TEXT as expectedText,
    boardProfileExample, boardProfileExpectedTrace as expectedTrace} from './fixtures/board-profile-cases.mjs';

const moduleURL = new URL('../.build/wasm/crispbasic.mjs', import.meta.url);
const wasmURL = new URL('../.build/wasm/crispbasic.wasm', import.meta.url);
const exampleURL = new URL('../examples/board-targets/', import.meta.url);
const targets = [...BOARD_PROFILE_CASES, ...BOARD_PROFILE_ALIAS_CASES];

function sessionFor(t, simulation) {
    const session = createWasmSession({moduleURL, simulation});
    t.after(() => session.dispose());
    return session;
}

async function example(file) {
    const [source, json] = await Promise.all([
        readFile(new URL(file + '.bas', exampleURL), 'utf8'),
        readFile(new URL(file + '.json', exampleURL), 'utf8')
    ]);
    return {source, fixture: JSON.parse(json)};
}

async function targetExample(target) {
    return target.file ? example(target.file) : boardProfileExample(target);
}

test('named board execution requires the actual built WASM engine', async () => {
    await access(moduleURL);
    assert.equal(WebAssembly.validate(await readFile(wasmURL)), true);
});

test('real-WASM execution anchors cover every admitted logical profile', () => {
    assert.deepEqual([...new Set(targets.map(target => target.id))].sort(),
        listBoardTargets().map(target => target.id).sort());
    assert.equal(new Set(targets.map(target => target.id)).size, 18);
});

for (const target of targets) {
    const filename = (target.file || target.id) + '.bas';
    test(target.name + ': BASIC and named-pad fixture produce fixed output and trace', async t => {
        const {source, fixture} = await targetExample(target);
        let host;
        const session = sessionFor(t, {maxRequests: fixture.maxRequests, createHost() {
            host = createTargetSimulationHost(target.name, fixture);
            return host;
        }});
        const result = await session.run(source, {filename});
        assert.equal(result.status, 'completed', JSON.stringify(result.error));
        assert.equal(result.exitCode, 0);
        assert.equal(result.text, expectedText);
        assert.deepEqual([...result.output], [...Buffer.from(expectedText, 'latin1')]);
        assert.equal(host.capabilities.target.id, target.id);
        assert.deepEqual([...host.capabilities.pins].sort((a, b) => a - b),
            [target.out, target.input].sort((a, b) => a - b));
        assert.deepEqual(host.trace, expectedTrace(target.out, target.input));
        assert.equal(host.state, 'disposed', 'host ownership ends before run resolves');
        assert.equal(host.pendingInputs, 0);
        assert.equal(session.state, 'idle');
        assert.equal(host.capabilities.hardware, false);
        assert.equal(host.capabilities.circuitPhysics, false);
        assert.equal(host.capabilities.target.nativeInterpreter, false);
    });

    test(target.name + ': excluded package pin raises authored BASIC ERR201 without a drive', async t => {
        let host;
        const session = sessionFor(t, {createHost() {
            host = createTargetSimulationHost(target.name);
            return host;
        }});
        const result = await session.run(
            '100 REM excluded package pin\n450 PROCpinMode(' + target.excluded + ',"output")\n500 PRINT "unreachable"\n',
            {filename: 'excluded-' + filename});
        assert.equal(result.status, 'error', JSON.stringify(result.error));
        assert.equal(result.error.kind, 'basic');
        assert.equal(result.error.code, 201);
        assert.equal(result.error.simulationCode, 'invalid-pin');
        assert.equal(result.error.filename, 'excluded-' + filename);
        assert.equal(result.error.line, 2);
        assert.equal(result.error.basicLine, 450);
        assert.equal(result.output.length, 0);
        assert.deepEqual(host.trace, []);
        assert.equal(host.state, 'disposed');
    });
}

test('unknown named target refuses before any BASIC output', async t => {
    assert.throws(() => createTargetSimulationHost('not-a-board'), TypeError);
    const session = sessionFor(t, {createHost() {
        return createTargetSimulationHost('not-a-board');
    }});
    const result = await session.run('PRINT "unreachable"\nEND\n');
    assert.equal(result.status, 'host-error', JSON.stringify(result));
    assert.equal(result.output.length, 0);
    assert.equal(session.state, 'idle');
});

test('target fixtures cannot expand a board profile or turn Nano A6 into digital GPIO', () => {
    for (const [name, pin] of [['pico', 'GP23'], ['nano', 'A6'], ['stm32', 'PA8'],
        ['8266', 'GPIO6'], ['microbit', 'P8'], ['microbit-breakout', 'P3'], ['stc15', 'P4.0']]) {
        assert.throws(() => createTargetSimulationHost(name, {pins: [pin]}),
            error => error.code === 'invalid-pin', name + ' ' + pin);
    }
});

test('a second run receives a fresh target host and repeats the fixture from zero', async t => {
    const {source, fixture} = await example('pico');
    const hosts = [];
    const session = sessionFor(t, {maxRequests: fixture.maxRequests, createHost() {
        const host = createTargetSimulationHost('rp2040', fixture);
        hosts.push(host);
        return host;
    }});
    for (let run = 0; run < 2; run++) {
        const result = await session.run(source, {filename: 'pico.bas'});
        assert.equal(result.status, 'completed', JSON.stringify(result.error));
        assert.equal(result.text, expectedText);
        assert.deepEqual(hosts[run].trace, expectedTrace(25, 2));
        assert.equal(hosts[run].state, 'disposed');
    }
    assert.notEqual(hosts[0], hosts[1]);
});

test('a named target preserves parent-owned time limits across interpreter suspension', async t => {
    let host;
    const session = sessionFor(t, {createHost() {
        host = createTargetSimulationHost('nano', {maxTimeMs: 29});
        return host;
    }});
    const result = await session.run(
        'ON ERROR PRINT "caught":END\nPROCpinMode(13,"output")\nPROCdigitalWrite(13,1)\nPROCdelay(25)\nPROCdelay(5)\n');
    assert.equal(result.status, 'simulation-limit', JSON.stringify(result.error));
    assert.equal(result.error.code, 'time-limit');
    assert.equal(result.output.length, 0, 'BASIC cannot catch and clear a host budget');
    assert.deepEqual(host.trace, [
        {sequence: 1, atMs: 0, type: 'pin-mode', pin: 13, mode: 'output'},
        {sequence: 2, atMs: 0, type: 'digital-write', pin: 13, value: 1},
        {sequence: 3, atMs: 25, type: 'delay', fromMs: 0, milliseconds: 25}
    ]);
    assert.equal(host.state, 'disposed');
});
