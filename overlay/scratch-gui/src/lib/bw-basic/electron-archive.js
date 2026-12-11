// SPDX-License-Identifier: BSD-3-Clause
// A file holds records for ONE learner, never a slot number, storage keys,
// executable listings or a machine snapshot. GREETER text is a separate,
// explicitly selected record, independent of in-session visitor consent.
import {learns, projects} from './z80-records.js';
import {z80Book, recordsActivity} from './z80-work.js';

const format = 'brickwright-electron-learner';
const version = 1;
export const archiveLimit = 256 * 1024;
const names = [...Object.keys(learns), ...Object.keys(projects).map(id => id === 'greeter' ? 'visitors' : id)];
const activity = name => name === 'visitors' ? 'greeter' : name;
const includes = (id, name) => id === 'intro' || id === activity(name);
const exact = (object, fields) => object && typeof object === 'object' && !Array.isArray(object) &&
    Object.keys(object).length === fields.length && fields.every(key => Object.hasOwn(object, key));
const check = condition => {
    if (!condition) throw Error('Invalid Electron learner file');
};

function read (book, name, slot) {
    if (!Object.hasOwn(learns, name)) return book.read(activity(name), slot);
    const scores = book.progress.read(name, slot);
    return scores && name === 'keyboard' ? {scores, days: book.progress.days(slot)} : scores;
}

// Validate with the actual readers and writers on a private store. This
// also obtains exactly the keys and byte strings understood by both engines.
// The one extra key belongs to the pinned in-app 730-day calendar. Always
// replace that calendar with the supplied one, never mix two learners' days.
function stage (api, slot, name, value) {
    check(names.includes(name) && value);
    const data = new Map();
    const open = () => ({
        getItem: k => data.get(k) ?? null,
        setItem: (k, v) => data.set(k, v),
        removeItem: k => data.delete(k)
    });
    const book = z80Book(open, api.progressBook(open));
    if (name === 'keyboard') {
        check(exact(value, ['scores', 'days']) && Array.isArray(value.days) && value.days.length <= 730);
        const key = 'crisp-starter-v1-' + slot + '-keyboard-days';
        data.set(key, JSON.stringify(value.days));
        book.progress.write(name, slot, value.scores);
        if (!data.has(key)) data.set(key, null);
    } else if (Object.hasOwn(learns, name)) book.progress.write(name, slot, value);
    else book.write(activity(name), slot, value);
    const expected = name === 'keyboard' ? {scores: value.scores, days: value.days} : value;
    check(JSON.stringify(read(book, name, slot)) === JSON.stringify(expected));
    const result = book.results(activity(name), slot);
    return {data, row: {name, ...result}};
}

function selected (map, choices) {
    check(Array.isArray(choices) && choices.length && choices.length === new Set(choices).size);
    return choices.map(name => {
        check(map.has(name));
        return map.get(name);
    });
}

function scope ({slot, id}) {
    check(['1', '2', '3'].includes(slot) && recordsActivity(id));
}

export function exportPreview ({book, api, slot, id}) {
    scope({slot, id});
    const records = new Map();
    const rows = [];
    for (const name of names) {
        if (!includes(id, name)) continue;
        const value = read(book, name, slot);
        if (!value) continue;
        const {row} = stage(api, slot, name, value);
        rows.push(row);
        records.set(name, {name, value});
    }
    return {rows, encode (choices) {
        const text = JSON.stringify({format, version, records: selected(records, choices)});
        check(new TextEncoder().encode(text).length <= archiveLimit);
        return text;
    }};
}

function restore (storage, changes) {
    // Check the entire selection again before writing. Another tab might
    // have saved work since the preview opened. Apply shrinking writes first
    // and roll back completed writes if e.g. the browser quota is exceeded.
    for (const {key, before} of changes) {
        if ((storage.getItem(key) ?? null) !== before) throw Error('Electron learner changed');
    }
    const put = (key, value) => value === null ? storage.removeItem(key) : storage.setItem(key, value);
    const delta = ({before, after}) => (after?.length || 0) - (before?.length || 0);
    const written = [];
    try {
        for (const item of changes.sort((a, b) => delta(a) - delta(b))) {
            if (item.after === item.before) continue;
            put(item.key, item.after);
            written.push(item);
        }
    } catch (error) {
        for (const {key, before, after} of written.reverse()) {
            try {
                if (storage.getItem(key) === after) put(key, before);
            } catch { /* A storage outage may prevent recovery. Try the remaining keys. */ }
        }
        throw error;
    }
}

export function importPreview (options, text) {
    check(typeof text === 'string' && text.length <= archiveLimit && new TextEncoder().encode(text).length <= archiveLimit);
    const file = JSON.parse(text);
    check(exact(file, ['format', 'version', 'records']) && file.format === format && file.version === version &&
        Array.isArray(file.records) && file.records.length > 0 && file.records.length <= names.length);
    return recordsPreview(options, file.records);
}

// UEF and JSON share validation, scope, confirmation, rollback and stale
// storage checks. This path stages records only, never executable listings.
export function recordsPreview ({book, api, slot, id, open = () => window.localStorage}, records) {
    scope({slot, id});
    const seen = new Set();
    const changes = new Map();
    const rows = [];
    const store = book.temporaryStore || open();
    for (const entry of records) {
        check(exact(entry, ['name', 'value']) && !seen.has(entry.name));
        const {name, value} = entry;
        seen.add(name);
        // Validate even unselected records, including those outside this
        // lesson. A malformed file must never yield a partial import.
        const {data, row} = stage(api, slot, name, value);
        if (!includes(id, name)) continue;
        const batch = [...data].map(([key, after]) => ({key, after, before: store.getItem(key) ?? null}));
        rows.push({...row, replaces: batch.some(change => change.before !== null)});
        changes.set(name, batch);
    }
    return {rows, apply (choices, replace = false) {
        if (!book.persistent && !book.temporaryStore) throw Error('Electron storage unavailable');
        const batch = selected(changes, choices).flat();
        if (replace !== true && batch.some(item => item.before !== null)) throw Error('Confirm replacement');
        restore(store, batch);
    }};
}
