// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {setImmediate as nextTurn} from 'node:timers/promises';
import test from 'node:test';
import {scopeAfter} from './helpers/js-scope.mjs';
import {
    attachVmDiagnostics, clearDiagnostics, diagnosticCaptureEnabled, diagnosticEntries, diagnosticErrorFields, formatDiagnosticEntry,
    recordDiagnostic, setDiagnosticCapture, subscribeToDiagnostics
} from '../overlay/scratch-gui/src/lib/bw-diagnostic-log.js';

test('capture is opt-in, bounded, and detaches from the VM when switched off', () => {
    const vm = new EventEmitter();
    const detach = attachVmDiagnostics(vm);
    const brokenViewer = subscribeToDiagnostics(() => { throw new Error('viewer'); });
    try {
        assert.equal(diagnosticCaptureEnabled(), false);
        recordDiagnostic('code', 'off');
        assert.deepEqual(diagnosticEntries(), []);
        assert.equal(vm.listenerCount('PROJECT_START'), 0);

        setDiagnosticCapture(true);
        assert.equal(vm.listenerCount('PROJECT_START'), 1);
        vm.emit('PROJECT_START');
        assert.equal(diagnosticEntries().at(-1).event, 'start requested');
        for (let i = 0; i < 510; i++) recordDiagnostic('test', 'step', {i});
        assert.equal(diagnosticEntries().length, 500);

        recordDiagnostic('code', 'compile', {machine: 'pico', bytes: new Uint8Array([17]), detail: 'x'.repeat(1000)});
        const last = diagnosticEntries().at(-1);
        assert.deepEqual(last.fields, {machine: 'pico', detail: 'x'.repeat(160)});
        assert.match(formatDiagnosticEntry(last), /\[code\] compile \{"machine":"pico"/);

        setDiagnosticCapture(false);
        assert.equal(vm.listenerCount('PROJECT_START'), 0);
        vm.emit('PROJECT_START');
        assert.equal(diagnosticEntries().at(-1), last);
        clearDiagnostics();
        assert.deepEqual(diagnosticEntries(), []);
    } finally {
        detach();
        brokenViewer();
        setDiagnosticCapture(false);
        clearDiagnostics();
    }
});

test('native records share the log and a late subscription cannot capture after disabling', async () => {
    const previous = globalThis.window;
    const subscriptions = [];
    globalThis.window = {__TAURI__: {event: {listen(name, callback) {
        assert.equal(name, 'log://log');
        return new Promise(resolve => subscriptions.push({callback, resolve}));
    }}}};
    try {
        setDiagnosticCapture(true);
        await nextTurn();
        setDiagnosticCapture(false);
        setDiagnosticCapture(true);
        await nextTurn();
        const [old, active] = subscriptions;
        let stopped = 0;
        old.resolve(() => stopped++);
        active.resolve(() => stopped++);
        await nextTurn();
        assert.equal(stopped, 1);
        old.callback({payload: {message: 'old event', level: 5}});
        active.callback({payload: {message: 'menu action editor:run', level: 3}});
        active.callback({payload: {message: 'WebKit content process terminated', level: 5}});
        assert.deepEqual(diagnosticEntries().filter(row => row.area === 'native').map(({event, level}) => [event, level]),
            [['menu action editor:run', 'info'], ['WebKit content process terminated', 'error']]);
        setDiagnosticCapture(false);
        assert.equal(stopped, 2);
    } finally {
        setDiagnosticCapture(false);
        clearDiagnostics();
        if (previous === undefined) delete globalThis.window;
        else globalThis.window = previous;
    }
});

test('diagnostic stack traces retain frame names and omit messages and paths', () => {
    assert.deepEqual(diagnosticErrorFields({name: 'TypeError', stack:
        'TypeError: Secret draft\n' +
        '    at buildDraft (/Users/private/project.js:8:3)\n' +
        'runCode@tauri://localhost/chunks/code.js:20:5\n' +
        'https://secret.example/private.js:3:2'}), {
        error: 'TypeError', stack: 'buildDraft > runCode'
    });
});

test('clipboard fallback selects the current log and ignores a closed dialog', async () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/menu-bar/debug-log.jsx', import.meta.url), 'utf8');
    const createCopy = new Function('transcript', 'navigator', 'text', 'setStatus', 't',
        `return async () => ${scopeAfter(source, 'const copy = async () =>')}`);
    const actions = [];
    const textarea = {focus: () => actions.push('focus'), select: () => actions.push('select')};
    const transcript = {current: textarea};
    let finishWrite;
    let rejectWrite;
    const navigator = {clipboard: {writeText: text => {
        assert.equal(text, 'filtered log');
        return new Promise((resolve, reject) => {
            finishWrite = resolve;
            rejectWrite = reject;
        });
    }}};
    const copy = createCopy(transcript, navigator, 'filtered log', status => actions.push(status), key => key);

    const active = copy();
    rejectWrite(new Error('clipboard denied'));
    await active;
    assert.deepEqual(actions, ['focus', 'select', 'selected']);

    actions.length = 0;
    const closing = copy();
    transcript.current = null;
    rejectWrite(new Error('clipboard denied'));
    await closing;
    assert.deepEqual(actions, []);

    transcript.current = textarea;
    const reopening = copy();
    transcript.current = {...textarea};
    finishWrite();
    await reopening;
    assert.deepEqual(actions, []);
});
