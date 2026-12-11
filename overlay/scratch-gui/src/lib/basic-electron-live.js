// SPDX-License-Identifier: BSD-3-Clause
// Keep keyboard events local to the focused Electron display. A short tap
// still reaches one matrix scan when down and up occur between worker replies.
import {electronKey} from '../../../../packages/crisp-basic/src/assembler/electron-keys.mjs';
import {createElectronAudio} from '../../../../packages/crisp-basic/src/assembler/electron-audio.mjs';

export const createLiveDisplay = (publish, audio = createElectronAudio()) => {
    let held = [], pending = '', running = false, wake, timer;
    const down = new Map(), taps = new Set();
    const release = () => {
        down.clear();
        taps.clear();
    };
    const pause = () => {
        running = false;
        clearTimeout(timer);
        wake?.();
        release();
        pending = '';
        audio.stop();
    };
    const key = (event, pressed) => {
        // Leave Tab available for keyboard navigation to Pause and Stop.
        if (!running || event.key === 'Tab') return;
        // React 16 does not copy KeyboardEvent.code. A with Shift held
        // can produce a lowercase keyup when Shift is released first.
        const physical = event.nativeEvent || event;
        const id = physical.code || physical.key;
        if (!pressed) down.delete(id);
        const stroke = electronKey(physical);
        if (!stroke) return;
        event.preventDefault();
        event.stopPropagation();
        if (pressed) {
            if (stroke.input && pending.length < 1024) pending += stroke.input;
            if (stroke.code !== undefined) {
                down.set(id, stroke.code);
                taps.add(stroke.code);
            }
        }
    };
    return {
        key, release, pause,
        sendTab () {
            if (running && pending.length < 1024) pending += '\t';
        },
        start (frame, keys) {
            release();
            pending = '';
            running = true;
            held = keys;
            return audio.start(frame);
        },
        async play (session, stops, current) {
            let last = performance.now(), stop;
            try {
                do {
                    const now = performance.now();
                    // Carry the fractional centisecond into the next slice.
                    const cs = Math.floor((now - last) / 10);
                    last += cs * 10;
                    const keys = [...new Set([...held, ...down.values(), ...taps])];
                    const input = pending;
                    taps.clear();
                    pending = '';
                    stop = await session.resume('continue', {...stops, keys, input, elapsedCs: Math.min(cs, 10)});
                    if (!current() || !running || !['slice', 'input'].includes(stop.reason)) break;
                    audio.update(stop.electron);
                    publish(stop);
                    if (!running) break;
                    await new Promise(resolve => {
                        wake = resolve;
                        timer = setTimeout(resolve, Math.max(0, 20 - (performance.now() - now)));
                    });
                    wake = null;
                } while (running && current());
                if (running && current() && stop.reason === 'end') {
                    audio.finish(stop.electron);
                    running = false;
                }
                return stop;
            } finally {
                if (running) pause();
            }
        }
    };
};

// Only offer assembled instructions with a single literal immediate byte.
// The worker validates the complete source and verifies live memory.
export const literalOperands = (source, listing) => {
    const records = source.split('\n');
    const fields = [];
    for (const line of new Set(listing.map(row => row.line))) {
        const record = records[line - 1];
        const match = /^\s*(?:\d+\s*)?(?:\.\w+\s+)?([a-z]{3})\s*#\s*(&[0-9a-f]+|\d+)\s*(?:;.*)?$/i.exec(record);
        if (!match) continue;
        const [, opcode, value] = match;
        const offset = record.indexOf(value, record.indexOf('#') + 1);
        fields.push({line, opcode, value, replace: literal => {
            const edited = records.slice();
            edited[line - 1] = record.slice(0, offset) + literal + record.slice(offset + value.length);
            return edited.join('\n');
        }});
    }
    return fields;
};

const prefix = 'basic-electron6502-starter-';
const edition = (lessons, source) => {
    const selected = lessons?.find(row => row.id.startsWith(prefix) && row.source === source);
    return selected?.id.slice(prefix.length).split('-') || [];
};

// Menu order in INTRO. BYE counts the seventeen activities once each,
// regardless of language. Expanded INTRO also receives the mask on return.
export const visitWorkshop = (lessons, source, visited) => {
    const [name, , expanded] = edition(lessons, source);
    const index = ['clock', 'sketch', 'piano', 'marslander', 'keyboard', 'dodgems', 'biorhythms', 'gomoku', 'message',
        'patterns', 'bugzap', 'island', 'planets', 'greeter', 'rivergame', 'turtle', 'solver'].indexOf(name);
    return {visited: index < 0 ? visited : visited | (1 << index), ...((name === 'bye' || (expanded && name === 'intro' && visited)) && {starterVisits: visited})};
};

// Match only the original gallery source. A name read from a BASIC variable
// can never name a file, supply source, or replace an edited draft.
export const workshopTarget = (lessons, source, snapshot) => {
    if (!lessons || !source || !snapshot?.live || snapshot.reason !== 'end') return null;
    const [name, initial, expanded] = edition(lessons, source);
    const lang = expanded && name === 'intro' ? (snapshot.variables['lang%'] === 1 ? 'de' : 'en') : initial;
    if (!name) return null;
    const id = name === 'intro' ? snapshot.variables['starter$'] : 'intro';
    if (typeof id !== 'string' || !/^[a-z]+$/.test(id) || name === id) return null;
    return lessons.find(row => row.id === prefix + id + '-' + lang + (expanded ? '-expanded' : '')) || null;
};
