// SPDX-License-Identifier: BSD-3-Clause
// Independent execution oracle: Node's engine, real WASI, explicit host events.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {WASI} from 'node:wasi';

const [filename, mode] = process.argv.slice(2);
const module = await WebAssembly.compile(await readFile(filename));
const wasi = new WASI({version: 'preview1', args: [], env: {}, preopens: {}, returnOnExit: true});
const events = [], modes = new Map(), latches = new Map();
let milliseconds = 0;
const operations = {
    pin_mode(pin, value) { modes.set(pin, value); },
    digital_write(pin, value) { assert.equal(modes.get(pin), 1); latches.set(pin, value); },
    digital_toggle(pin) { assert.equal(modes.get(pin), 1); latches.set(pin, 1 - (latches.get(pin) || 0)); },
    digital_read(pin) { return latches.get(pin) || 0; },
    delay(value) { milliseconds += value; },
    millis() { return milliseconds; }
};
const callbacks = {};
if (mode !== 'missing') for (const [name, fn] of Object.entries(operations)) callbacks[name] = (...args) => {
    events.push([name, ...args]); return fn(...args);
};
const instance = await WebAssembly.instantiate(module, {wasi_snapshot_preview1: wasi.wasiImport, crispbasic: callbacks});
assert.throws(() => instance.exports.memory.grow(1), RangeError);
const status = wasi.start(instance);
console.error(JSON.stringify({status, events, memoryBytes: instance.exports.memory.buffer.byteLength}));
process.exitCode = status;
