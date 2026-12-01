// Portable host for Cowgol's standalone wasm32 command modules. BSD-2-Clause.
// This file has no Node, DOM, filesystem, network, or worker dependencies.

const ERRNO = { SUCCESS: 0, BADF: 8, FAULT: 21, INVAL: 28, OVERFLOW: 61, SPIPE: 70 };
const U32_MAX = 0xffffffff;
export const DEFAULT_MAX_OUTPUT_BYTES = 1024 * 1024;
export const DEFAULT_MAX_CALLBACK_CALLS = 100000;
const encoder = new TextEncoder();
// A guest C string is a value, not a UTF-8 file: preserve a leading U+FEFF.
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

// [argument count, returns i32, optional text argument index]. These names
// and signatures match rt/cgen/brickwright-wasm.h; text is copied before a
// callback runs, so hosts never retain a view into guest memory.
const BRICKWRIGHT = {
  pin_mode: [2], digital_write: [2], digital_read: [1, true],
  analog_write: [2], analog_read: [1, true], delay: [1], millis: [0, true],
  canvas_clear: [1], canvas_pixel: [3], canvas_line: [5], canvas_rect: [6],
  canvas_circle: [5], canvas_text: [4, false, 2], canvas_present: [0],
  digital_toggle: [1], go_to: [2], pen_down: [0], pen_up: [0],
  pen_colour: [1], pen_size: [1], move: [1], turn: [1], point_direction: [1],
  x: [0, true], y: [0, true], direction: [0, true],
  print_number: [1], print_text: [1, false, 0],
};

function i32(value) {
  return Number.isInteger(value) && value >= -0x80000000 && value <= 0x7fffffff;
}

function u32(value) {
  if (!i32(value)) throw new TypeError('WASI arguments must use the wasm32 ABI');
  return value >>> 0;
}

function strings(values, label) {
  let size = 0;
  const bytes = Array.from(values, value => {
    if (typeof value !== 'string' || value.includes('\0')) {
      throw new TypeError(label + ' must contain strings without NUL bytes');
    }
    const encoded = encoder.encode(value + '\0');
    size += encoded.length;
    if (size > U32_MAX) throw new RangeError(label + ' exceeds the wasm32 size limit');
    return encoded;
  });
  if (bytes.length > U32_MAX / 4) throw new RangeError(label + ' exceeds the wasm32 size limit');
  return { bytes, size };
}

export class CowgolResourceLimitError extends RangeError {
  constructor(resource, limit, used, requested) {
    super('Cowgol ' + resource + ' limit exceeded (' + limit + ')');
    this.name = 'CowgolResourceLimitError';
    this.code = 'COWGOL_RESOURCE_LIMIT';
    Object.assign(this, { resource, limit, used, requested });
  }
}

function limit(value, fallback, name) {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 0 || value > U32_MAX) {
    throw new RangeError(name + ' must be an integer from 0 to 4294967295');
  }
  return value;
}

function append(output, bytes) {
  // Coalesce tiny writes. A one-byte write loop must not retain one JS object
  // per byte; storage overhead stays bounded by the byte quota plus two blocks.
  let offset = 0;
  while (offset < bytes.length) {
    const position = output.size % 16384;
    if (position === 0) output.chunks.push(new Uint8Array(16384));
    const amount = Math.min(16384 - position, bytes.length - offset);
    output.chunks.at(-1).set(bytes.subarray(offset, offset + amount), position);
    output.size += amount;
    offset += amount;
  }
}

function concatenate(captured) {
  const output = new Uint8Array(captured.size);
  let offset = 0;
  for (const chunk of captured.chunks) {
    const amount = Math.min(chunk.length, captured.size - offset);
    output.set(chunk.subarray(0, amount), offset);
    offset += amount;
  }
  return output;
}

/**
 * Run a standalone Cowgol wasm32 command in a fresh WebAssembly instance.
 *
 * source: WebAssembly.Module, ArrayBuffer, or an ArrayBuffer byte view.
 * options.stdin: a string (encoded as UTF-8) or Uint8Array, default empty.
 * options.args: an array of strings, default []; no program name is added.
 * options.env: an object of string values, default {}; names exclude '='.
 * options.brickwright: synchronous callbacks with SHORT names, e.g.
 *   print_text(text) or canvas_text(x, y, text, colour). Only imports used by
 *   this module are required. Text is copied and decoded as strict UTF-8;
 *   numeric arguments and value callback results must be signed i32 values.
 * options.maxOutputBytes: combined stdout/stderr and UTF-8 bytes delivered to
 *   text callbacks; default 1 MiB. Zero permits no nonempty output.
 * options.maxCallbackCalls: total Brickwright callback calls, default 100000.
 *   Both limits are finite unsigned 32-bit integers. Exceeding one throws
 *   CowgolResourceLimitError before the offending write/callback is published.
 *
 * Returns { status, stdout: Uint8Array, stderr: Uint8Array, memorySize }.
 * A normal return has status 0; proc_exit preserves its unsigned 32-bit code.
 * WASM traps, invalid imports, and host callback exceptions reject the promise.
 * Input and output are copied; independent calls share no mutable guest state.
 *
 * The host implements only the console WASI Preview 1 functions admitted by
 * compile-wasm.py. Descriptors 0/1/2 are unseekable character streams; stdin is
 * readable and stdout/stderr are writable. Wrong-direction or closed accesses
 * return BADF. There are no files, preopens, clocks, sockets, or implicit host
 * capabilities. args/env are exposed only when the guest actually uses them;
 * existing --no-args Cowgol builds intentionally do not read command arguments.
 *
 * _start runs synchronously after asynchronous module loading. This function
 * does not impose a time limit. Use application-worker.mjs to own a dedicated
 * worker with a parent-side deadline and cancellation. A timer on the executing
 * thread cannot interrupt a synchronous guest loop or delay callback.
 * The command ABI requires imports to run from _start, not a WASM start section.
 * Use modules produced by compile-wasm.py. JavaScript module reflection cannot
 * verify memory maximums, exact import/result types, or pure internal start
 * sections. This adapter is not a replacement for the build driver's binary
 * contract checks or a validator for arbitrary WebAssembly modules.
 */
export async function runCowgolWasm(source, options = {}) {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('options must be an object');
  }
  const maxOutputBytes = limit(options.maxOutputBytes, DEFAULT_MAX_OUTPUT_BYTES, 'maxOutputBytes');
  const maxCallbackCalls = limit(options.maxCallbackCalls, DEFAULT_MAX_CALLBACK_CALLS, 'maxCallbackCalls');
  const input = options.stdin === undefined ? new Uint8Array() : options.stdin;
  if (typeof input !== 'string' && !(input instanceof Uint8Array)) {
    throw new TypeError('stdin must be a string or Uint8Array');
  }
  const stdin = typeof input === 'string' ? encoder.encode(input) : new Uint8Array(input);
  const argumentValues = options.args === undefined ? [] : options.args;
  if (!Array.isArray(argumentValues)) throw new TypeError('args must be an array of strings');
  const args = strings(argumentValues, 'args');
  const environment = options.env === undefined ? {} : options.env;
  if (environment === null || typeof environment !== 'object' || Array.isArray(environment)) {
    throw new TypeError('env must be an object of strings');
  }
  const env = strings(Object.entries(environment).map(([name, value]) => {
    if (!name || name.includes('=') || name.includes('\0') || typeof value !== 'string') {
      throw new TypeError('env requires nonempty names without = or NUL and string values');
    }
    return name + '=' + value;
  }), 'env');
  const callbacks = options.brickwright === undefined ? {} : options.brickwright;
  if (callbacks === null || typeof callbacks !== 'object' || Array.isArray(callbacks)) {
    throw new TypeError('brickwright must be an object of callbacks');
  }

  let module;
  if (source instanceof WebAssembly.Module) {
    module = source;
  } else if (source instanceof ArrayBuffer || ArrayBuffer.isView(source)) {
    // Keep the caller's views, including their byte offsets, independent of
    // asynchronous compilation and subsequent guest or caller mutations.
    const bytes = source instanceof ArrayBuffer ? new Uint8Array(source)
      : new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
    module = await WebAssembly.compile(new Uint8Array(bytes));
  } else {
    throw new TypeError('source must be a WebAssembly.Module, ArrayBuffer, or byte view');
  }

  const exports = WebAssembly.Module.exports(module);
  if (!exports.some(item => item.name === 'memory' && item.kind === 'memory') ||
      !exports.some(item => item.name === '_start' && item.kind === 'function')) {
    throw new TypeError('Cowgol command must export memory and _start');
  }

  let instance;
  let inputOffset = 0;
  const open = [true, true, true];
  const output = [null, { chunks: [], size: 0 }, { chunks: [], size: 0 }];
  let outputBytes = 0;
  let callbackCalls = 0;
  let exitStatus = 0;
  const exitSignal = {};

  function chargeOutput(size) {
    if (size > maxOutputBytes - outputBytes) {
      throw new CowgolResourceLimitError('output bytes', maxOutputBytes, outputBytes, size);
    }
    outputBytes += size;
  }

  function memory() {
    if (!instance) throw new TypeError('command imports cannot run during WebAssembly instantiation');
    return instance.exports.memory.buffer;
  }

  function fits(pointer, length) {
    const size = memory().byteLength;
    return pointer <= size && length <= size - pointer;
  }

  function view() { return new DataView(memory()); }

  function sizesGet(values, countPointer, sizePointer) {
    const count = u32(countPointer), size = u32(sizePointer);
    if (!fits(count, 4) || !fits(size, 4)) return ERRNO.FAULT;
    const data = view();
    data.setUint32(count, values.bytes.length, true);
    data.setUint32(size, values.size, true);
    return ERRNO.SUCCESS;
  }

  function stringsGet(values, tablePointer, bufferPointer) {
    const table = u32(tablePointer), buffer = u32(bufferPointer);
    if (!fits(table, values.bytes.length * 4) || !fits(buffer, values.size)) return ERRNO.FAULT;
    const data = view(), bytes = new Uint8Array(memory());
    let offset = buffer;
    for (let index = 0; index < values.bytes.length; ++index) {
      data.setUint32(table + index * 4, offset, true);
      bytes.set(values.bytes[index], offset);
      offset += values.bytes[index].length;
    }
    return ERRNO.SUCCESS;
  }

  function descriptor(value) {
    const fd = u32(value);
    return fd < open.length && open[fd] ? fd : -1;
  }

  function iovecs(pointer, count, resultPointer) {
    const table = u32(pointer), length = u32(count), result = u32(resultPointer);
    if (!fits(table, length * 8) || !fits(result, 4)) return { error: ERRNO.FAULT };
    // At most the validated table's byte length is retained. An empty-iovec
    // attack must not amplify each eight-byte entry into a separate JS array.
    const data = view(), entries = new Uint32Array(length * 2);
    let size = 0;
    // Snapshot every entry before copying bytes: guest buffers and result
    // pointers may alias the iovec table. Failures must not consume stdin or
    // append output from earlier, valid entries in a malformed vector.
    for (let index = 0; index < length; ++index) {
      const address = table + index * 8;
      const start = data.getUint32(address, true), sizeHere = data.getUint32(address + 4, true);
      if (!fits(start, sizeHere)) return { error: ERRNO.FAULT };
      size += sizeHere;
      if (size > U32_MAX) return { error: ERRNO.OVERFLOW };
      entries[index * 2] = start;
      entries[index * 2 + 1] = sizeHere;
    }
    return { entries, size, result };
  }

  const wasi = {
    args_sizes_get: (count, size) => sizesGet(args, count, size),
    args_get: (table, buffer) => stringsGet(args, table, buffer),
    environ_sizes_get: (count, size) => sizesGet(env, count, size),
    environ_get: (table, buffer) => stringsGet(env, table, buffer),
    fd_close(fd) {
      fd = descriptor(fd);
      if (fd < 0) return ERRNO.BADF;
      open[fd] = false;
      return ERRNO.SUCCESS;
    },
    fd_fdstat_get(fd, pointer) {
      fd = descriptor(fd);
      if (fd < 0) return ERRNO.BADF;
      const result = u32(pointer);
      if (!fits(result, 24)) return ERRNO.FAULT;
      new Uint8Array(memory(), result, 24).fill(0);
      const data = view();
      data.setUint8(result, 2); // __WASI_FILETYPE_CHARACTER_DEVICE
      // fdflags=0; base rights: FD_READ (bit 1) or FD_WRITE (bit 6).
      // All padding and inheriting rights are explicitly zeroed above.
      data.setUint32(result + 8, fd === 0 ? 2 : 64, true);
      return ERRNO.SUCCESS;
    },
    fd_read(fd, table, count, pointer) {
      fd = descriptor(fd);
      if (fd !== 0) return ERRNO.BADF;
      const vectors = iovecs(table, count, pointer);
      if (vectors.error) return vectors.error;
      const bytes = new Uint8Array(memory());
      let read = 0;
      for (let index = 0; index < vectors.entries.length; index += 2) {
        const start = vectors.entries[index], length = vectors.entries[index + 1];
        const amount = Math.min(length, stdin.length - inputOffset);
        bytes.set(stdin.subarray(inputOffset, inputOffset + amount), start);
        inputOffset += amount;
        read += amount;
      }
      view().setUint32(vectors.result, read, true);
      return ERRNO.SUCCESS;
    },
    fd_write(fd, table, count, pointer) {
      fd = descriptor(fd);
      if (fd !== 1 && fd !== 2) return ERRNO.BADF;
      const vectors = iovecs(table, count, pointer);
      if (vectors.error) return vectors.error;
      chargeOutput(vectors.size);
      const captured = new Uint8Array(vectors.size), bytes = new Uint8Array(memory());
      let offset = 0;
      for (let index = 0; index < vectors.entries.length; index += 2) {
        const start = vectors.entries[index], length = vectors.entries[index + 1];
        captured.set(bytes.subarray(start, start + length), offset);
        offset += length;
      }
      view().setUint32(vectors.result, vectors.size, true);
      append(output[fd], captured);
      return ERRNO.SUCCESS;
    },
    fd_seek(fd, offset, whence, pointer) {
      fd = descriptor(fd);
      if (fd < 0) return ERRNO.BADF;
      if (typeof offset !== 'bigint') throw new TypeError('fd_seek requires a WASI i64 offset');
      whence = u32(whence);
      if (whence > 2) return ERRNO.INVAL;
      if (!fits(u32(pointer), 8)) return ERRNO.FAULT;
      return ERRNO.SPIPE;
    },
    proc_exit(status) {
      exitStatus = u32(status);
      throw exitSignal;
    },
  };

  function guestString(pointer) {
    const start = u32(pointer), bytes = new Uint8Array(memory());
    if (start >= bytes.length) throw new RangeError('Brickwright string pointer outside guest memory');
    const end = bytes.indexOf(0, start);
    if (end === -1) throw new RangeError('unterminated Brickwright string in guest memory');
    chargeOutput(end - start);
    return decoder.decode(bytes.subarray(start, end));
  }

  const imports = { wasi_snapshot_preview1: Object.create(null), brickwright: Object.create(null) };
  for (const imported of WebAssembly.Module.imports(module)) {
    if (imported.kind !== 'function') throw new TypeError('Cowgol command permits only function imports');
    if (imported.module === 'wasi_snapshot_preview1' && Object.hasOwn(wasi, imported.name)) {
      imports.wasi_snapshot_preview1[imported.name] = (...values) => {
        memory(); // Refuse callbacks from a start section before memory is bound.
        return wasi[imported.name](...values);
      };
    } else if (imported.module === 'brickwright' && imported.name.startsWith('cowgol_bw_')) {
      const name = imported.name.slice('cowgol_bw_'.length);
      if (!Object.hasOwn(BRICKWRIGHT, name)) throw new TypeError('unsupported Brickwright import: ' + imported.name);
      const callback = callbacks[name];
      if (typeof callback !== 'function') throw new TypeError('missing Brickwright callback: ' + name);
      const [count, returns, textIndex] = BRICKWRIGHT[name];
      imports.brickwright[imported.name] = (...values) => {
        memory();
        if (values.length !== count || !values.every(i32)) {
          throw new TypeError('Brickwright import has an invalid i32 signature: ' + name);
        }
        if (callbackCalls === maxCallbackCalls) {
          throw new CowgolResourceLimitError('callback calls', maxCallbackCalls, callbackCalls, 1);
        }
        callbackCalls++;
        if (textIndex !== undefined) values[textIndex] = guestString(values[textIndex]);
        const result = callback(...values);
        if (result !== null && result !== undefined && typeof result.then === 'function') {
          // Consume a rejected async result as well as rejecting this command;
          // otherwise an async callback can also leak an unhandled rejection.
          Promise.resolve(result).catch(() => {});
          throw new TypeError('Brickwright callbacks must be synchronous: ' + name);
        }
        if (returns && !i32(result)) throw new TypeError('Brickwright callback must return a signed i32: ' + name);
        return result;
      };
    } else {
      throw new TypeError('unsupported WebAssembly import: ' + imported.module + '.' + imported.name);
    }
  }

  instance = await WebAssembly.instantiate(module, imports);
  if (!(instance.exports.memory.buffer instanceof ArrayBuffer)) {
    throw new TypeError('Cowgol command requires unshared wasm32 memory');
  }
  if (instance.exports._start.length !== 0) throw new TypeError('Cowgol _start must take no arguments');
  try {
    if (instance.exports._start() !== undefined) throw new TypeError('Cowgol _start must have no result');
  } catch (error) {
    if (error !== exitSignal) throw error;
  }
  return {
    status: exitStatus,
    stdout: concatenate(output[1]),
    stderr: concatenate(output[2]),
    memorySize: memory().byteLength,
  };
}
