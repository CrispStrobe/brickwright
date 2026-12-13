// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import test from 'node:test';

const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = requireGui('react');
const {act, create} = requireGui('react-test-renderer');
const source = await readFile(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/use-machine-export.js',
    import.meta.url), 'utf8');
const useMachineExport = (await import(`data:text/javascript,${encodeURIComponent(source.replace(
    "from 'react'", `from '${pathToFileURL(requireGui.resolve('react')).href}'`))}`)).default;

function fixture(onCommit = () => {}) {
    let exported;
    const Probe = ({session}) => {
        exported = useMachineExport(session);
        React.useLayoutEffect(onCommit, [session]);
        return null;
    };
    let view;
    act(() => { view = create(React.createElement(Probe, {session: 'original'})); });
    return {
        get exported() { return exported; },
        replace() { act(() => view.update(React.createElement(Probe, {session: 'replacement'}))); },
        close() { act(() => view.unmount()); }
    };
}

test('replacing the console aborts its old export before layout completes', async () => {
    let current, signal, complete, currentOnAbort;
    const observed = [];
    const view = fixture(() => { if (current) observed.push({current: current(), aborted: signal.aborted}); });
    let pending;
    try {
        act(() => {
            pending = view.exported.runExport((isCurrent, requestSignal) => {
                current = isCurrent;
                signal = requestSignal;
                signal.addEventListener('abort', () => { currentOnAbort = current(); }, {once: true});
                return new Promise(resolve => { complete = resolve; });
            });
        });
        view.replace();
        await act(async () => { complete(); await pending; });
        assert.deepEqual(observed, [{current: false, aborted: true}]);
        assert.equal(currentOnAbort, false);
        assert.equal(view.exported.exportBusy, false);
    } finally { view.close(); }
});

test('a rejected export with a null reason leaves the console available for retry', async () => {
    const view = fixture();
    try {
        await act(async () => { await view.exported.runExport(() => Promise.reject(null)); });
        assert.equal(view.exported.exportError, 'File operation failed.');
        assert.equal(view.exported.exportBusy, false);
        await act(async () => { await view.exported.runExport(() => {}); });
        assert.equal(view.exported.exportError, '');
    } finally { view.close(); }
});

test('a file action saved by the old view cannot run after a session change', async () => {
    const view = fixture();
    try {
        const {runExport} = view.exported;
        view.replace();
        await act(async () => { await runExport(() => assert.fail('obsolete action ran')); });
        assert.equal(view.exported.exportError, '');
    } finally { view.close(); }
});

test('a saved file action cannot start after the Controller closes', async () => {
    const view = fixture();
    const {runExport} = view.exported;
    view.close();
    let starts = 0;
    await runExport(() => { starts++; });
    assert.equal(starts, 0);
});

test('cancelling an export clears its busy state and permits a new action before it settles', async () => {
    const view = fixture();
    const original = Promise.withResolvers();
    let pending;
    let signal;
    let current;
    try {
        act(() => {
            pending = view.exported.runExport((ownsAction, requestSignal) => {
                current = ownsAction;
                signal = requestSignal;
                return original.promise;
            });
        });
        act(() => { view.exported.cancelExport(); });
        assert.equal(view.exported.exportBusy, false);
        assert.equal(signal.aborted, true);
        assert.equal(current(), false);
        await act(async () => {
            await view.exported.runExport(() => Promise.reject(new Error('current failure')));
            original.reject(new Error('obsolete failure'));
            await pending;
        });
        assert.equal(view.exported.exportError, 'current failure');
    } finally { view.close(); }
});

test('a rejected native picker launch leaves the file action available for retry', () => {
    const view = fixture();
    let attempts = 0;
    try {
        view.exported.fileInput.current = {click () {
            if (++attempts === 1) throw new Error('Picker unavailable');
        }};
        act(() => { view.exported.openFilePicker(); });
        assert.equal(view.exported.exportError, 'Picker unavailable');
        act(() => { view.exported.openFilePicker(); });
        assert.equal(view.exported.exportError, '');
        assert.equal(attempts, 2);
    } finally { view.close(); }
});

test('an aborted picker result cannot be replayed as a new selection', () => {
    const view = fixture();
    const input = {click () {}, files: [{name: 'program.bas'}], value: 'program.bas'};
    try {
        view.exported.fileInput.current = input;
        assert.equal(view.exported.takeFile(input), null);
        act(() => { view.exported.openFilePicker(); });
        assert.equal(view.exported.takeFile(input).name, 'program.bas');
        assert.equal(view.exported.takeFile(input), null);
        assert.equal(input.value, '');
    } finally { view.close(); }
});

test('an abort listener cannot start a second operation during cancellation', async () => {
    const view = fixture();
    const completion = Promise.withResolvers();
    let pending;
    let nested = 0;
    try {
        act(() => {
            const {runExport} = view.exported;
            pending = runExport((_current, signal) => {
                signal.addEventListener('abort', () => { void runExport(() => { nested++; }); });
                return completion.promise;
            });
        });
        act(() => { view.exported.cancelExport(); });
        assert.equal(nested, 0);
        assert.equal(view.exported.exportBusy, false);
        await act(async () => { completion.resolve(); await pending; });
    } finally { view.close(); }
});
