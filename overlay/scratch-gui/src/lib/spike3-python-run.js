// SPDX-License-Identifier: BSD-3-Clause
/**
 * Run LEGO SPIKE App 3 Python on the virtual SPIKE hub — by NOT running Python.
 *
 * A SPIKE 3 program is read into SPIKE blocks by the vendored reader
 * (sb3-creator-spike3.js, reached through sb3-creator-python.js), and the
 * blocks run in the Scratch VM through the shipping spikeprime extension, over
 * Web Bluetooth, to the virtual hub. That hub is the one the arena, the word
 * blocks and the SPIKE panel all see, so there is one world, not two.
 *
 * This module is the small browser half: detect a SPIKE 3 program, and once
 * the Code tab has loaded its blocks, connect the extension to the virtual hub
 * and press the green flag. print() is a `say` block; its text is handed to
 * the caller from the VM's SAY events.
 *
 * @module
 */

import {connectVirtualSpike} from './virtual-hub/connect-virtual-spike.js';
import {VmStepClock} from './spike-arena/arena-clock.js';

/**
 * The import lines that make a file SPIKE App 3 Python. The same expression as
 * the vendored reader's SPIKE3_IMPORT (sb3-creator-spike3.js), restated here so
 * deciding whether to SHOW the button does not pull the whole reader into the
 * Code tab's first chunk; test/spike3-python-import.test.mjs holds the two equal.
 */
export const SPIKE3_IMPORT = /^\s*(?:import\s+(?:runloop|motor_pair|motor|color_sensor|distance_sensor|force_sensor)\b|from\s+hub\s+import\b)/m;

export const isSpike3Program = source => SPIKE3_IMPORT.test(String(source || ''));

const CONNECT_WAIT_MS = 5000;
const pendingConnections = new WeakMap();

/**
 * Connect the loaded spikeprime extension to the virtual hub and start the program.
 *
 * @param {object} vm the GUI's VM, with the program's blocks already loaded
 * @param {{onPrint?: function(string), window?: object, isCurrent?: function, onStopReady?: function}} [options]
 * @returns {Promise<{ok: true, stop: function} | {ok: false, reason: string, detail?: string}>}
 */
export async function runSpike3OnVirtualHub (vm, options = {}) {
    const win = options.window || (typeof window === 'undefined' ? globalThis : window);
    const current = options.isCurrent || (() => true);
    const cancelled = {ok: false, reason: 'cancelled'};
    if (!current()) return cancelled;
    const pane = win.__bwSpikeArena?._pane;
    if (['program', 'nuttx'].includes(pane?.state.execution)) {
        try {
            let stop;
            const ownsPane = () => current() && !pane.disposed && win.__bwSpikeArena?._pane === pane;
            const started = await pane.startFirmware(null, {isCurrent: ownsPane, onCompleted: options.onCompleted, onStopReady: close => {
                stop = close;
                options.onStopReady?.(close);
            }});
            if (started === false || !ownsPane()) return cancelled;
            if (!pane.firmwareSession || !stop) return {ok: false, reason: 'firmware', detail: pane.state.message};
            return {ok: true, stop};
        } catch (error) { return {ok: false, reason: 'firmware', detail: error.message}; }
    }
    const virtualHub = win.__brickwrightVirtualSpike;
    if (!virtualHub || typeof virtualHub.enable !== 'function') return {ok: false, reason: 'no-hub'};
    const primitives = (vm && vm.runtime && vm.runtime._primitives) || {};
    const call = (op, args = {}) => {
        const fn = primitives[`spikeprime_${op}`];
        if (typeof fn !== 'function') throw new Error(`the spikeprime extension has no ${op} block loaded`);
        return fn(args, {runtime: vm.runtime, target: vm.runtime.getEditingTarget && vm.runtime.getEditingTarget()});
    };
    // The chooser is shared by Code runs in the same window. Let the old
    // connection release it before the replacement claims it.
    const previous = pendingConnections.get(win);
    const connecting = (async () => {
        if (previous) await previous.catch(() => {});
        if (!current()) return;
        // An explicit program Run releases the optional firmware demo first.
        if (virtualHub.hubState?.externalBackend) await virtualHub.hubState.externalBackend.cancel();
        if (!current()) return;
        virtualHub.enable(true);
        await connectVirtualSpike({host: win, hubState: virtualHub.hubState,
            connected: () => call('isConnected'), disconnect: () => call('disconnectHub'),
            timeoutMs: CONNECT_WAIT_MS,
            connect: async () => {
                if (!current()) throw new Error('SPIKE Code run superseded');
                call('setConnectionMode', {MODE: 'web-ble'});
                await call('connectHub');
            }});
    })();
    pendingConnections.set(win, connecting);
    try {
        await connecting;
    } catch (error) {
        return current() ? {ok: false, reason: 'no-connect', detail: error.message} : cancelled;
    } finally {
        if (pendingConnections.get(win) === connecting) pendingConnections.delete(win);
    }
    if (!current()) return cancelled;
    const onSay = (target, type, text) => {
        if (current() && text !== '') options.onPrint?.(text);
    };
    // While this run owns the console, print() is the console's: the stage's
    // speech-bubble renderer is detached for the run and put back on Stop. The
    // Code tab can hold the stage at zero size, where measuring a bubble throws
    // (Chromium: "getImageData ... source width is 0") — CI saw exactly that.
    const bubbles = typeof vm.runtime.listeners === 'function' ? vm.runtime.listeners('SAY') : [];
    for (const listener of bubbles) vm.runtime.removeListener('SAY', listener);
    vm.runtime.on('SAY', onSay);
    let stopped = false;
    // The Code tab can run without an arena pane. Spend VM steps on the same
    // hub in that case; an active arena already spends those steps itself, and
    // a Robot Lab scene on this hub owns its clock outright — its physics
    // measures the shafts (docs/ROBOT-LAB-ARCHITECTURE.md §3.5), so motors must
    // never advance here, not even while the Lab is paused.
    const hub = virtualHub.hubState;
    const clock = new VmStepClock();
    let timer = null;
    const stop = () => {
        if (stopped) return;
        stopped = true;
        if (timer !== null) clearInterval(timer);
        clock.uninstall();
        try {
            vm.stopAll();
            hub?.stopAll();
        } finally {
            vm.runtime.removeListener('SAY', onSay);
            for (const listener of bubbles) vm.runtime.on('SAY', listener);
        }
    };
    options.onStopReady?.(stop, true);
    try { vm.greenFlag(); }
    catch (error) { stop(); throw error; }
    if (stopped) return cancelled;
    const installed = hub && clock.install(vm.runtime);
    timer = installed ? setInterval(() => {
        const ms = clock.take();
        if (!ms || stopped || win.__bwSpikeArena?.status === 'running') return;
        if (win.__bwSimLab?.hubState === hub) return;
        const arena = win.__bwSpikeArena?.bridge;
        if (arena && win.__bwSpikeArena?._pane?.hubState === hub) arena.tick(ms);
        else { hub.stepMotors(ms); hub.changed(); }
    }, 20) : null;
    return {ok: true, stop};
}
