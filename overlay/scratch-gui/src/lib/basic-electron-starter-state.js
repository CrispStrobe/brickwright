// SPDX-License-Identifier: BSD-3-Clause
// The Starter programs normally share S% through Z% across CHAIN. Each
// debugger run owns a fresh machine, so seed just the documented integers
// in the execution copy. Never resolve a file name or rewrite an editor draft.
const prefix = 'basic-electron6502-starter-';
const menu = ['clock', 'sketch', 'piano', 'marslander', 'keyboard', 'dodgems', 'biorhythms', 'gomoku',
    'message', 'patterns', 'bugzap', 'island', 'planets', 'greeter', 'rivergame', 'turtle', 'solver', 'intro', 'bye'];
const tourOrder = [17, 4, 1, 2, 5, 6, 0, 7, 8, 9, 3, 10, 11, 12, 18, 13, 14, 15, 16];
const dayCs = 8640000;
const integer = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

export const validStarterState = state => state === undefined || Boolean(state && typeof state === 'object' &&
    !Array.isArray(state) && Object.keys(state).length === (Object.hasOwn(state, 'dodgems') ? 4 : 3) &&
    (!Object.hasOwn(state, 'dodgems') || (Array.isArray(state.dodgems) && state.dodgems.length === 2 &&
        integer(state.dodgems[0], 0, 0x7fffffff) && integer(state.dodgems[1], 0, 0x7fffffff))) &&
    ['clockCs', 'tour', 'selection'].every(key => Object.hasOwn(state, key)) &&
    (state.clockCs === null || integer(state.clockCs, 0, dayCs - 1)) && integer(state.tour, 0, 18) &&
    integer(state.selection, 0, 18) && state.selection !== 17 &&
    (!state.tour || tourOrder[state.tour] === state.selection));

// Explicit restores may include immediate edits already made by the debugger.
// Compare the full gallery text, allowing just one-byte literal differences.
const matches = (original, text) => {
    if (original === text) return true;
    const lines = text.split('\n');
    const reference = original.split('\n');
    const literal = /^(\s*(?:\d+\s*)?(?:\.\w+\s+)?[A-Z]{3}\s*#\s*)(&[\da-fA-F]+|\d+)(\s*(?:;.*)?)$/;
    return lines.length === reference.length && lines.every((line, i) => {
        if (line === reference[i]) return true;
        const a = literal.exec(reference[i]), b = literal.exec(line);
        return a && b && a[1] === b[1] && a[3] === b[3] && Number(b[2].replace('&', '0x')) <= 255;
    });
};

// Four bytes of previously unused zero page hold an optional clock in
// centiseconds since midnight, plus one to distinguish midnight from unset.
// CLOCK keeps W% at the last whole second. Negative W% restores the fraction.
const saveClock = '!&7C=(X%*100+TIME-W%) MOD 8640000+1';
const seedClock = cs => cs === null ? '' : ':V%=&434C4B:X%=' + Math.floor(cs / 100) + ':W%=' + -(cs % 100);
const identity = source => source;

export function prepareStarter (lessons, source, {visits = 0, state, compiled = false, id} = {}) {
    if (!integer(visits, 0, 131071) || !validStarterState(state)) throw new Error('Invalid Electron Starter progress');
    const row = lessons?.find(item => item.id.startsWith(prefix) &&
        (id === undefined ? item.source === source : item.id === id && matches(item.source, source)));
    if (id !== undefined && !row) throw new Error('The Electron Starter checkpoint does not match this listing.');
    if (!row) return {source, adapt: identity, finish: () => state};

    const [name, language, edition] = row.id.slice(prefix.length).split('-');
    const expanded = edition === 'expanded';
    const clockCs = state?.clockCs ?? null;
    const returning = Boolean(visits || state);
    const records = state && Object.hasOwn(state, 'dodgems') ? [...state.dodgems] : null;
    const seed = 'Z%=&454C53:S%=' + visits;
    // Keep every physical line in place for breakpoints, mappings and edits.
    function adapt (text) {
        if (name === 'bye' && visits) return text.replace('\nPROCmain\n', '\n' + seed + ':PROCmain\n');
        if (!expanded) {
            // Teaching INTRO has BYE at index 17. A zero means quit.
            return name === 'intro' && compiled ?
                text.replace('starter$=names$(index%)', 'starter$=names$(index%):?&78=index%+1') : text;
        }
        if (name === 'clock') {
            return text.replace('\nPROCmain\n', '\nZ%=&454C53' + seedClock(clockCs) +
                ':PROCmain:IF V%=&434C4B THEN ' + saveClock + '\n');
        }
        if (name === 'dodgems') {
            // The lesson swaps best% and otherBest% on every change of course.
            // Keep both scores in street / ring order outside the fresh guest.
            return text.replace('speed%=5:best%=0', 'speed%=5:best%=' + (records?.[0] ?? 0))
                .replace('rings%=FALSE:otherBest%=0', 'rings%=FALSE:otherBest%=' + (records?.[1] ?? 0))
                .replace('\nPROCmain\n', '\nPROCmain:!&80=best%:!&84=otherBest%:?&88=rings%\n');
        }
        if (name !== 'intro') {
            // Several activities recognise a guided start (e.g. wide PIANO,
            // the MESSAGE tape lesson and the TURTLE grid).
            return state?.tour && menu[state.selection] === name ?
                text.replace('\nPROCmain\n', '\nZ%=&454C53:T%=' + state.tour + ':PROCmain\n') : text;
        }
        if (returning) {
            text = text.replace('starter$="":U%=-1', 'starter$="":' + seed +
                ':U%=' + (state?.selection ?? -1) + ':T%=' + (state?.tour ?? 0) + seedClock(clockCs));
        }
        // &78..&7A are the validated menu index plus one, language and tour
        // position. Capture them only when BASIC actually launches an item.
        return text.replace('starter$=menuNames$(index%)\nEND',
            'starter$=menuNames$(index%):?&78=index%+1:?&79=lang%:?&7A=T%\nEND')
            .replace('A%=U%+1:index%=USR(extra%) AND 255', '$&:IF V%=&434C4B THEN ' + saveClock)
            .replace('PRACTISE SETTING A CLOCK', 'SET THE COLLECTION CLOCK')
            .replace('DIE UHR STELLEN ÜBEN', 'UHR DER SAMMLUNG STELLEN')
            .replace('CLOCK starts with its own time.', 'CLOCK keeps time while you play.')
            .replace('CLOCK hat eine eigene Uhrzeit.', 'CLOCK läuft beim Spielen weiter.')
            .replace('Open CLOCK to try the same time', 'At stop six, check how much time')
            .replace('Öffne CLOCK und stelle die Zeit', 'Schau bei Halt sechs nach, wie viel')
            .replace('on a dial or a digital display.', 'has passed while you played.')
            .replace('auf dem Zifferblatt oder digital.', 'Zeit seit dem Start vergangen ist.');
    }

    function finish (snapshot) {
        if (snapshot.reason !== 'end') return state;
        const {memory, electron} = snapshot;
        let selection = menu.indexOf(name);
        let tour = selection === state?.selection ? state.tour : 0;
        if (name === 'intro') {
            selection = memory[0x78] - 1;
            if (!expanded && selection === 17) selection = 18;
            const launch = integer(selection, 0, 18) && selection !== 17;
            if (compiled) {
                snapshot.variables = {...snapshot.variables, 'starter$': launch ? menu[selection] : '',
                    'lang%': expanded ? Number(memory[0x79] === 1) : Number(language === 'de')};
            }
            if (!expanded) return state;
            if (!launch) return undefined;
            tour = memory[0x7a];
        }
        if (!expanded) return state;
        const elapsedCs = Math.floor(electron.cycles / 20000);
        let clock = clockCs === null ? null : (clockCs + elapsedCs) % dayCs;
        const view = new DataView(memory.buffer, memory.byteOffset, memory.byteLength);
        if (name === 'clock' || name === 'intro') {
            const value = view.getUint32(0x7c, true);
            if (value) clock = value - 1;
        }
        const next = {clockCs: clock, tour, selection};
        if (name === 'dodgems') {
            const scores = [view.getUint32(0x80, true), view.getUint32(0x84, true)];
            next.dodgems = memory[0x88] ? scores.reverse() : scores;
        } else if (records) next.dodgems = records;
        return validStarterState(next) ? next : undefined;
    }
    return {source: adapt(source), adapt, finish, id: row.id};
}
