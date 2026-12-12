// SPDX-License-Identifier: BSD-3-Clause
import {checkpoint, transferFields} from './z80-checkpoint.js';

export const cpcLearners = ['piano', 'sketch', 'solver', 'patterns', 'turtle', 'keyboard', 'dodgems'];

// The CPC drawing arrays are in expansion bank 4. Unlike BBCZ80 DIM,
// the first index varies fastest. Swapping TURTLE pages toggles the
// offset of the active pair. Other arrays remain ordinary CALL fields.
const bankFields = {
    'sketchLines%': i => (i >> 3) + 512 * (i & 7),
    'memory%': i => Math.floor(i / 22) + 32 * (i % 22),
    'walkPaint%': i => 704 + Math.floor(i / 22) + 32 * (i % 22),
    'walkHistory%': i => 1408 + i,
    'turtleFrom%': (i, page) => page + i,
    'turtleTo%': (i, page) => page + 512 + i,
    'otherFrom%': (i, page) => 1024 - page + i,
    'otherTo%': (i, page) => 1536 - page + i
};

function cpcFields (ram, ix, fields, record, load) {
    const direct = fields.filter(({key}) => !Object.hasOwn(bankFields, key));
    if (direct.length) transferFields(ram.subarray(0, 0xab80), ix, direct, record, load);
    const bank = new DataView(ram.buffer, ram.byteOffset + 0x10000, 16384);
    for (const {key, length} of fields) {
        if (!Object.hasOwn(bankFields, key)) continue;
        const page = ram[0xafe4] | ram[0xafe5] << 8;
        if (key.endsWith('From%') || key.endsWith('To%')) {
            if (page !== 0 && page !== 1024) throw Error('Invalid CPC drawing page');
        }
        const offset = i => 4 * bankFields[key](i, page);
        if (load) record[key].forEach((value, i) => bank.setInt32(offset(i), value, true));
        else record[key] = Array.from({length}, (_, i) => bank.getInt32(offset(i), true));
    }
}

// One verified standalone program owns the session. No paths, source,
// ROM images or RAM snapshots enter the learner book. The monitor stops
// accepting requests as soon as the activity returns to direct mode.
export function cpcWork (id, learner) {
    if (!cpcLearners.includes(id)) throw Error('Unsupported CPC project');
    const service = checkpoint({...learner, id}, cpcFields);
    let active = true;
    const poll = (core, handle) => {
        if (core._bw_mem_read(handle, 0xafe3) !== 245) return;
        const start = core._bw_ram_ptr(handle);
        if (!start || core._bw_ram_size(handle) !== 0x20000) throw Error('Expected CPC 6128 RAM');
        const ram = core.HEAPU8.subarray(start, start + 0x20000);
        const op = ram[0xafe2];
        const ix = ram[0xafe0] | ram[0xafe1] << 8;
        ram[0xafe3] = 0;
        if (!active || !learner.current() || op === 0) {
            active = false;
            return;
        }
        if (ix !== 0x4100) throw Error('Unexpected CPC CALL table');
        service(op, ram, ix);
        // Both fields in the final SOLVER group are entirely banked.
        if (id === 'solver' && (op === 5 || op === 6)) service(op + 2, ram, ix);
    };
    return {poll, close: () => { active = false; }};
}
