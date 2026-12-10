// SPDX-License-Identifier: BSD-3-Clause
// INTRO indexes this list with U%. The converter checks each position
// against the original menu. Only these names can ever become asset URLs.
export const menuActivities = Object.freeze([
    'clock', 'sketch', 'piano', 'marslander', 'keyboard', 'dodgems', 'biorhythms',
    'gomoku', 'message', 'patterns', 'bugzap', 'island', 'planets', 'greeter',
    'rivergame', 'turtle', 'solver', 'intro', 'bye'
]);
export const liveActivities = Object.freeze(['intro', ...menuActivities.filter(id => id !== 'intro')]);
export const menuService = 246;
const registers = ['S%', 'T%', 'U%', 'V%', 'W%', 'X%', 'Y%', 'Z%'];
export const menuCall = 'C%=' + menuService + ':CALL 5,' + registers.join(',') + ':END';

// S = visits, T = tour stop, U = selection, V/W/X = clock, Y = resume
// screen, Z = return/switch cookie. Only an INTRO run can start a chain.
export function nextActivity ({id, language}, values) {
    if (values?.length !== registers.length) throw new Error('Invalid Electron registers');
    const [, , selected, , , , , cookie] = values;
    const switching = cookie === 0x454c54;
    if (cookie !== 0x454c53 && !switching) throw new Error('Invalid Electron transition');
    const next = id === 'intro' && !switching ? menuActivities[selected] : 'intro';
    if (!next || (id === 'intro' && !switching && next === 'intro')) throw new Error('Invalid Electron selection');
    if (switching) language = language === 'de' ? 'en' : 'de';
    return {id: next, language, values, filename: (language === 'de' ? 'de-' : '') + next + '.bas'};
}

export function enterActivity (program, {values, id, language}) {
    const entry = /^(\d+ )PROCmain\r?\n(\d+ )END\r?$/m;
    if (!/^\d+ REM BW-LIVE\r?$/m.test(program) || !entry.test(program) ||
        (id === 'intro' && !program.includes('REM BW-INTRO ' + language))) {
        throw new Error('Invalid Electron listing for ' + id);
    }
    const restore = registers.map((name, i) => name + '=' + values[i]).join(':');
    return program.replace(entry, (_, start, end) =>
        start + restore + ':PROCmain\n' + end + (id === 'intro' ? 'END' : menuCall));
}
