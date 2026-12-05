// SPDX-License-Identifier: BSD-3-Clause
import {Buffer} from 'node:buffer';
import {parentPort, workerData} from 'node:worker_threads';

const {compilerEntry, source, target} = workerData;
const {compileSource} = await import(compilerEntry);

try {
    const {c} = compileSource(source, {target, filename: 'main.bas'});
    if (typeof c !== 'string' || Buffer.byteLength(c) > 4 * 1024 * 1024) {
        throw new Error('Generated BASIC compiler C source exceeds the compiler output limit.');
    }
    parentPort.postMessage({c});
} catch (error) {
    parentPort.postMessage({error: error.message, line: error.line, column: error.column});
}
