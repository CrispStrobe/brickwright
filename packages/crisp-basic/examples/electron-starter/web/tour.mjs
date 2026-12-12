// SPDX-License-Identifier: BSD-3-Clause
// The native launcher shares S%..Z% through binary CHAIN. A browser worker
// only runs one listing. Let the same BASIC menu decide where to go, then
// carry its small numeric state across the boundary, without file access.
const day = 8640000; // centiseconds
const jump = 'CHAIN @dir$+"menu/"+menuPrefix$+name$+".bbc"';
const language = 'CHAIN @dir$+menuOther$';
const entry = /^PROCmain\r?\nEND$/m;

// VDU 1 sends the next byte to the printer only. Seven byte pairs at the
// end of a successful run convey the action, selection, stop, screen and
// clock. No matching is done on translated text or other drawing commands.
const adapter = `
DEF PROCwebReturn(action%)
LOCAL stamp%
stamp%=8640000
IF V%=&434C4B stamp%=(X%*100+(TIME-W%)) MOD 8640000
VDU 1,action%,1,U%,1,T%,1,Y%+3,1,stamp% AND 255,1,(stamp% DIV 256) AND 255,1,stamp% DIV 65536
END
ENDPROC
`;

export function prepareTour(english, programs) {
    const slots = [];
    for (const [, index, name] of english.matchAll(/^menuNames\$\((\d+)\)="([a-z]+)"/gm)) slots[+index] = name;
    if (slots.length !== programs.length || new Set(slots).size !== slots.length ||
        programs.some(({id}) => !slots.includes(id)) || !english.includes(jump) || !english.includes(language)) {
        throw Error('INTRO menu and activity index disagree');
    }
    return slots;
}

export function openTour(page, visits, slots, clock = null) {
    // These are the same resume codes INTRO uses on a language switch.
    const screens = {intro: -1, tape: -2, sideB: 9, book: -3};
    if (!Object.hasOwn(screens, page)) throw Error('Unknown tour');
    const mask = slots.reduce((m, id, i) => visits.has(id) ? m | (1 << i) : m, 0);
    return {id: 'intro', screen: screens[page], index: 0, stop: 0, resume: true, mask, clock};
}

export function tourSource(source, state, now = performance.now()) {
    if (!entry.test(source)) throw Error('Missing starter program entry');
    const {id, index, stop, mask, screen, clock, resume} = state;
    const launch = ['S%=' + mask, 'T%=' + stop, 'U%=' + index, 'Y%=' + screen,
        'Z%=' + (resume ? '&454C54' : '&454C53')];
    if (clock) {
        const stamp = clockValue(clock, now);
        launch.push('V%=&434C4B', 'X%=' + Math.floor(stamp / 100), 'W%=TIME-' + (stamp % 100));
    }
    if (id === 'intro') {
        if (!source.includes(jump) || !source.includes(language)) throw Error('Missing INTRO destination');
        source = source.replace(jump, 'PROCwebReturn(1)').replace(language, 'PROCwebReturn(2)');
    }
    const end = id === 'intro' ? 'END' : 'PROCwebReturn(3)';
    return source.replace(entry, launch.join(':') + ':PROCmain\n' + end) + '\n' + adapter;
}

export function clockValue(clock, now = performance.now()) {
    return (clock.stamp + Math.max(0, Math.floor((now - clock.at) / 10))) % day;
}

export function nextStop(state, slots, output, now = performance.now()) {
    const tail = output.slice(-14);
    const menu = state.id === 'intro';
    if (tail.length !== 14 || tail.some((v, i) => i % 2 === 0 && v !== 1)) {
        if (menu) return null; // Q at the welcome screen or menu
        throw Error('Missing return to INTRO');
    }
    const [, action,, index,, stop,, page,, lo,, mid,, hi] = tail;
    const stamp = lo + mid * 256 + hi * 65536;
    const id = action === 1 ? slots[index] : 'intro';
    if (!(menu ? [1, 2] : [3]).includes(action) || !slots[index] || stop > 18 || page > 21 ||
        stamp > day || (action === 1 && id === 'intro') || (!menu && state.id !== slots[index])) {
        throw Error('Invalid INTRO destination');
    }
    const mask = menu ? state.mask : state.mask | (1 << index);
    return {id, mask, stop, index, screen: page - 3, resume: action === 2,
        clock: stamp === day ? null : {stamp, at: now}};
}
