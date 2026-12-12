// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {MACHINE_CHANGE_EVENT, announceMachineChange, subscribeProjectStop} from '../overlay/scratch-gui/src/lib/project-stop.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

test('workspace controllers share one Stop callback on each VM and release it after teardown', () => {
    const runtime = new EventEmitter();
    const otherRuntime = new EventEmitter();
    const received = [];
    const subscribe = id => subscribeProjectStop(runtime, function (reason) {
        assert.equal(this, runtime);
        received.push([id, reason]);
    });
    const controllers = ['panel', 'buttons', 'cad', 'coupling'];
    const disposers = controllers.map(subscribe);
    const removeOther = subscribeProjectStop(otherRuntime, () => received.push(['other']));
    assert.equal(runtime.listenerCount('PROJECT_STOP_ALL'), 1);
    runtime.emit('PROJECT_STOP_ALL', 'stop');
    assert.deepEqual(received, controllers.map(id => [id, 'stop']));

    for (const dispose of disposers) dispose();
    assert.equal(runtime.listenerCount('PROJECT_STOP_ALL'), 0);
    const removeReplacement = subscribe('replacement');
    disposers[0]();
    runtime.emit('PROJECT_STOP_ALL', 'again');
    otherRuntime.emit('PROJECT_STOP_ALL');
    assert.deepEqual(received.slice(4), [['replacement', 'again'], ['other']]);
    removeReplacement();
    removeOther();
    assert.equal(runtime.listenerCount('PROJECT_STOP_ALL'), 0);
    assert.equal(otherRuntime.listenerCount('PROJECT_STOP_ALL'), 0);
});

test('a machine or example change ends the session the Controller owns for the previous machine', () => {
    const received = [];
    const previous = globalThis.window;
    globalThis.window = new EventTarget();
    try {
        window.addEventListener(MACHINE_CHANGE_EVENT, event => received.push(event.type));
        announceMachineChange();
        assert.deepEqual(received, ['bw-machine-change']);
    } finally {
        if (previous === undefined) delete globalThis.window;
        else globalThis.window = previous;
    }
    const read = file => readFileSync(new URL(`../overlay/scratch-gui/src/components/${file}`, import.meta.url), 'utf8');
    // The GUI releases CHIP-8, ACE KIM and standalone terminals on it, like on Stop.
    const subscription = read('gui/gui.jsx').match(
        /const events = \[[^\]]*MACHINE_CHANGE_EVENT\];\s*for \(const event of events\) window\.addEventListener\(event, stop\);/);
    assert.ok(subscription);
    assert.doesNotMatch(subscription[0], /bw-start-journey/);
    const importer = readPseudocodeImporterSource();
    assert.match(importer, /if \(!selectionCurrent\(\)\) return;\n\s*if \(from !== \(deviceId \|\| null\)\) this\.announceMachineChange\?\.\(\);/);
    assert.match(importer, /async retireStaleTrainers \(machine, isCurrent = \(\) => true\) \{\n        if \(isCurrent\(\)\) this\.announceMachineChange\?\.\(\);/);
    assert.match(importer, /this\.announceMachineChange\?\.\(\);\n\s*this\.setState\(\{busy: true\}\);\n\s*const result = await requestExampleHandoff\(window, 'bw-example-bench', bench\);/);
    assert.match(read('tw-pseudocode/circuit-tab.jsx'),
        /if \(cp1Draft\) localStorage\.setItem[^\n]*\n[^\n]*\n\s*this\.announceMachineChange\?\.\(\);\n\s*this\.retireCircuitDebugger\([^)]*\);/);
    // Both components implement the method with the shared announcement.
    for (const source of [importer, read('tw-pseudocode/circuit-tab.jsx')]) {
        assert.match(source, /\n    announceMachineChange \(\) \{\n        announceMachineChange\(\);\n    \}\n/);
        assert.match(source, /^import \{announceMachineChange\} from '\.\.\/\.\.\/lib\/project-stop\.js';$/m);
    }
    // Opening library code in Code must not end the session the library just started.
    const openLibraryCode = importer.match(/\n    openLibraryCode = event => \{[\s\S]*?\n    \};\n/)?.[0];
    assert.ok(openLibraryCode);
    assert.doesNotMatch(openLibraryCode, /announceMachineChange|setDevice\(|retireStaleTrainers/);
});
