// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import test from 'node:test';
import {mountArcadeControls} from '../overlay/scratch-gui/static/crispbasic-sdl/arcade-controller.mjs';

class Element extends EventTarget {
    children = [];
    removed = 0;
    append (child) { this.children.push(child); }
    setAttribute (name, value) { this[name] = value; }
    remove () { this.removed++; }
}

function openControls (t, first) {
    const body = new Element();
    let runtime = {status: 'running', ...first};
    const controls = mountArcadeControls({body, createElement: () => new Element()}, () => runtime);
    const [group] = body.children;
    const buttons = group.children.flatMap(cluster => cluster.children);
    controls.setEnabled(true);
    t.after(() => controls.dispose());
    return {controls, group, buttons, click: (...names) => names.forEach(name => {
        buttons.find(button => button['aria-label'] === name).dispatchEvent(new Event('click'));
    }), select: next => { runtime = next; }, runtime: () => runtime};
}

function runtimeFixture () {
    const keys = [];
    const replies = [];
    return {keys, replies, status: 'running', writeInput (text) {
        keys.push(text.charCodeAt(0));
        return new Promise((resolve, reject) => replies.push({resolve, reject}));
    }};
}

test('Arcade keeps rapid direction and action taps in order while a write is pending', async t => {
    const run = runtimeFixture();
    const {click} = openControls(t, run);
    click('Left', 'A', 'Up', 'B');
    assert.deepEqual(run.keys, [136]);
    for (let i = 0; i < 4; i++) {
        run.replies[i].resolve();
        await setImmediate();
    }
    assert.deepEqual(run.keys, [136, 32, 139, 122]);
});

test('finishing a runtime write does not collapse repeated taps of the same button', async t => {
    const run = runtimeFixture();
    const {click} = openControls(t, run);
    click('A', 'A', 'A');
    run.replies[0].resolve();
    await setImmediate();
    assert.deepEqual(run.keys, [32, 32]);
});

test('Arcade caps pending taps while preserving the earliest inputs', async t => {
    const run = runtimeFixture();
    const {click} = openControls(t, run);
    click('Right', ...Array(32).fill('A'), ...Array(20).fill('B'));
    let index = 0;
    while (run.replies[index]) {
        run.replies[index++].resolve();
        await setImmediate();
    }
    assert.deepEqual(run.keys, [137, ...Array(32).fill(32)]);
});

test('a replaced runtime accepts new taps without waiting for an old write', async t => {
    const old = runtimeFixture();
    const next = runtimeFixture();
    const {click, select} = openControls(t, old);
    click('A', 'Left');
    select(next);
    click('B', 'Right');
    assert.deepEqual(next.keys, [122]);
    old.replies[0].resolve();
    await setImmediate();
    assert.deepEqual(old.keys, [32]);
    next.replies[0].resolve();
    await setImmediate();
    assert.deepEqual(next.keys, [122, 137]);
});

test('a paused Arcade run discards older taps and serializes new taps with its pending write', async t => {
    const run = runtimeFixture();
    const {click, controls} = openControls(t, run);
    click('A', 'Left');
    controls.setEnabled(false);
    click('B');
    controls.setEnabled(true);
    click('Right');
    assert.deepEqual(run.keys, [32]);
    run.replies[0].resolve();
    await setImmediate();
    assert.deepEqual(run.keys, [32, 137]);
});

test('an Arcade runtime that stops accepting keys drops queued taps before a later resume', async t => {
    const run = runtimeFixture();
    const {click, runtime} = openControls(t, run);
    click('A', 'Left');
    runtime().status = 'paused';
    run.replies[0].resolve();
    await setImmediate();
    runtime().status = 'running';
    click('Right', 'Down');
    assert.deepEqual(run.keys, [32, 137]);
    run.replies[1].resolve();
    await setImmediate();
    assert.deepEqual(run.keys, [32, 137, 138]);
});

test('a failed Arcade input write clears the queue and later taps can retry', async t => {
    const run = runtimeFixture();
    const {click} = openControls(t, run);
    click('A', 'Left');
    run.replies[0].reject(new Error('renderer stopped'));
    await setImmediate();
    click('Right', 'Down');
    assert.deepEqual(run.keys, [32, 137]);
    run.replies[1].resolve();
    await setImmediate();
    assert.deepEqual(run.keys, [32, 137, 138]);
});

test('disposing Arcade controls is idempotent and disables future taps', async t => {
    const run = runtimeFixture();
    const {click, controls, group} = openControls(t, run);
    click('A', 'Left');
    controls.dispose();
    controls.dispose();
    controls.setEnabled(true);
    click('Up');
    run.replies[0].resolve();
    await setImmediate();
    assert.deepEqual(run.keys, [32]);
    assert.equal(group.removed, 1);
});

test('the SDL Arcade viewer can poll and stop after losing access to its iframe', async () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/static/crispbasic-sdl/viewer.mjs', import.meta.url), 'utf8');
    const startViewer = new Function('document', 'location', 'BroadcastChannel', 'setInterval', 'clearInterval',
        'addEventListener', 'crossOriginIsolated', 'makeStandaloneSdl', 'mountArcadeControls',
        source.replace(/^import .*;$/gm, ''));
    const output = {};
    let frame;
    let tick;
    let inaccessible = false;
    let cleared = 0;
    let closed = 0;
    const channel = {postMessage () {}, close () { closed++; }};
    const body = new Element();
    const document = {body, querySelector: () => output, createElement: tag => {
        const node = new Element();
        if (tag === 'iframe') {
            frame = node;
            Object.defineProperty(node, 'contentWindow', {get () {
                if (inaccessible) throw new Error('inaccessible browsing context');
                return {crispbasicSDL: {status: 'running'}};
            }});
        }
        return node;
    }};
    startViewer(document, {hash: '#' + '1'.repeat(32)}, function () { return channel; },
        callback => { tick = callback; return 1; }, () => { cleared++; }, () => {}, true,
        async () => '<head></head>', mountArcadeControls);
    await channel.onmessage({data: {type: 'start', source: 'END', title: 'Arcade', arcade: true}});
    tick();
    inaccessible = true;
    tick();
    await channel.onmessage({data: {type: 'stop'}});
    assert.equal(frame.removed, 1);
    assert.equal(cleared, 1);
    assert.equal(closed, 1);
    assert.equal(output.textContent, 'SDL stopped.');
});
