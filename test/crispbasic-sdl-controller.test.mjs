// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {mountCrispBasicSdl} from '../overlay/scratch-gui/src/lib/crispbasic-sdl-session.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';

import {mountArcadeControls} from '../overlay/scratch-gui/static/crispbasic-sdl/arcade-controller.mjs';

const assets = new URL('../overlay/scratch-gui/static/crispbasic-sdl/', import.meta.url);

test('the SDL graphics example is a Scratch Stage profile with its own BASIC source', () => {
    const id = 'crispbasic-sdl';
    assert.ok(codeLanguageRoutes('basic', null).some(route => route.id === id));
    assert.ok(!codeLanguageRoutes('basic', 'pico').some(route => route.id === id));
    const example = examplesForCode.find(item => item.profile === id);
    assert.ok(matchesCodeExampleScope(example, {machine: 'stage', language: 'basic'}));
    assert.match(example.source, /MODE 1[\s\S]+DRAW/);
});

test('the isolated Controller viewer verifies the bundled SDL assets and keeps its finished frame', {timeout: 10000}, async t => {
    let viewerUrl;
    let closed = 0;
    let framed;
    let resolveFinish;
    const finished = new Promise(resolve => { resolveFinish = resolve; });
    const output = {textContent: '', hidden: false};
    const messages = [];
    const events = new EventTarget();
    const browser = {
        document: {
            baseURI: 'https://brickwright.example/',
            querySelector: () => output,
            createElement: tag => {
                assert.equal(tag, 'iframe');
                return {contentWindow: {crispbasicSDL: {
                    status: 'completed', exitCode: 0, stop() {}
                }}, remove() { framed = null; }};
            },
            body: {append: frame => {
                framed = frame;
                frame.onload();
            }}
        },
        location: {get hash () { return viewerUrl.hash; }},
        addEventListener: events.addEventListener.bind(events),
        crossOriginIsolated: true,
        fetch: async url => {
            assert.equal(url.protocol, 'file:');
            assert.ok(url.href.startsWith(assets.href));
            return new Response(await readFile(url));
        }
    };
    for (const [name, value] of Object.entries(browser)) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, {value, configurable: true});
        t.after(() => {
            if (previous) Object.defineProperty(globalThis, name, previous);
            else delete globalThis[name];
        });
    }
    const example = examplesForCode.find(item => item.profile === 'crispbasic-sdl');
    const session = mountCrispBasicSdl(example.source, 'Fan <display>', {
        mount: ({url}) => {
            viewerUrl = new URL(url);
            return {close() { closed++; }};
        },
        onStatus: message => messages.push(message),
        onFinish: resolveFinish
    });
    t.after(() => events.dispatchEvent(new Event('pagehide')));
    assert.equal(viewerUrl.pathname, '/static/crispbasic-sdl/viewer.html');
    assert.match(viewerUrl.hash, /^#[0-9a-f]{32}$/);
    await import(new URL('viewer.mjs', assets));
    assert.equal(await finished, 'SDL finished (exit 0).');
    assert.equal(closed, 0);
    assert.equal(output.hidden, true);
    assert.match(framed.srcdoc, /Fan &lt;display&gt;/);
    assert.ok(framed.srcdoc.includes('CrispBASIC'));
    assert.match(messages.join('\n'), /Press Start/);
    session.dispose();
    assert.equal(closed, 1);
});

test('Stop releases a Controller display before the viewer is ready', t => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', {value: {baseURI: 'https://brickwright.example/'}, configurable: true});
    t.after(() => {
        if (previous) Object.defineProperty(globalThis, 'document', previous);
        else delete globalThis.document;
    });
    let closed = 0;
    const finished = [];
    const session = mountCrispBasicSdl('END', 'Stopped', {
        mount: () => ({close() { closed++; }}),
        onFinish: message => finished.push(message),
        onStatus: () => assert.fail('the viewer has not started')
    });
    t.after(() => session.dispose());
    session.stop();
    session.dispose();
    assert.equal(closed, 1);
    assert.deepEqual(finished, ['SDL stopped.']);
});


test('Arcade controls enqueue BBCSDL keys and release handlers when the display stops', async () => {
    class Element extends EventTarget {
        children = [];
        append (child) { this.children.push(child); }
        setAttribute (name, value) { this[name] = value; }
        remove () { this.removed = true; }
    }
    const body = new Element();
    const document = {body, createElement: () => new Element()};
    const keys = [];
    const runtime = {
        status: 'running',
        writeInput: async key => { keys.push(key.charCodeAt(0)); }
    };
    const controls = mountArcadeControls(document, () => runtime);
    const [group] = body.children;
    assert.equal(group['aria-label'], 'Arcade controls');
    const buttons = group.children.flatMap(cluster => cluster.children);
    assert.deepEqual(buttons.map(button => button['aria-label']), ['Up', 'Left', 'Down', 'Right', 'A', 'B']);
    buttons[0].dispatchEvent(new Event('click'));
    assert.equal(keys.length, 0);
    controls.setEnabled(true);
    for (const button of buttons) {
        button.dispatchEvent(new Event('click'));
        await Promise.resolve();
    }
    assert.deepEqual(keys, [139, 136, 138, 137, 32, 122]);
    controls.dispose();
    assert.equal(group.removed, true);
    for (const button of buttons) button.dispatchEvent(new Event('click'));
    assert.equal(keys.length, 6);
});
