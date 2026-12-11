// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {setImmediate as nextTurn} from 'node:timers/promises';
import test from 'node:test';
import {scopeAfter} from './helpers/js-scope.mjs';
import {requestExampleHandoff} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {
    attachVmDiagnostics, attachWindowDiagnostics, clearDiagnostics, diagnosticCaptureEnabled, diagnosticEntries, diagnosticErrorFields, filterDiagnosticEntries, formatDiagnosticEntry,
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
    const createCopy = new Function('transcript', 'navigator', 'text', 'setStatus', 't', 'copyRevision',
        `return async () => ${scopeAfter(source, 'const copy = async () =>')}`);
    const actions = [];
    const textarea = {value: 'filtered log', focus: () => actions.push('focus'), select: () => actions.push('select')};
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
    const copy = createCopy(transcript, navigator, 'filtered log', status => actions.push(status), key => key, {current: 0});

    const active = copy();
    rejectWrite(new Error('clipboard denied'));
    await active;
    assert.deepEqual(actions, ['', 'focus', 'select', 'selected']);

    actions.length = 0;
    const closing = copy();
    transcript.current = null;
    rejectWrite(new Error('clipboard denied'));
    await closing;
    assert.deepEqual(actions, ['']);

    actions.length = 0;
    transcript.current = textarea;
    const reopening = copy();
    transcript.current = {...textarea};
    finishWrite();
    await reopening;
    assert.deepEqual(actions, ['']);

    actions.length = 0;
    transcript.current = textarea;
    const updated = copy();
    textarea.value = 'new visible log';
    rejectWrite(new Error('clipboard denied'));
    await updated;
    assert.deepEqual(actions, ['']);
});

test('two GUI owners attach one VM listener and releases are idempotent', () => {
    const vm = new EventEmitter();
    const first = attachVmDiagnostics(vm);
    const second = attachVmDiagnostics(vm);
    try {
        setDiagnosticCapture(true);
        assert.equal(vm.listenerCount('PROJECT_START'), 1);
        first();
        first();
        assert.equal(vm.listenerCount('PROJECT_START'), 1);
        vm.emit('PROJECT_START');
        assert.equal(diagnosticEntries().filter(row => row.event === 'start requested').length, 1);
        second();
        assert.equal(vm.listenerCount('PROJECT_START'), 0);
        const missing = attachVmDiagnostics(null);
        missing();
    } finally { first(); second(); setDiagnosticCapture(false); clearDiagnostics(); }
});

test('recorded entries stay immutable and one burst refreshes a subscriber once', async () => {
    setDiagnosticCapture(true);
    await nextTurn();
    let updates = 0;
    const unsubscribe = subscribeToDiagnostics(() => updates++);
    try {
        const extra = Object.defineProperty({machine: 'pico', url: new URL('https://private.invalid')}, 'getter', {
            get() { assert.fail('an arbitrary getter was evaluated'); }
        });
        recordDiagnostic('code\n', 'compiler ready\r\nfor use', extra, 'wrong severity');
        recordDiagnostic('code', 'bench applied', {machine: 'pico'});
        recordDiagnostic('code', 'route established');
        const row = diagnosticEntries().find(entry => entry.event === 'compiler ready  for use');
        assert.deepEqual(row.fields, {machine: 'pico'});
        assert.equal(row.level, 'info');
        assert.equal(formatDiagnosticEntry(row).split('\n').length, 1);
        assert.throws(() => { row.fields.machine = 'fake'; }, TypeError);
        assert.throws(() => { row.event = 'changed'; }, TypeError);
        await nextTurn();
        assert.equal(updates, 1);
    } finally { unsubscribe(); setDiagnosticCapture(false); clearDiagnostics(); }
});

test('window failures record their types while capture is enabled and omit raw payloads', () => {
    const host = new EventTarget();
    const detach = attachWindowDiagnostics(host);
    const another = attachWindowDiagnostics(host);
    const send = (type, fields) => host.dispatchEvent(Object.assign(new Event(type), fields));
    try {
        send('error', {error: new Error('Private starter text')});
        assert.deepEqual(diagnosticEntries(), []);
        setDiagnosticCapture(true);
        send('error', {error: new TypeError('Private source')});
        send('unhandledrejection', {reason: {name: 'SECRET', stack: 'private@https://private.invalid:22'}});
        send('webglcontextlost', {});
        const events = diagnosticEntries();
        assert.equal(events.filter(row => row.event === 'uncaught JavaScript error').length, 1);
        assert.equal(events.find(row => row.event === 'uncaught JavaScript error').fields.error, 'TypeError');
        assert.equal(events.find(row => row.event === 'unhandled promise rejection').fields.error, 'Error');
        assert.ok(events.some(row => row.event === 'WebGL context lost'));
        assert.doesNotMatch(events.map(formatDiagnosticEntry).join('\n'), /Private|SECRET|private[.]invalid/);
        setDiagnosticCapture(false);
        send('error', {error: new Error('Another')});
        assert.equal(diagnosticEntries().length, events.length);
    } finally { detach(); another(); setDiagnosticCapture(false); clearDiagnostics(); }
});

test('a same-session reload restores the bounded log and continues its sequence', async () => {
    function storage() {
        const entries = new Map();
        return {
            getItem: key => entries.get(key) ?? null,
            setItem: (key, value) => entries.set(key, value),
            removeItem: key => entries.delete(key)
        };
    }
    const originalLocal = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    const originalSession = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: storage()});
    Object.defineProperty(globalThis, 'sessionStorage', {configurable: true, value: storage()});
    try {
        const file = new URL('../overlay/scratch-gui/src/lib/bw-diagnostic-log.js', import.meta.url);
        const first = await import(`${file}?session=initial`);
        first.setDiagnosticCapture(true);
        const operation = first.recordDiagnostic('examples', 'bench ready', {machine: 'pico'});
        await nextTurn();
        const reopened = await import(`${file}?session=reload`);
        assert.equal(reopened.diagnosticCaptureEnabled(), true);
        assert.equal(reopened.diagnosticEntries().at(-1).id, operation);
        assert.equal(reopened.recordDiagnostic('app', 'reopened'), operation + 1);
        await nextTurn();
        reopened.setDiagnosticCapture(false);
        assert.equal(globalThis.sessionStorage.getItem('bw-diagnostic-session-v1'), null);
        const disabled = await import(`${file}?session=disabled`);
        assert.deepEqual(disabled.diagnosticEntries(), []);
    } finally {
        if (originalLocal) Object.defineProperty(globalThis, 'localStorage', originalLocal);
        else delete globalThis.localStorage;
        if (originalSession) Object.defineProperty(globalThis, 'sessionStorage', originalSession);
        else delete globalThis.sessionStorage;
    }
});

test('severity and separate search words can isolate an operation without exporting other records', () => {
    setDiagnosticCapture(true);
    try {
        const wanted = recordDiagnostic('code', 'machine switch failed', {machine: 'pico'}, 'error');
        recordDiagnostic('code', 'machine switch started', {machine: 'pico'});
        recordDiagnostic('code', 'machine switch failed', {machine: 'z80'}, 'error');
        const rows = filterDiagnosticEntries(diagnosticEntries(), {query: ' Pico SWITCH ', level: 'error'});
        assert.deepEqual(rows.map(row => row.id), [wanted]);
    } finally { setDiagnosticCapture(false); clearDiagnostics(); }
});

test('rapid native toggling skips obsolete registrations and a teardown failure cannot break capture', async () => {
    const original = globalThis.window;
    const callbacks = [];
    globalThis.window = {__TAURI__: {event: {listen(_name, receive) {
        callbacks.push(receive);
        return () => { throw new Error('bridge closed'); };
    }}}};
    try {
        setDiagnosticCapture(true);
        setDiagnosticCapture(false);
        setDiagnosticCapture(true);
        await nextTurn();
        assert.equal(callbacks.length, 1);
        callbacks[0]();
        callbacks[0]({payload: {message: 'registration began', level: 1}});
        callbacks[0]({payload: {message: 'engine ready', level: 2}});
        assert.deepEqual(diagnosticEntries().filter(row => row.area === 'native').map(row => row.level), ['trace', 'debug']);
        assert.doesNotThrow(() => setDiagnosticCapture(false));
        callbacks[0]({payload: {message: 'late event', level: 3}});
        assert.equal(diagnosticEntries().at(-1).event, 'engine ready');
    } finally {
        setDiagnosticCapture(false);
        clearDiagnostics();
        if (original === undefined) delete globalThis.window;
        else globalThis.window = original;
    }
});

test('the example handoff logs one correlated outcome even if a receiver replies twice', async () => {
    const host = new EventTarget();
    host.addEventListener('navigate', event => {
        event.preventDefault();
        event.detail.onResult({ok: true});
        event.detail.onResult({ok: false, error: 'private details'});
    });
    setDiagnosticCapture(true);
    try {
        const accepted = await requestExampleHandoff(host, 'navigate', {exampleId: 'resistor-led', device: 'pico'});
        assert.deepEqual(accepted, {ok: true});
        const [start, finish] = diagnosticEntries().filter(row => row.area === 'examples');
        assert.equal(start.fields.example, 'resistor-led');
        assert.equal(finish.fields.operation, start.id);
        assert.equal(finish.fields.outcome, 'accepted');
        assert.doesNotMatch(formatDiagnosticEntry(finish), /private details/);
    } finally { setDiagnosticCapture(false); clearDiagnostics(); }
});
