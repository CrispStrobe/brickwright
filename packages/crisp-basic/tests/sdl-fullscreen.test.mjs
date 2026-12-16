// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const source = readFileSync(new URL('../sdl/web-fullscreen.js', import.meta.url), 'utf8');

function host(canvas) {
    const context = {Module: {canvas}};
    context.addToLibrary = entries => {
        for (const [name, value] of Object.entries(entries)) {
            if (name.startsWith('$') && !name.includes('__')) context[name.slice(1)] = value;
        }
    };
    runInNewContext(source, context, {filename: 'sdl/web-fullscreen.js'});
    return context;
}

test('legacy fullscreen callers can ignore denied pointer lock without an unhandled rejection', async () => {
    const denied = new Error('Pointer lock requires a user gesture.');
    let calls = 0;
    const canvas = Object.create({requestPointerLock() {
        assert.equal(this, canvas);
        calls++;
        return Promise.reject(denied);
    }});
    const runtime = host(canvas);
    runtime.crispInstallPointerLock();
    // This is the pinned SDK's call shape: it neither returns nor observes
    // the promise. node:test fails if that rejection escapes this turn.
    canvas.requestPointerLock();
    await setImmediate();
    assert.equal(calls, 1);
    runtime.crispReleasePointerLock();
    assert.equal(Object.hasOwn(canvas, 'requestPointerLock'), false);
});

test('pointer lock retains its receiver, arguments and exact promise outcome', async () => {
    const denied = new Error('Not allowed');
    const results = [Promise.resolve('locked'), Promise.reject(denied)];
    // Keep the second promise handled until the synchronous second request.
    results[1].catch(() => {});
    const observed = [];
    const canvas = {requestPointerLock(...args) {
        observed.push({receiver: this, args});
        return results[observed.length - 1];
    }};
    const before = Object.getOwnPropertyDescriptor(canvas, 'requestPointerLock');
    const runtime = host(canvas);
    runtime.crispInstallPointerLock();
    const installed = canvas.requestPointerLock;
    runtime.crispInstallPointerLock();
    assert.equal(canvas.requestPointerLock, installed, 'installation is idempotent');
    const options = {unadjustedMovement: true};
    const first = canvas.requestPointerLock(options);
    assert.equal(first, results[0]);
    assert.equal(await first, 'locked');
    const second = canvas.requestPointerLock();
    assert.equal(second, results[1]);
    await assert.rejects(second, error => error === denied);
    assert.deepEqual(observed, [{receiver: canvas, args: [options]}, {receiver: canvas, args: []}]);
    runtime.crispReleasePointerLock();
    runtime.crispReleasePointerLock();
    assert.deepEqual(Object.getOwnPropertyDescriptor(canvas, 'requestPointerLock'), before);
});

test('legacy void returns and synchronous errors preserve the browser API behavior', () => {
    const thrown = new Error('Wrong receiver');
    let calls = 0;
    const canvas = {webkitRequestPointerLock() {
        calls++;
        if (calls === 2) throw thrown;
    }};
    const runtime = host(canvas);
    runtime.crispInstallPointerLock();
    assert.equal(canvas.requestPointerLock(), undefined);
    assert.throws(() => canvas.requestPointerLock(), error => error === thrown);
    runtime.crispReleasePointerLock();
    assert.equal(Object.hasOwn(canvas, 'requestPointerLock'), false);
    assert.equal(typeof canvas.webkitRequestPointerLock, 'function');
});

test('pointer lock disposal is local to the canvas and preserves a later caller override', () => {
    const originalA = () => {}, originalB = () => {}, replacement = () => {};
    const a = {requestPointerLock: originalA}, b = {requestPointerLock: originalB};
    const first = host(a), second = host(b);
    first.crispInstallPointerLock();
    second.crispInstallPointerLock();
    a.requestPointerLock = replacement;
    first.crispReleasePointerLock();
    assert.equal(a.requestPointerLock, replacement);
    assert.notEqual(b.requestPointerLock, originalB);
    second.crispReleasePointerLock();
    assert.equal(b.requestPointerLock, originalB);
    const absent = {};
    host(absent).crispInstallPointerLock();
    assert.equal(Object.hasOwn(absent, 'requestPointerLock'), false);
});
