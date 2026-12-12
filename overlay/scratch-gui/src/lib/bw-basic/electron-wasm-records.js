// SPDX-License-Identifier: BSD-3-Clause
import {learns, projects} from './z80-records.js';
import {decodeBbcNumber, trimProject, validProject} from './z80-projects.js';

// BBC INPUT# accepts legacy signed integers (exponent zero) and five-byte
// reals. PRINT# returns the latter even for integral values. Canonicalize
// exact signed integers so either machine can read the same saved project.
const word = 0x100000000;
const integer = value => Number.isInteger(value) && value >= -2147483648 && value <= 2147483647;
function writeNumber (bytes, value) {
    bytes.push(value & 255, value >>> 8 & 255, value >>> 16 & 255, value >>> 24, Math.floor(value / word));
}

export function encodeBbcIntegers (values) {
    const bytes = [];
    for (const value of values) {
        if (!integer(value)) throw Error('Invalid Electron integer');
        writeNumber(bytes, value >>> 0);
    }
    return Uint8Array.from(bytes);
}

function reader (bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length > 32768) throw Error('Invalid Electron file');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let position = 0;
    return {
        value (type) {
            if (type === 129) {
                const end = bytes.indexOf(13, position);
                if (end < 0 || end - position > 34) throw Error('Invalid Electron string');
                const text = String.fromCharCode(...bytes.subarray(position, end));
                position = end + 1;
                return text;
            }
            if (position + 5 > bytes.length) throw Error('Incomplete Electron number');
            const bits = view.getUint32(position, true) + bytes[position + 4] * word;
            position += 5;
            const value = decodeBbcNumber(bits);
            if (type === 5) return integer(value) ? value >>> 0 : bits;
            if (!integer(value)) throw Error('Invalid Electron integer');
            return value;
        },
        finish () {
            if (position !== bytes.length) throw Error('Unexpected Electron data');
        }
    };
}

export function decodeBbcIntegers (bytes, count) {
    const file = reader(bytes);
    if (bytes.length !== count * 5) throw Error('Incorrect Electron record length');
    return Array.from({length: count}, () => file.value(4));
}

function encodeProject (id, record) {
    if (!validProject(id, record)) throw Error('Invalid saved Electron project');
    const bytes = [];
    for (const {key, type, length} of projects[id].flat()) {
        const values = length === 1 ? [record[key]] : record[key];
        for (let i = 0; i < length; i++) {
            if (type === 129) {
                for (const char of values[i]) bytes.push(char.charCodeAt(0));
                bytes.push(13);
            } else {
                const value = values[i] ?? 0;
                writeNumber(bytes, type === 5 ? value : value >>> 0);
            }
        }
    }
    return Uint8Array.from(bytes);
}

function decodeProject (id, bytes) {
    const file = reader(bytes);
    const record = {};
    for (const {key, type, length} of projects[id].flat()) {
        record[key] = length === 1 ? file.value(type) : Array.from({length}, () => file.value(type));
    }
    file.finish();
    trimProject(id, record);
    if (!validProject(id, record)) throw Error('Invalid compiled Electron project');
    return record;
}

// One verified catalogue entry, one learner. The caller supplies the slot
// and commits a successful invocation only while that selection is current.
// The worker sees a private set of byte arrays, never localStorage or paths.
export function makeWasmRecords ({id, book, slot, rememberVisitors = false, today = new Date()}) {
    const workspace = {};
    const lesson = Object.hasOwn(learns, id);
    const project = Object.hasOwn(projects, id) && (id !== 'greeter' || rememberVisitors === true);
    if (!lesson && !project) return {workspace, commit: () => false};
    if (!book || !['1', '2', '3'].includes(slot)) throw Error('Invalid Electron learner');
    if (lesson) {
        const saved = book.progress.read(id, slot) || [];
        const header = [saved.length];
        if (id === 'keyboard') {
            const day = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000;
            header.push(day > 1 && day <= 999999 ? day : 1);
        }
        workspace['progress.in'] = encodeBbcIntegers([...header, ...saved]);
    }
    if (project) {
        const saved = book.read(id, slot);
        if (id === 'greeter') workspace['remember.in'] = encodeBbcIntegers([-1, saved ? -1 : 0]);
        if (saved) workspace['project.in'] = encodeProject(id, saved);
    }
    function commit (files) {
        const scores = lesson && Object.hasOwn(files, 'progress.out') ?
            decodeBbcIntegers(files['progress.out'], learns[id]) : null;
        const work = project && Object.hasOwn(files, 'project.out') ? decodeProject(id, files['project.out']) : null;
        // Validate the entire project before handing the counters to the
        // shared progress book, which checks lesson-specific bounds on write.
        if (scores) book.progress.write(id, slot, scores);
        const changed = work && book.write(id, slot, work);
        return Boolean(changed || scores);
    }
    return {workspace, commit};
}
