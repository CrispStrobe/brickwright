// SPDX-License-Identifier: BSD-3-Clause
// Independent tiny WebAssembly programs, encoded directly from the core/WASI
// ABIs. These do not use CrispBASIC's compiler or host implementation.
const encoder = new TextEncoder();
const uint = value => {
    const bytes = [];
    do { const byte = value & 127; value >>>= 7; bytes.push(byte | (value ? 128 : 0)); } while (value);
    return bytes;
};
const signed = value => {
    const bytes = [];
    let remaining = value;
    while (true) {
        const byte = remaining & 127;
        remaining >>= 7;
        const last = remaining === 0 && !(byte & 64) || remaining === -1 && Boolean(byte & 64);
        bytes.push(byte | (last ? 0 : 128));
        if (last) return bytes;
    }
};
const string = value => { const bytes = encoder.encode(value); return [...uint(bytes.length), ...bytes]; };
const vector = values => [...uint(values.length), ...values.flat()];
const section = (id, values) => [id, ...uint(values.length), ...values];
const constant = value => [0x41, ...signed(value)];
const call = index => [0x10, ...uint(index)];
const funcType = (parameters, returns = []) => [0x60, ...vector(parameters), ...vector(returns)];

export const SESSION_BYTES = Uint8Array.from([0, 0x41, 0x80, 0xff, 13, 10]);
export const SESSION_WORKSPACE_FILE = 'docs/replay.bin';

/** echo, fresh-memory, output, trap-after-output, exit, loop, empty,
 * output-loop, stream-sequence, long-output, assembler, workspace or workspace-delete. */
export function compiledSessionFixture(kind = 'output') {
    const imports = [];
    const types = [funcType([])];
    const importFunction = (name, parameters, returns, module = 'wasi_snapshot_preview1') => {
        const type = types.length;
        types.push(funcType(parameters, returns));
        const index = imports.length;
        imports.push([...string(module), ...string(name), 0, ...uint(type)]);
        return index;
    };
    const data = new Uint8Array(80);
    const view = new DataView(data.buffer);
    view.setUint32(0, 64, true);
    let body = [];
    if (kind === 'loop') body = [0x03, 0x40, 0x0c, 0, 0x0b];
    else if (kind === 'assembler') {
        const alloc = importFunction('alloc', [0x7f], [0x7f], 'crispbasic_6502');
        // DIM code% 31 must begin at &2000 on every fresh run.
        body = [...constant(31), ...call(alloc), ...constant(0x2000), 0x47, // i32.ne
            0x04, 0x40, 0x00, 0x0b]; // if unequal, trap
    } else if (kind === 'workspace-delete') {
        const request = importFunction('request', [0x7f, 0x7f, 0x7f, 0x7f], [0x7f], 'crispbasic_file');
        const name = encoder.encode(SESSION_WORKSPACE_FILE);
        data.set(name);
        body = [
            ...constant(6), ...constant(0), ...constant(0), ...constant(name.length), ...call(request),
            0x04, 0x40, 0x00, 0x0b // A failed deletion traps.
        ];
    } else if (kind === 'workspace') {
        const request = importFunction('request', [0x7f, 0x7f, 0x7f, 0x7f], [0x7f], 'crispbasic_file');
        const name = encoder.encode(SESSION_WORKSPACE_FILE);
        data.set(name);
        data[64] = 0xff;
        const handle = [0x20, 0]; // local.get 0
        body = [
            // OPEN in update mode and keep its handle in local 0.
            ...constant(0), ...constant(2), ...constant(0), ...constant(name.length), ...call(request), 0x21, 0,
            // SEEK to the end, WRITE one byte and CLOSE.
            ...constant(4), ...handle, ...constant(0), ...constant(2), ...call(request), 0x1a,
            ...constant(3), ...handle, ...constant(64), ...constant(1), ...call(request), 0x1a,
            ...constant(1), ...handle, ...constant(0), ...constant(0), ...call(request), 0x1a
        ];
    } else if (kind !== 'empty') {
        let read;
        if (kind === 'echo') read = importFunction('fd_read', [0x7f, 0x7f, 0x7f, 0x7f], [0x7f]);
        const write = importFunction('fd_write', [0x7f, 0x7f, 0x7f, 0x7f], [0x7f]);
        if (kind === 'echo') {
            view.setUint32(4, 256, true);
            body.push(...constant(0), ...constant(0), ...constant(1), ...constant(32), ...call(read), 0x1a);
            body.push(...constant(4), ...constant(32), 0x28, 2, 0, 0x36, 2, 0);
        } else if (kind === 'fresh-memory') {
            view.setUint32(4, 1, true);
            body.push(...constant(64), ...constant(64), 0x2d, 0, 0, ...constant(1), 0x6a, 0x3a, 0, 0);
        } else {
            view.setUint32(4, SESSION_BYTES.length, true);
            data.set(SESSION_BYTES, 64);
        }
        body.push(...constant(1), ...constant(0), ...constant(1), ...constant(36), ...call(write), 0x1a);
        if (kind === 'stream-sequence') {
            // Separate fd_write calls, with mixed descriptors, establish the
            // observable ordering of asynchronous output consumers.
            body.push(...constant(2), ...constant(0), ...constant(1), ...constant(36), ...call(write), 0x1a);
            body.push(...constant(1), ...constant(0), ...constant(1), ...constant(36), ...call(write), 0x1a);
        }
        if (kind === 'output-loop') body.push(0x03, 0x40, 0x0c, 0, 0x0b);
        if (kind === 'trap-after-output') body.push(0x00);
        if (kind === 'exit') {
            const exit = importFunction('proc_exit', [0x7f], []);
            body.push(...constant(23), ...call(exit));
        }
    }
    if (kind === 'long-output') view.setUint32(4, 2 * 65536 - 64, true);
    const locals = kind === 'workspace' ? [1, 1, 0x7f] : [0];
    const functionBody = [...locals, ...body, 0x0b];
    return Uint8Array.from([
        0, 97, 115, 109, 1, 0, 0, 0,
        ...section(1, vector(types)),
        ...(imports.length ? section(2, vector(imports)) : []),
        ...section(3, [1, 0]),
        ...section(5, [1, 1, kind === 'long-output' ? 2 : 1, kind === 'long-output' ? 2 : 1]),
        ...section(7, vector([
            [...string('memory'), 2, 0], [...string('_start'), 0, ...uint(imports.length)]
        ])),
        ...section(10, [1, ...uint(functionBody.length), ...functionBody]),
        ...section(11, [1, 0, ...constant(0), 0x0b, ...uint(data.length), ...data])
    ]);
}
