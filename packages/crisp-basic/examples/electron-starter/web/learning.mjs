// SPDX-License-Identifier: BSD-3-Clause
// Only numeric teaching counters cross a worker boundary. No input history,
// names, replies or custom exercise text. EN and DE share the same slots.
// KEYBOARD keeps the original 328 counters, then up to 80 due dates,
// 9 finger triples and 28 daily summaries of 5 numbers each, six gaps and a goal.
const lengths = {keyboard:582, greeter:8, rivergame:8};
export const teaches = id => Object.hasOwn(lengths, id);

export function validProgress(id, values) {
    if (!teaches(id) || !Array.isArray(values)) return false;
    // Older books are extended on the next save. Do not invent earlier days.
    if (values.length !== lengths[id] && !(id === 'keyboard' && [328,575].includes(values.length))) return false;
    return Array.from(values).every((v, i) => {
        if (!Number.isSafeInteger(v) || v < 0) return false;
        if (id === 'rivergame' && i === 7) return v <= 31;
        if (id !== 'keyboard') return v <= 9999;
        if (i === 6) return v < 10;
        if (i === 7) return v < 3;
        if (i === 581) return v >= 1 && v <= 20;
        if (i >= 575) return v >= 1 && v <= 60 && (i === 575 || v >= values[i-1]);
        if (i >= 435 && i % 5 === 0) {
            if (v > 999999) return false;
            if (v && i > 435 && values[i-5] <= v) return false;
            return v > 0 || !values.slice(i+1,i+5).some(Boolean);
        }
        if (i >= 408) return v <= 99999999;
        if (i >= 328) return v === 0 || (v >= 11 && v <= 10000596 && v % 10 >= 1 && v % 10 <= 6);
        if (i >= 8 && i % 4 === 2) return v <= 6000;
        if (i >= 8 && i % 4 === 3) return v <= 12;
        return v <= 99999999;
    });
}

// One cumulative row per local date, including partial lessons. Always use
// the latest version of a day, never sum repeated snapshots of it.
function calendar(values, saved) {
    if (!values?.[435]) return [];
    const days = new Map();
    const latest = values[435];
    const keep = row => {
        if (Array.isArray(row) && row.length === 5 && row.every(n => Number.isSafeInteger(n) && n >= 0 && n <= 99999999) &&
            row[0] > 0 && row[0] <= latest && latest - row[0] < 730) days.set(row[0],row);
    };
    if (Array.isArray(saved) && saved.length <= 730) saved.forEach(keep);
    for (let i = 435; i < 575 && values[i]; i += 5) keep(values.slice(i,i+5));
    return [...days.values()].sort((a,b) => b[0]-a[0]);
}

export function progressBook(open) {
    const memory = new Map();
    let store;
    try {
        store = open();
        store.setItem('crisp-starter-probe', '1');
        store.removeItem('crisp-starter-probe');
    } catch { store = null; }
    const key = (id, slot) => 'crisp-starter-v1-' + slot + '-' + id;
    function history(slot, values) {
        const k = key('keyboard',slot) + '-days';
        if (store) {
            let raw;
            try { raw = store.getItem(k); } catch { store = null; }
            if (store) {
                try { memory.set(k,raw && raw.length <= 35000 && JSON.parse(raw)); }
                catch { memory.delete(k); }
            }
        }
        return calendar(values,memory.get(k));
    }
    return {
        days(slot) { return history(slot,this.read('keyboard',slot)); },
        get persistent() { return !!store; },
        read(id, slot) {
            const k = key(id, slot);
            if (store) {
                let raw;
                try { raw = store.getItem(k); } catch { store = null; }
                if (store) {
                    try {
                        const values = raw && raw.length <= lengths[id] * 9 + 1 && JSON.parse(raw);
                        if (validProgress(id, values)) memory.set(k, values);
                        else memory.delete(k);
                    } catch { memory.delete(k); }
                }
            }
            return memory.get(k);
        },
        write(id, slot, values) {
            if (values && !validProgress(id, values)) throw Error('Invalid lesson record');
            const k = key(id, slot);
            const days = id === 'keyboard' ? history(slot,values) : null;
            if (days) memory.set(k + '-days',days);
            if (values) memory.set(k, values.slice());
            else memory.delete(k);
            if (store) {
                try {
                    if (values) store.setItem(k, JSON.stringify(values));
                    else store.removeItem(k);
                    // An in-program reset also discards the long history.
                    if (days?.length) store.setItem(k + '-days',JSON.stringify(days));
                    else if (days) store.removeItem(k + '-days');
                } catch { store = null; }
            }
        }
    };
}

// Keep the two hooks on single lines to preserve error locations. Appended
// statements come from validated small integers and fixed templates only.
export function learningSource(source, id, values, today = new Date()) {
    if (!teaches(id) || !source.includes('REM LEARN LOAD') || !source.includes('REM LEARN SAVE')) {
        throw Error('Missing lesson hooks');
    }
    const restore = [];
    if (id === 'keyboard') {
        // Count local calendar days, including 23- and 25-hour days. The
        // activity clock is user-settable and unrelated to revision dates.
        const day = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000;
        if (Number.isSafeInteger(day) && day > 1 && day <= 999999) restore.push('practiceDay%=' + day);
    }
    if (validProgress(id, values)) values.forEach((v, i) => {
        if (v) restore.push('learn%(' + i + ')=' + v);
    });
    return source.replace('REM LEARN LOAD', 'PROCwebLoad').replace('REM LEARN SAVE', 'PROCwebRecord') + `
DEF PROCwebLoad
${restore.join('\n')}
ENDPROC
DEF PROCwebRecord
LOCAL webIndex%,webCount%
VDU 1,211,1,76
FOR webIndex%=0 TO ${lengths[id]-1}
  webCount%=learn%(webIndex%)
  VDU 1,webCount% AND 255,1,(webCount% DIV 256) AND 255,1,(webCount% DIV 65536) AND 255,1,webCount% DIV 16777216
NEXT
ENDPROC
`;
}

// One complete, validated record per checkpoint. The launcher's seven-byte
// trailer begins with action 3 and cannot start a record. Ignore partial data
// on cancellation rather than overwriting the previous lesson.
export function receiveProgress(id, commit, other = () => {}) {
    if (!teaches(id)) throw Error('Unknown lesson');
    const bytes = new Uint8Array(4 * lengths[id]);
    const view = new DataView(bytes.buffer);
    let offset = -2;
    return byte => {
        if (offset === -2) {
            if (byte === 211) offset++;
            else other(byte);
            return;
        }
        if (offset === -1) { offset = byte === 76 ? 0 : -2; return; }
        bytes[offset++] = byte;
        if (offset !== bytes.length) return;
        offset = -2;
        const values = Array.from({length:lengths[id]}, (_, i) => view.getUint32(i * 4, true));
        if (validProgress(id, values)) commit(values);
    };
}
