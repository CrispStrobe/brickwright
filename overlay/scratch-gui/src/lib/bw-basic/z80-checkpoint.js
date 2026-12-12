// SPDX-License-Identifier: BSD-3-Clause
import {field, learns, projects} from './z80-records.js';
import {trimProject} from './z80-projects.js';

// The service is installed explicitly for one unmodified lesson. Inspect
// only its declared CALL arguments. Both ends of every array must agree
// with the reviewed dimensions, even when the stored prefix is short.
export function transferFields (mem, ix, fields, record, load) {
    const view = new DataView(mem.buffer, mem.byteOffset, mem.byteLength);
    const size = fields.reduce((n, f) => n + f.args.length, 0);
    if (mem[ix] !== size || ix + 1 + 3 * size > mem.length) throw Error('Invalid Electron CALL');
    let cursor = ix + 1;
    function address (type) {
        if (mem[cursor] !== type) throw Error('Unexpected Electron field type');
        const addr = view.getUint16(cursor + 1, true);
        cursor += 3;
        if (addr < 0x4c00 || addr + (type === 5 ? 5 : 4) > mem.length) throw Error('Invalid Electron field');
        return addr;
    }
    function value (addr, type, item) {
        if (type === 129) {
            // Z80 string descriptor = length, allocated bytes, pointer.
            // BASIC has already reserved the destination with STRING$.
            const ptr = view.getUint16(addr + 2, true);
            const n = load ? item.length : mem[addr];
            if (n > mem[addr + 1] || (n && ptr < 0x4c00) || ptr + n > mem.length) throw Error('Invalid visitor field');
            if (!load) return String.fromCharCode(...mem.subarray(ptr, ptr + n));
            for (let i = 0; i < n; i++) mem[ptr + i] = item.charCodeAt(i);
            mem[addr] = n;
        } else if (load) {
            view.setInt32(addr, item, true);
            if (type === 5) mem[addr + 4] = Math.floor(item / 0x100000000);
        } else if (type === 5) {
            return view.getUint32(addr, true) + 0x100000000 * mem[addr + 4];
        } else return view.getInt32(addr, true);
    }
    for (const {key, type, length} of fields) {
        const first = address(type);
        const width = type === 5 ? 5 : 4;
        if (length > 1 && address(type) !== first + (length - 1) * width) throw Error('Unexpected Electron array size');
        if (load) {
            const items = length === 1 ? [record[key]] : record[key];
            if (items.length > length) throw Error('Electron record too long');
            items.forEach((item, i) => value(first + i * width, type, item));
        } else {
            record[key] = length === 1 ? value(first, type) :
                Array.from({length}, (_, i) => value(first + i * width, type));
        }
    }
}

export function checkpoint ({book, id, slot, remember = false, changed, current, today = new Date()}, transfer = transferFields) {
    if (!book || !/^[123]$/.test(slot)) throw Error('Invalid Electron learner');
    const groups = Object.hasOwn(projects, id) && projects[id];
    const allowed = groups && (id !== 'greeter' || remember);
    const saved = allowed && book.read(id, slot);
    const counters = Object.hasOwn(learns, id) && field('learn%(' + (learns[id] - 1) + ')');
    let pending;
    let next = 0;
    return (op, mem, ix) => {
        if (current && !current()) return;
        if (op === 9 && id === 'greeter') {
            transfer(mem, ix, [field('liveBook%'), field('liveLoad%')],
                {'liveBook%': remember ? -1 : 0, 'liveLoad%': saved ? -1 : 0}, true);
        } else if ((op === 1 || op === 2) && counters) {
            if (op === 1) {
                const fields = [counters];
                const record = {'learn%': book.progress.read(id, slot) || []};
                if (id === 'keyboard') {
                    const day = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000;
                    record['practiceDay%'] = day > 1 && day <= 999999 ? day : 1;
                    fields.push(field('practiceDay%'));
                }
                transfer(mem, ix, fields, record, true);
            } else {
                const record = {};
                transfer(mem, ix, [counters], record, false);
                book.progress.write(id, slot, record['learn%']);
                changed?.();
            }
        } else if (allowed && op >= 3 && op < 3 + 2 * groups.length) {
            const index = Math.floor((op - 3) / 2);
            if (op % 2) {
                if (saved) transfer(mem, ix, groups[index], saved, true);
                return;
            }
            if (index === 0) {
                pending = {};
                next = 0;
            }
            if (!pending || index !== next) throw Error('Incomplete Electron project');
            transfer(mem, ix, groups[index], pending, false);
            if (++next === groups.length) {
                trimProject(id, pending);
                if (book.write(id, slot, pending)) changed?.();
                pending = null;
            }
        }
    };
}
