// SPDX-License-Identifier: BSD-3-Clause
// Translate one named sequential data file per tape. Neither a BASIC
// program nor an INTRO tour is learner data. Never execute imported bytes.
import {archiveLimit, recordsPreview} from './electron-archive.js';
import {dataTape, readDataTape} from './uef.js';
import {formats} from './electron-tape-projects.js';

export const tapeProjects = Object.freeze(Object.keys(formats));
function check (condition) {
    if (!condition) throw Error('Invalid Electron project');
}

function checksum (bytes) {
    return bytes.subarray(0, -2).reduce((sum, byte) => (33 * sum + byte) & 65535, 0);
}

// The JSON plan already owns a validated snapshot. Use exactly one entry
// from that snapshot, even if the underlying learner changes in another tab.
export function tapeExport (plan, name, german = false) {
    check(tapeProjects.includes(name));
    const spec = formats[name];
    const {value} = JSON.parse(plan.encode([name])).records[0];
    const payload = spec.pack(value);
    const data = new Uint8Array(payload.length + 6);
    const view = new DataView(data.buffer);
    view.setUint16(0, spec.type, true);
    view.setUint16(2, payload.length, true);
    data.set(payload, 4);
    view.setUint16(data.length - 2, checksum(data), true);
    const bytes = dataTape(spec.id, data);
    return {bytes, filename: spec.id + '.uef', notice: spec.notice[german ? 1 : 0]};
}

// The same 256 KiB cap applies before and after decompression. Never use
// Response.arrayBuffer() on an unbounded stream from an uploaded archive.
async function expand (input) {
    const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : input;
    check(bytes instanceof Uint8Array && bytes.length <= archiveLimit);
    if (bytes[0] !== 31 || bytes[1] !== 139) return bytes;
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const out = new Uint8Array(archiveLimit);
    let size = 0;
    for (;;) {
        const {value, done} = await reader.read();
        if (done) return out.subarray(0, size);
        if (size + value.length > archiveLimit) {
            await reader.cancel();
            throw Error('Electron tape too large');
        }
        out.set(value, size);
        size += value.length;
    }
}

export async function decodeProjectTape (input) {
    const {name: label, data} = readDataTape(await expand(input));
    const name = tapeProjects.find(key => formats[key].id === label.toLowerCase());
    check(name && data.length > 6);
    const spec = formats[name];
    const view = new DataView(data.buffer, data.byteOffset, data.length);
    check(view.getUint16(0, true) === spec.type && view.getUint16(2, true) === data.length - 6 &&
        view.getUint16(data.length - 2, true) === checksum(data));
    const value = spec.unpack(data.subarray(4, -2));
    return {name, value, data};
}

export async function tapeImport (options, input, german = false) {
    const {name, value} = await decodeProjectTape(input);
    const spec = formats[name];
    const plan = recordsPreview(options, [{name, value}]);
    return {...plan, notice: plan.rows.length ? spec.notice[german ? 1 : 0] : ''};
}
