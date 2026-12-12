// SPDX-License-Identifier: BSD-3-Clause
import {loadElectronWasm, verifyApplication} from './electron-wasm.js';
import {menuWorkspace, nextMenuActivity} from './electron-wasm-intro.js';
import {makeWasmRecords} from './electron-wasm-records.js';

// Lives in the editor, never in the Wasm worker. Each invocation receives
// only its own files. The worker returns data, never a URL or a learner ID.
export function createElectronSession ({catalogue, entry, book, slot, rememberVisitors = false,
    current = () => true, changed, load = loadElectronWasm}) {
    const lookup = ({id, language}) => catalogue.editions.find(item => item.id === id && item.language === language);
    if (!entry || lookup(entry) !== entry || !/^[123]$/.test(slot)) throw Error('Invalid Electron selection.');
    let activity = {id: entry.id, language: entry.language};
    let records;
    let started = false;
    function check (signal) {
        if (signal.aborted || !current()) throw Error('Electron selection changed.');
    }
    function prepare (application, signal) {
        check(signal);
        records = makeWasmRecords({id: activity.id, book, slot, rememberVisitors});
        return {application, workspace: {...records.workspace, ...menuWorkspace(activity)}};
    }
    return {
        async begin (bytes, signal) {
            if (started) throw Error('Electron session already started.');
            started = true;
            // Bind the initial application to the picker before reading any
            // records. Subsequent modules are fetched by the verified loader.
            const application = await verifyApplication(entry, bytes.slice());
            return prepare(application, signal);
        },
        async advance (workspace, signal) {
            check(signal);
            if (!records) throw Error('Unexpected Electron return.');
            const completed = records;
            records = null;
            const next = nextMenuActivity(activity, workspace);
            if (completed.commit(workspace)) changed?.();
            if (!next) return null;
            const edition = lookup(next);
            if (!edition) throw Error('Missing Electron edition.');
            activity = next;
            const {application} = await load(edition, {signal});
            return prepare(application, signal);
        }
    };
}
