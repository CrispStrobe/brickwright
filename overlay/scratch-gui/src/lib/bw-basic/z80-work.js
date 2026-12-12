// SPDX-License-Identifier: BSD-3-Clause
import {learns, projects, recordsActivity} from './z80-records.js';
import {validProject} from './z80-projects.js';

// Reuse the in-app learner book (including its migrations, local calendar
// and 730-day history). Z80 and compiled Wasm share the same versioned project keys.
export function z80Book (open, progress) {
    let storage;
    try { storage = open(); } catch { storage = null; }
    const memory = new Map();
    const ids = [...new Set([...Object.keys(learns), ...Object.keys(projects)])];
    const key = (id, slot) => 'bw-electron-z80-v1-' + slot + '-' + id;
    function read (id, slot) {
        if (!Object.hasOwn(projects, id)) return null;
        const k = key(id, slot);
        if (storage) {
            try {
                const raw = storage.getItem(k);
                if (raw && raw.length <= 64000) memory.set(k, raw);
                else memory.delete(k);
            } catch { storage = null; }
        }
        try {
            const data = JSON.parse(memory.get(k));
            if (validProject(id, data)) return data;
        } catch { /* Discard a damaged or absent record. */ }
        return null;
    }
    function write (id, slot, data) {
        if (data && !validProject(id, data)) throw new Error('Invalid Electron project');
        const k = key(id, slot);
        const raw = data && JSON.stringify(data);
        if (raw === memory.get(k)) return false;
        if (raw) memory.set(k, raw);
        else memory.delete(k);
        if (storage) {
            try {
                if (raw) storage.setItem(k, raw);
                else storage.removeItem(k);
            } catch { storage = null; }
        }
        return true;
    }
    function results (id, slot) {
        if (id === 'intro') {
            const count = ids.filter(name => results(name, slot)).length;
            return count ? {count} : null;
        }
        const scores = learns[id] && progress.read(id, slot);
        const data = read(id, slot);
        if (id === 'greeter' && data) return {scores, visitors: data['greeterCount%']};
        if (scores) return {scores};
        if (!data) return null;
        if (id === 'marslander' || id === 'bugzap') return {count: data['historyCount%']};
        if (id === 'dodgems') return {count: data['best%']};
        if (id === 'patterns') return {count: data['patternGroups%']};
        if (id === 'solver') return {count: data['walkSteps%']};
        if (id === 'gomoku') return {count: data['completed%']};
        if (id === 'turtle') return {count: data['turtleLines%'] + data['otherLines%']};
        return {count: data[id === 'sketch' ? 'sketchCount%' : 'pianoTotal%']};
    }
    return {
        get persistent () { return Boolean(storage && progress.persistent); },
        progress, read, write, results,
        clear (id, slot) {
            for (const name of id === 'intro' ? ids : [id]) {
                if (learns[name]) progress.write(name, slot, null);
                if (projects[name]) write(name, slot, null);
            }
        }
    };
}
export {recordsActivity};

// Keep both codecs on one store even when the browser blocks storage.
// This lets a learner open a file, work and download the changes in the
// same tab. The UI still warns that a reload will lose temporary records.
export function openLearnerBook (open, api) {
    const progress = api.progressBook(open);
    if (progress.persistent) return z80Book(open, progress);
    const data = new Map();
    const temporaryStore = {
        // A full but readable store may still contain earlier work.
        getItem (key) {
            if (!data.has(key)) {
                let raw;
                try { raw = open()?.getItem(key); } catch { /* No browser storage. */ }
                data.set(key, raw ?? null);
            }
            return data.get(key);
        },
        setItem: (key, value) => data.set(key, value),
        removeItem: key => data.set(key, null)
    };
    const temporary = () => temporaryStore;
    const volatile = {...api.progressBook(temporary), persistent: false};
    return {...z80Book(temporary, volatile), temporaryStore};
}
