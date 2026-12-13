// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {connectVirtualSpike} from '../overlay/scratch-gui/src/lib/virtual-hub/connect-virtual-spike.js';

test('disconnects a pre-existing physical session and selects only the shared virtual hub', async () => {
    const hubState = {}, other = {}, previous = () => null;
    const host = {__brickwrightChooseVirtualBluetooth: previous};
    let connected = true;
    const calls = [];
    await connectVirtualSpike({host, hubState, connected: () => connected,
        disconnect: () => {calls.push('disconnect'); connected = false;},
        connect: () => {
            calls.push('connect');
            assert.equal(host.__brickwrightChooseVirtualBluetooth.virtualOnly, true);
            assert.deepEqual(host.__brickwrightChooseVirtualBluetooth([{hubState: other}, {hubState}]), {hubState});
            connected = true;
        }});
    assert.deepEqual(calls, ['disconnect', 'connect']);
    assert.equal(host.__brickwrightChooseVirtualBluetooth, previous);
});

test('a missing shared device fails closed and restores the previous chooser', async () => {
    const host = {}, hubState = {};
    await assert.rejects(connectVirtualSpike({host, hubState, connected: () => false, disconnect () {},
        connect: () => host.__brickwrightChooseVirtualBluetooth([{hubState: {}}])}), /unavailable/);
    assert.equal(host.__brickwrightChooseVirtualBluetooth, undefined);
});

test('a connection reported without virtual selection is rejected', async () => {
    let connected = false;
    await assert.rejects(connectVirtualSpike({host: {}, hubState: {}, connected: () => connected,
        disconnect () {}, connect: () => {connected = true;}}), /shared virtual/);
});

test('failure to disconnect prevents any new scan', async () => {
    await assert.rejects(connectVirtualSpike({host: {}, hubState: {}, connected: () => true,
        disconnect () {}, connect: () => assert.fail('must not scan')}), /disconnect/);
});

test('overlapping virtual hub routes cannot restore a retired chooser over the current route', async () => {
    const previous = () => null;
    const host = {__brickwrightChooseVirtualBluetooth: previous};
    const firstGate = Promise.withResolvers(), secondGate = Promise.withResolvers();
    const start = (gate, hubState) => connectVirtualSpike({
        host, hubState, connected: () => false, disconnect () {}, connect: () => gate.promise, timeoutMs: 0
    });
    const first = assert.rejects(start(firstGate, {}), {name: 'AbortError'});
    const second = assert.rejects(start(secondGate, {}), /No connection/);
    const current = host.__brickwrightChooseVirtualBluetooth;
    firstGate.resolve();
    await first;
    assert.equal(host.__brickwrightChooseVirtualBluetooth, current);
    secondGate.resolve();
    await second;
    assert.equal(host.__brickwrightChooseVirtualBluetooth, previous);
});

test('a faster replacement route does not revive the first virtual chooser', async () => {
    const previous = () => null;
    const host = {__brickwrightChooseVirtualBluetooth: previous};
    const gate = Promise.withResolvers();
    const first = assert.rejects(connectVirtualSpike({
        host, hubState: {}, connected: () => false, disconnect () {}, connect: () => gate.promise
    }), {name: 'AbortError'});
    const hubState = {};
    let connected = false;
    await connectVirtualSpike({
        host, hubState, connected: () => connected, disconnect () {},
        connect () {
            host.__brickwrightChooseVirtualBluetooth([{hubState}]);
            connected = true;
        }
    });
    assert.equal(host.__brickwrightChooseVirtualBluetooth, previous);
    gate.resolve();
    await first;
});
