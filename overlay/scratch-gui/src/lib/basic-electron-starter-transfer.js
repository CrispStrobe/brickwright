// SPDX-License-Identifier: BSD-3-Clause
// Only the fixed field names and bounds in these modules enter the BASIC
// listing. A learner's values travel separately, in the local worker.
import drawing from './basic-electron-starter-drawing.js';
import practice from './basic-electron-starter-practice.js';
import records from './basic-electron-starter-records.js';

export const activities = {...drawing, ...practice, ...records};
const length = field => field.shape.reduce((a, b) => a * b, 1);
const scale = type => type[2] ?? 1;
const fail = () => { throw new Error('Invalid Electron Starter activity transfer'); };

// A number describes a Latin-1 string limit. A tuple describes a numeric
// interval and, optionally, the number of fixed-point units per whole unit.
function check (type, value) {
    if (typeof type === 'number') {
        return typeof value === 'string' && value.length <= type && !/[^\x20-\x7e\xa0-\xff]/.test(value);
    }
    if (!Number.isFinite(value)) return false;
    const word = Math.round(value * scale(type));
    return value >= type[0] && value <= type[1] &&
        word >= -2147483648 && word <= 2147483647 && word / scale(type) === value;
}

export function validActivity (activity, data) {
    if (!data || typeof data !== 'object' || Array.isArray(data) ||
        Object.keys(data).length !== Object.keys(activity.fields).length) return false;
    for (const [key, field] of Object.entries(activity.fields)) {
        if (!Object.hasOwn(data, key)) return false;
        const value = data[key];
        if (!field.shape) {
            if (!check(field, value)) return false;
        } else {
            if (!Array.isArray(value) || value.length !== length(field)) return false;
            for (const entry of value) if (!check(field.type, entry)) return false;
        }
    }
    return !activity.valid || Boolean(activity.valid(data));
}

export function encodeActivity (activity, data) {
    if (!data) return Int32Array.of(0);
    const words = [1];
    function write (type, value) {
        if (typeof type === 'number') {
            words.push(value.length);
            for (const ch of value) words.push(ch.charCodeAt(0));
        } else words.push(Math.round(value * scale(type)));
    }
    for (const [key, field] of Object.entries(activity.fields)) {
        if (field.shape) for (const entry of data[key]) write(field.type, entry);
        else write(field, data[key]);
    }
    return Int32Array.from(words);
}

export function decodeActivity (activity, transfer, inputLength) {
    if (transfer?.index !== inputLength || !(transfer.output instanceof Int32Array)) fail();
    const {output} = transfer;
    let cursor = 0;
    const read = type => {
        if (cursor >= output.length) fail();
        const n = output[cursor++];
        if (typeof type !== 'number') return n / scale(type);
        if (n < 0 || n > type || cursor + n > output.length) fail();
        let value = '';
        for (let i = 0; i < n; i++) {
            const byte = output[cursor++];
            if (byte < 0 || byte > 255) fail();
            value += String.fromCharCode(byte);
        }
        return value;
    };
    const data = {};
    for (const [key, field] of Object.entries(activity.fields)) {
        data[key] = field.shape ? Array.from({length: length(field)}, () => read(field.type)) : read(field);
    }
    if (cursor !== output.length) fail();
    activity.clean?.(data);
    if (!validActivity(activity, data)) fail();
    return data;
}

// BASIC arrays use the last subscript as the inner loop. Always consume
// strings by length (including an empty one) without touching GET/INKEY.
function transferBody (activity, load) {
    const code = [];
    for (const [key, field] of Object.entries(activity.fields)) {
        const type = field.type ?? field;
        const indices = (field.shape ?? []).map((size, axis) => {
            const variable = axis ? 'elsJ%' : 'elsI%';
            code.push('FOR ' + variable + '=0 TO ' + (size - 1));
            return variable;
        });
        const ref = indices.length ? key + '(' + indices.join(',') + ')' : key;
        if (typeof type === 'number') {
            if (load) code.push(ref + '=""', 'elsN%=!&FC00', 'WHILE elsN%>0',
                ref + '+=CHR$(!&FC00)', 'elsN%-=1', 'ENDWHILE');
            else code.push('!&FC00=LEN(' + ref + ')', 'elsN%=1', 'WHILE elsN%<=LEN(' + ref + ')',
                '!&FC00=ASC(MID$(' + ref + ',elsN%,1))', 'elsN%+=1', 'ENDWHILE');
        } else if (load) {
            code.push(ref + '=!&FC00' + (scale(type) === 1 ? '' : '/' + scale(type)));
        } else {
            code.push('!&FC00=' + (scale(type) === 1 ? ref : 'INT(' + ref + '*' + scale(type) + '+0.5)'));
        }
        for (let i = 0; i < indices.length; i++) code.push('NEXT');
    }
    return code.join(':');
}

export function linkActivity (activity, source) {
    const lines = (activity.adapt ? activity.adapt(source) : source).split('\n');
    const init = lines.indexOf(activity.after);
    const end = lines.indexOf('END');
    const blank = lines.indexOf('', end + 1);
    if (init < 0 || end < 0 || blank < 0 || !lines[end - 1].endsWith('PROCmain')) fail();
    // The first blank after END is a definition site. Preserve every
    // physical line number, including the editable assembly instructions.
    lines[end - 1] = 'elsReady%=!&FC00:' + lines[end - 1];
    lines[end] = transferBody(activity, false) + ':END';
    lines[blank] = 'DEF PROCelsLoad:elsReady%=0:' + transferBody(activity, true) + ':ENDPROC';
    lines[init] += ':IF elsReady% THEN PROCelsLoad' + (activity.restored ? ':' + activity.restored : '');
    return lines.join('\n');
}
