// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import entries from '../../overlay/scratch-gui/src/lib/code-example-electron.js';
import {workshopTarget} from '../../overlay/scratch-gui/src/lib/basic-electron-live.js';
import {prepareStarter} from '../../overlay/scratch-gui/src/lib/basic-electron-starter-state.js';
import {createAssemblyInterpreter} from '../../packages/crisp-basic/src/assembler/interpreter.mjs';

const prefix = 'basic-electron6502-starter-';
export const lessons = entries.map(row => ({...row, id: 'basic-electron6502-' + row.id,
    source: row.source.trimEnd() + '\n'}));
export const lesson = name => lessons.find(row => row.id === prefix + name);
const options = {machine: 'electron', assembler: 'nmos6502'};

export const run = (name, input, seed, elapsedCs = 0) => {
    const {source} = lesson(name);
    const starter = prepareStarter(lessons, source, seed);
    const machine = createAssemblyInterpreter(starter.source, {...options, live: true, starterData: starter.starterData});
    machine.feed({input, elapsedCs});
    for (const event of machine.events) {
        if (event.kind === 'input' && event.mode === 'wait') machine.feed({elapsedCs: event.remainingCs});
        else assert.notEqual(event.kind, 'input', name);
    }
    const stop = {reason: 'end', live: true, ...machine.snapshot()};
    const state = starter.finish(stop);
    return {state, stop, next: workshopTarget(lessons, source, stop)};
};

export async function compiled (name, input, target, seed) {
    const {buildCrispBasicWasm} = await import('../../services/crispbasic-wasm/server.mjs');
    const {runCompiledWasmInWorker} = await import('../../packages/crisp-basic/src/compiled-wasm-session.mjs');
    const {source} = lesson(name);
    const starter = prepareStarter(lessons, source, {...seed, compiled: true});
    const bytes = await buildCrispBasicWasm({source: starter.source, target, assembler: options.assembler});
    const stop = await runCompiledWasmInWorker(bytes, {...options, input, starterData: starter.starterData,
        timeoutMs: 15000, onElectronStop: frame => {
            if (frame.reason === 'input' && frame.event.mode === 'wait') return {elapsedCs: frame.event.remainingCs};
            if (frame.reason === 'input') throw new Error('Incomplete input for ' + name);
            return {};
        }});
    assert.equal(stop.exitCode, 0);
    Object.assign(stop, {live: true, reason: 'end'});
    const state = starter.finish(stop);
    return {state, stop, next: workshopTarget(lessons, source, stop)};
}
