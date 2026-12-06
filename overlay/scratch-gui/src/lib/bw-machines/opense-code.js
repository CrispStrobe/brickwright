// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from '../distribution-policy.js';

export const OPENSE_BASIC_PROFILE = 'opense-basic-48k';

export async function compileOpenSeBasic (source, signal) {
    signal?.throwIfAborted();
    if (!remoteToolchainsAllowed()) throw new Error('Remote toolchains are disabled in this build.');
    const worker = new Worker(new URL('../bw-lang/opense-tokenizer-worker.js', import.meta.url), {type: 'module'});
    let timer;
    let abort;
    try {
        return await new Promise((resolve, reject) => {
            abort = () => reject(signal.reason);
            signal?.addEventListener('abort', abort, {once: true});
            timer = setTimeout(() => reject(new Error('The OpenSE BASIC tokenizer timed out.')), 30000);
            worker.onmessage = ({data}) => {
                if (data.tape) resolve(data.tape);
                else reject(Object.assign(new Error(data.message), {line: data.line}));
            };
            worker.onerror = event => reject(new Error(event.message || 'The OpenSE BASIC tokenizer could not start.'));
            worker.postMessage({source});
        });
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
        worker.terminate();
    }
}

const loadKeys = [['l'], ['o'], ['a'], ['d'], ['space'], ['sym', 'p'], ['sym', 'p'], ['enter']];

export async function loadOpenSeTapeAtStartup (machine, signal) {
    const {zxScreenText} = await import('bw-board/zx-ula.js');
    const deadline = machine.tMs + 3000;
    while (!zxScreenText(machine.mem).some(line => line.includes('Nine Tiles Networks Ltd'))) {
        signal?.throwIfAborted();
        if (machine.tMs >= deadline) throw new Error('OpenSE BASIC did not reach its startup screen.');
        machine.advanceToMs(machine.tMs + 40);
    }
    try {
        for (const names of loadKeys) {
            signal?.throwIfAborted();
            machine.ula.setKeys(names);
            machine.advanceToMs(machine.tMs + 80);
            machine.ula.setKeys([]);
            machine.advanceToMs(machine.tMs + 80);
        }
    } finally {
        machine.ula.setKeys([]);
    }
    if (machine.tape?.pos !== 2) throw new Error('OpenSE BASIC could not load the generated tape.');
}
