// SPDX-License-Identifier: BSD-3-Clause

/** Take a byte snapshot of a stream packet, preserving a view's byte range. */
export const copyStreamBytes = value => {
    if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice();
    if (value instanceof ArrayBuffer) return new Uint8Array(value).slice();
    if (Array.isArray(value)) return Uint8Array.from(value);
    throw new TypeError('a virtual stream packet needs binary bytes');
};
