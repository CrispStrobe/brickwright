// SPDX-License-Identifier: BSD-3-Clause
import {validateAckEmImage} from '../ack-em22/runtime.mjs';

const isNode = typeof process !== 'undefined' && Boolean(process.versions?.node);
const port = isNode ? (await import('node:worker_threads')).parentPort : null;
const send = (message, transfer = []) => port ?
    port.postMessage(message, transfer) : globalThis.postMessage(message, transfer);
const readRuntime = async url => {
    if (url.protocol === 'file:' && isNode) return (await import('node:fs/promises')).readFile(url);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`ACK Circuit runtime HTTP ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
};

let started = false;
let waiting = null;
let sequence = 0;

async function execute (image, platform) {
    if (!['em22', 'em44'].includes(platform)) throw new Error('Unsupported ACK Circuit data model');
    validateAckEmImage(image, platform);
    const [{default: createModule}, wasmBinary] = await Promise.all([
        import('./stage-em-circuit.mjs'), readRuntime(new URL('./stage-em-circuit.wasm', import.meta.url))
    ]);
    const output = [];
    let request = null;
    let budgetReached = false;
    let exitStatus;
    const write = byte => {
        if (byte == null) return;
        if (output.length >= 65536) throw new Error('ACK Circuit output limit reached');
        output.push(byte & 255);
    };
    const module = await createModule({
        wasmBinary,
        noInitialRun: true,
        stdout: write,
        stderr: write,
        printErr: message => { for (const byte of new TextEncoder().encode(message + '\n')) write(byte); },
        onInstructionLimit: () => { budgetReached = true; },
        onExit: value => { exitStatus = value; },
        preRun: [instance => {
            for (const key of Object.keys(instance.ENV)) instance.ENV[key] = undefined;
            instance.FS.mkdir('/work');
            instance.FS.chdir('/work');
            instance.FS.writeFile('program.out', image);
            instance.FS.writeFile('/dev/bw-circuit', new Uint8Array());
            instance.circuitNode = instance.FS.lookupPath('/dev/bw-circuit').node;
        }],
        circuitWrite (bytes) {
            if (request || waiting) return false;
            request = bytes;
            return true;
        },
        circuitRead () {
            if (!request || waiting || sequence >= 8192) throw new Error('Invalid or excessive Circuit requests');
            const packet = request;
            request = null;
            return new Promise((resolve, reject) => {
                const id = ++sequence;
                waiting = {id, resolve, reject};
                send({type: 'request', id, packet}, [packet.buffer]);
            });
        }
    });
    let status;
    try {
        status = await module.ccall('em_circuit_run', 'number', ['number'], [5000000], {async: true});
    } catch (error) {
        if (error?.name !== 'ExitStatus' || !Number.isInteger(error.status)) throw error;
        status = error.status;
    }
    status = exitStatus ?? status;
    if (!Number.isInteger(status)) throw new Error('ACK Circuit interpreter returned no exit status');
    if (budgetReached) throw new Error('ACK Circuit instruction limit reached');
    if (request || waiting) throw new Error('ACK Circuit guest exited during a request');
    const bytes = Uint8Array.from(output);
    send({type: 'done', status, bytes}, [bytes.buffer]);
}

const receive = async message => {
    if (!started && message?.type === 'run') {
        started = true;
        try { await execute(message.image, message.platform); }
        catch (error) { send({type: 'error', message: error?.message || String(error)}); }
    } else if (waiting) {
        const {id, resolve, reject} = waiting;
        waiting = null;
        if (message?.type !== 'reply' || message.id !== id || !Number.isInteger(message.value) ||
            message.value < -32768 || message.value > 32767) reject(new Error('Invalid Circuit reply'));
        else resolve(message.value);
    }
};
if (port) port.on('message', receive);
else globalThis.addEventListener('message', event => receive(event.data));
