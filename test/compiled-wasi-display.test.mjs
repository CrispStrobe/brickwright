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
