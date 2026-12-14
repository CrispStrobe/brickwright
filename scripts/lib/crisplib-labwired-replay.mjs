// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createDebugTarget} from 'bw-board/debug-target-factory.js';
import {labwiredFirmwareImage} from '../../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js';

const root = new URL('../../packages/scratch-gui/static/labwired/', import.meta.url);

export async function labwiredReplayFactory(bytes, chipKind, options = {}) {
    const {image} = labwiredFirmwareImage({bytes}, chipKind);
    const wasm = await import(new URL('labwired_wasm.js', root));
    wasm.initSync({module: await readFile(new URL('labwired_wasm_bg.wasm', root))});
    return async (board, pins, serial) => {
        const observed = Object.assign(Object.create(board), {
            ...pins,
            readPin: name => pins.readPin(name.toUpperCase()),
            setPin: (name, mode, high) => pins.setPin(name.toUpperCase(), mode, high)
        });
        const {target, adapter, refusals} = await createDebugTarget('labwired', {
            wasm, board: observed, firmware: image, chipKind, ...options
        });
        let halted;
        assert.deepEqual(refusals, []);
        target.onHalt(event => {halted = event.message ?? event.reason;});
        adapter.onSerial(byte => serial(byte, adapter.timeNs()));
        target.run();
        return {
            timeNs: adapter.timeNs,
            advanceNs: ns => {
                const state = target.runFor(ns);
                pins.advanceTo(adapter.timeNs());
                return state === 'halted' ? halted : undefined;
            },
            free: () => adapter.sim.free()
        };
    };
}
