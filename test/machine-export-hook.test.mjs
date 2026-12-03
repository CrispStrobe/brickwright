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
