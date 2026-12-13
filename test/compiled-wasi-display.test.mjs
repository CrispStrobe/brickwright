// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {mountCompiledWasiDisplay} from '../overlay/scratch-gui/src/lib/compiled-wasi-display.js';
import {createCowgolCanvasBindings} from '../overlay/scratch-gui/static/cowgol-application/canvas-bindings.mjs';
import {assertCowgolMemory} from '../overlay/scratch-gui/static/cowgol-application/memory.mjs';
import {codeLanguageRoutes, compiledWasmDisplayFor} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';

test('the matrix lists Wasm as an application file on Scratch Stage', () => {
    for (const [language, id, profile, mode] of [
        ['basic', 'crispbasic-wasm-file', 'crispbasic-sdl', 'graphics'],
        ['cowgol', 'cowgol-wasi-file', undefined, 'console'],
        ['cowgol', 'cowgol-canvas-file', undefined, 'console']
    ]) {
        assert.equal(compiledWasmDisplayFor(language, null, profile), mode);
        assert.equal(codeLanguageRoutes(language, null).find(route => route.id === id)?.kind, 'artifact');
        assert.equal(compiledWasmDisplayFor(language, 'pico', profile), null);
        assert.equal(codeLanguageRoutes(language, 'pico').some(route => route.id === id), false);
    }
});

test('compiled graphics retain the original VDU bytes in Controller', async () => {
    let closed = false, terminated = false, finish;
    const finished = new Promise(resolve => { finish = resolve; });
    const updates = [];
    const session = mountCompiledWasiDisplay(new Uint8Array(), {
        vdu: true,
        onFinish: finish,
        mount: initial => {
            assert.deepEqual(initial, {vdu: true, console: false, output: ''});
            return {update: event => updates.push(event), close: () => { closed = true; }};
        },
        launch: () => ({
            postMessage () {
                this.onmessage({data: {type: 'stdout', bytes: Uint8Array.of(19, 0, 0x80)}});
                this.onmessage({data: {type: 'stderr', bytes: new TextEncoder().encode('diagnostic')}});
                this.onmessage({data: {type: 'done', exitCode: 0}});
            },
            terminate () { terminated = true; }
        })
    });
    assert.equal(await finished, 'diagnostic');
    assert.deepEqual(Array.from(updates[0].output, char => char.charCodeAt(0)), [19, 0, 128]);
    assert.equal(terminated, true);
    assert.equal(closed, false);
    session.dispose();
    assert.equal(closed, true);
});

test('a compiled application failure retains its output and diagnostics', async () => {
    for (const vdu of [false, true]) {
        const output = [];
        const notices = [];
        const worker = {postMessage () {}, terminate () {}};
        const session = mountCompiledWasiDisplay(new Uint8Array(), {vdu,
            mount: () => ({update: update => output.push(update.output), close () {}}),
            launch: () => worker, onFinish: message => notices.push(message)});
        try {
            await Promise.resolve();
            worker.onmessage({data: {type: 'stdout', bytes: Uint8Array.of(0xc3)}});
            worker.onmessage({data: {type: 'stderr', bytes: new TextEncoder().encode('Guest diagnostic')}});
            worker.onmessage({data: {type: 'error', message: 'Execution stopped'}});
            if (vdu) {
                assert.deepEqual(output, ['Ã']);
                assert.deepEqual(notices, ['Execution stopped\nGuest diagnostic']);
            } else {
                assert.equal(output.at(-1), 'Guest diagnostic\ufffd');
                assert.deepEqual(notices, ['Execution stopped']);
            }
        } finally {
            session.dispose();
        }
    }
});

test('an unavailable Cowgol canvas stops the worker with a Controller error', async () => {
    const previousDocument = globalThis.document;
    globalThis.document = {createElement: () => ({getContext: () => null, setAttribute () {}, style: {}})};
    const notices = [];
    let terminated = 0;
    const worker = {postMessage () {}, terminate () { terminated++; }};
    const session = mountCompiledWasiDisplay(new Uint8Array(), {cowgol: true, vdu: false,
        mount: () => ({update: assert.fail, close () {}}), launch: () => worker,
        onFinish: message => notices.push(message)});
    try {
        await Promise.resolve();
        assert.doesNotThrow(() => worker.onmessage({data: {type: 'draw', operation: 'clear', args: [0]}}));
        assert.deepEqual(notices, ['The Cowgol canvas is unavailable.']);
        assert.equal(terminated, 1);
    } finally {
        session.dispose();
        if (previousDocument === undefined) delete globalThis.document;
        else globalThis.document = previousDocument;
    }
});

test('a Cowgol canvas presents its final frame when the worker completes', async () => {
    const previousDocument = globalThis.document;
    const calls = [];
    const canvases = [];
    globalThis.document = {createElement: () => {
        const canvas = {setAttribute () {}, style: {}, getContext: () => ({
            fillRect: (...args) => calls.push(['clear', ...args]),
            drawImage: (...args) => calls.push(['present', ...args])
        })};
        canvases.push(canvas);
        return canvas;
    }};
    const worker = {postMessage () {}, terminate () { calls.push(['terminate']); }};
    const session = mountCompiledWasiDisplay(new Uint8Array(), {cowgol: true, vdu: false,
        mount: () => ({update: ({canvas}) => calls.push(['canvas', canvas]), close () {}}),
        launch: () => worker, onFinish: message => calls.push(['finish', message])});
    try {
        await Promise.resolve();
        worker.onmessage({data: {type: 'draw', operation: 'clear', args: [0]}});
        worker.onmessage({data: {type: 'done', exitCode: 0}});
        assert.deepEqual(calls, [
            ['canvas', canvases[0]], ['clear', 0, 0, 480, 360], ['present', canvases[1], 0, 0],
            ['terminate'], ['finish', 'Wasm application finished (exit 0).']
        ]);
    } finally {
        session.dispose();
        if (previousDocument === undefined) delete globalThis.document;
        else globalThis.document = previousDocument;
    }
});

test('Stop before Worker launch revokes the Controller run', async () => {
    const notices = [];
    let closed = 0;
    const session = mountCompiledWasiDisplay(new Uint8Array(), {
        vdu: false,
        onFinish: message => notices.push(message),
        mount: initial => {
            assert.deepEqual(initial, {vdu: false, console: true, output: ''});
            return {update: assert.fail, close: () => { closed++; }};
        },
        launch: () => assert.fail('obsolete worker')
    });
    session.stop();
    await new Promise(resolve => setImmediate(resolve));
    session.dispose();
    assert.deepEqual(notices, ['Wasm application stopped.']);
    assert.equal(closed, 1);
});

test('Cowgol turtle uses Scratch coordinates and emits ordered canvas operations', () => {
    const operations = [];
    const turtle = createCowgolCanvasBindings((operation, args) => operations.push([operation, args]));
    turtle.canvas_clear(0);
    turtle.go_to(-20, 10);
    turtle.pen_colour(0x00ff00);
    turtle.pen_size(4);
    turtle.pen_down();
    turtle.point_direction(180);
    turtle.turn(-90);
    turtle.move(40);
    turtle.pen_up();
    turtle.canvas_present();
    assert.equal(turtle.direction(), 90);
    assert.deepEqual([turtle.x(), turtle.y()], [20, 10]);
    assert.deepEqual(operations, [
        ['clear', [0]], ['line', [220, 170, 260, 170, 0x00ff00, 4]], ['present', []]
    ]);
});

test('Cowgol bounds guest memory and refuses an implicit start section', () => {
    const header = [0, 97, 115, 109, 1, 0, 0, 0];
    const fixedMemory = [5, 4, 1, 1, 1, 1];
    assert.doesNotThrow(() => assertCowgolMemory(Uint8Array.of(...header, ...fixedMemory)));
    assert.throws(() => assertCowgolMemory(Uint8Array.of(...header, ...fixedMemory, 8, 1, 0)), /exported _start/);
    assert.throws(() => assertCowgolMemory(Uint8Array.of(...header, 5, 4, 1, 1, 1, 2)), /fixed wasm32 memory/);
});

async function openWasiDisplay (t, options = {}) {
    const output = [];
    const finished = [];
    let closed = 0;
    let terminated = 0;
    const worker = {postMessage () {}, terminate () { terminated++; }};
    const session = mountCompiledWasiDisplay(new Uint8Array(), {
        onFinish: message => finished.push(message),
        mount: () => ({update: value => output.push(value.output), close: () => { closed++; }}),
        launch: () => worker, ...options
    });
    t.after(() => session.dispose());
    await Promise.resolve();
    return {worker, session, output, finished, closed: () => closed, terminated: () => terminated,
        deliver: data => worker.onmessage({data})};
}

test('Stop flushes an unfinished UTF-8 character to the compiled console', async t => {
    const app = await openWasiDisplay(t);
    app.deliver({type: 'stdout', bytes: Uint8Array.of(0x41, 0xc3)});
    app.session.stop();
    assert.deepEqual(app.output, ['A', 'A\ufffd']);
    assert.deepEqual(app.finished, ['Wasm application stopped.']);
});

test('a compiled graphics timeout retains buffered stderr in the run status', async t => {
    t.mock.timers.enable({apis: ['setTimeout']});
    const app = await openWasiDisplay(t, {vdu: true});
    app.deliver({type: 'stderr', bytes: Uint8Array.of(0x41, 0xc3)});
    t.mock.timers.tick(30000);
    assert.deepEqual(app.finished, ['Wasm application exceeded 30 seconds.\nA\ufffd']);
    assert.equal(app.terminated(), 1);
});

test('invalid compiled worker output finishes the run with a Controller error', async t => {
    for (const packet of [null, {type: 'stdout', bytes: 'RED'}, {type: 'done', exitCode: undefined}]) {
        const app = await openWasiDisplay(t);
        app.deliver(packet);
        assert.deepEqual(app.finished, ['The Wasm application worker returned invalid output.']);
        assert.deepEqual(app.output, []);
        assert.equal(app.terminated(), 1);
    }
});

test('a failed Controller output update stops the compiled worker', async t => {
    const app = await openWasiDisplay(t, {
        mount: () => ({update () { throw new Error('Controller closed during output'); }, close () {}})
    });
    app.deliver({type: 'stdout', bytes: Uint8Array.of(0x41)});
    assert.equal(app.terminated(), 1);
    assert.deepEqual(app.finished, ['Controller closed during output']);
});

test('a stopped compiled worker detaches all handlers and ignores queued output', async t => {
    const app = await openWasiDisplay(t);
    const queuedOutput = app.worker.onmessage;
    app.session.stop();
    queuedOutput({data: {type: 'stdout', bytes: Uint8Array.of(0x41)}});
    assert.deepEqual(app.output, []);
    assert.deepEqual([app.worker.onmessage, app.worker.onerror, app.worker.onmessageerror], [null, null, null]);
});

test('compiled Controller disposal closes the display only once', async t => {
    const app = await openWasiDisplay(t);
    app.session.dispose();
    app.session.dispose();
    assert.equal(app.closed(), 1);
    assert.equal(app.terminated(), 1);
    assert.deepEqual(app.finished, ['Wasm application stopped.']);
});
