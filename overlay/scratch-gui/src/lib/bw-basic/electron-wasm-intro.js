// SPDX-License-Identifier: BSD-3-Clause
import {menuActivities, nextActivity} from './live-electron-activities.js';
import {decodeBbcIntegers, encodeBbcIntegers} from './electron-wasm-records.js';

const clock = 0x434c4b;
const day = 8640000; // centiseconds
const launch = 0x454c53;
const languageChange = 0x454c54;

// Every worker starts with TIME=0. Rebase W/X to its local ticks, including
// partial seconds. The original host epoch survives visits, downloads and
// language changes, so successive handoffs do not accumulate rounding errors.
export function menuWorkspace ({values, epoch}, now = performance.now()) {
    if (!values) return {};
    const registers = values.slice();
    if (registers[3] === clock) {
        const ticks = Math.floor((now - epoch) / 10) % day;
        registers[4] = -(ticks % 100);
        registers[5] = Math.floor(ticks / 100);
    }
    return {'menu.in': encodeBbcIntegers(registers)};
}

// CLOCK's X (seconds) advances along with W (last whole-second tick).
// X*100-W therefore changes only when someone actually sets the clock.
const origin = values => (values[5] * 100 - values[4] + day) % day;

function readHandoff (activity, workspace, now) {
    const values = decodeBbcIntegers(workspace['menu.out'], 9);
    const elapsed = values.pop();
    const [visits, stop, selection, clockFlag, tick, seconds, screen, cookie] = values;
    if (visits < 0 || visits >= (1 << menuActivities.length) || stop < 0 || stop > 18 ||
        !menuActivities[selection] || (clockFlag !== 0 && clockFlag !== clock) ||
        elapsed < 0 || tick < -99 || tick > elapsed || seconds < 0 || seconds >= 86400 ||
        (cookie === languageChange ? screen < -3 || screen > 18 : screen < 0 || screen > 1)) {
        throw new Error('Invalid Electron menu registers');
    }
    if (activity.id === 'clock' && [0, 1, 2, 6, 7].some(i => values[i] !== activity.values[i])) {
        throw new Error('CLOCK cannot change Electron menu selection');
    }
    let epoch = activity.epoch;
    if (clockFlag === clock) {
        const previous = activity.values && decodeBbcIntegers(workspace['menu.in'], 8);
        if (!previous || previous[3] !== clock || origin(previous) !== origin(values)) {
            epoch = now - (seconds * 100 + elapsed - tick) * 10;
        }
    }
    return {values, epoch};
}

// Called only for successful catalogue runs. A standalone child never starts
// a tour. Reuse the Z80 fixed index rather than trusting any BASIC filename.
export function nextMenuActivity (activity, workspace, now = performance.now()) {
    const {id} = activity;
    if (id === 'intro') {
        if (!workspace['menu.out']) return null;
    } else {
        if (!activity.values) return null;
        if (activity.values[7] !== launch || menuActivities[activity.values[2]] !== id) {
            throw new Error('Invalid Electron activity return');
        }
    }
    const {values, epoch} = id === 'intro' || id === 'clock' ? readHandoff(activity, workspace, now) : activity;
    const next = nextActivity(activity, values);
    return {id: next.id, language: next.language, values, epoch};
}
