// SPDX-License-Identifier: BSD-3-Clause
// Independent hand-encoded WASM, including deliberately invalid host requests.
const uint = value => {
    const bytes = [];
    do { const byte = value & 127; value >>>= 7; bytes.push(byte | (value ? 128 : 0)); } while (value);
    return bytes;
};
const signed = value => {
    const bytes = [];
    for (;;) {
        const byte = value & 127; value >>= 7;
        const last = value === 0 && !(byte & 64) || value === -1 && Boolean(byte & 64);
        bytes.push(byte | (last ? 0 : 128));
        if (last) return bytes;
    }
};
const vector = values => [...uint(values.length), ...values.flat()];
const string = text => { const bytes = new TextEncoder().encode(text); return [...uint(bytes.length), ...bytes]; };
const section = (id, values) => [id, ...uint(values.length), ...values];
const constant = value => [0x41, ...signed(value)];
const call = (index, ...args) => [...args.flatMap(constant), 0x10, ...uint(index), 0x1a];
export const GRAPHICS_PREFIX = Uint8Array.of(0, 128, 255, 13, 10);

export function graphicsWasm({operation = 1, args = [320, -120], argsPointer = 32,
    argsCount = args.length, resultPointer = 96, resultCount = 1, requests = 1,
    wrongSignature = false, byteArguments = false} = {}) {
    const prefixPointer = Math.max(128, 32 + args.length * (byteArguments ? 1 : 4));
    const writtenPointer = prefixPointer + 24;
    const data = new Uint8Array(writtenPointer + 8), view = new DataView(data.buffer);
    const pages = Math.ceil(data.length / 65536);
    view.setUint32(0, prefixPointer, true); view.setUint32(4, GRAPHICS_PREFIX.length, true);
    view.setUint32(8, resultPointer, true); view.setUint32(12, Math.max(0, resultCount) * 4, true);
    if (byteArguments) data.set(args, 32);
    else args.forEach((value, index) => view.setInt32(32 + index * 4, value, true));
    data.set(GRAPHICS_PREFIX, prefixPointer);
    const body = [0, ...call(1, 1, 0, 1, writtenPointer)];
    for (let index = 0; index < requests; ++index)
        body.push(...call(0, operation, argsPointer, argsCount, resultPointer, resultCount),
            ...call(1, 1, 8, 1, writtenPointer));
    body.push(0x0b);
    return Uint8Array.from([
        0, 97, 115, 109, 1, 0, 0, 0,
        ...section(1, vector([
            [0x60, 5, 0x7f, 0x7f, 0x7f, 0x7f, 0x7f, 1, wrongSignature ? 0x7e : 0x7f],
            [0x60, 4, 0x7f, 0x7f, 0x7f, 0x7f, 1, 0x7f], [0x60, 0, 0]
        ])),
        ...section(2, vector([
            [...string('crispbasic_graphics'), ...string('request'), 0, 0],
            [...string('wasi_snapshot_preview1'), ...string('fd_write'), 0, 1]
        ])),
        ...section(3, [1, 2]), ...section(5, [1, 1, ...uint(pages), ...uint(pages)]),
        ...section(7, vector([[...string('memory'), 2, 0], [...string('_start'), 0, 2]])),
        ...section(10, [1, ...uint(body.length), ...body]),
        ...section(11, [1, 0, ...constant(0), 0x0b, ...uint(data.length), ...data])
    ]);
}
