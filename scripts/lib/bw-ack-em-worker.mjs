// SPDX-License-Identifier: BSD-3-Clause
import {readFile} from 'node:fs/promises';
import {parentPort, workerData} from 'node:worker_threads';
import createModule from '../../overlay/scratch-gui/static/ack-em22/stage-em-int.mjs';
import {executeAckEm} from '../../overlay/scratch-gui/static/ack-em22/runtime.mjs';

const {image, platform} = workerData;
const wasm = new URL('../../overlay/scratch-gui/static/ack-em22/stage-em-int.wasm', import.meta.url);
const output = bytes => parentPort.postMessage({output: bytes}, [bytes.buffer]);
const fail = error => parentPort.postMessage({error: error.message});
try {
    const status = await executeAckEm(createModule, await readFile(wasm), image, platform, output, fail);
    parentPort.postMessage({status});
} catch (error) {
    fail(error);
}
