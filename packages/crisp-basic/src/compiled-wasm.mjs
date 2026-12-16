// SPDX-License-Identifier: BSD-3-Clause
// A byte-preserving, closed-stdio WASI preview1 host for CrispBASIC commands.
// It has no host filesystem, process, DOM, Emscripten glue or Node dependencies.
import {prepareTargetSimulation} from './board-targets.mjs';
import {SimulationHost} from './simulation-host.mjs';
import {DEFAULT_SIMULATION_REQUESTS, MAX_SIMULATION_REQUESTS, SIMULATION_MODES} from './simulation-protocol.mjs';
import {DEFAULT_GRAPHICS_REQUESTS, MAX_GRAPHICS_REQUESTS, GRAPHICS_OPERATIONS, graphicsOperation, graphicsArgumentByteLength, graphicsReply} from './graphics-protocol.mjs';
import {copyWorkspace, workspaceTransport} from './compiled-wasm-workspace.mjs';
import {sdlideDebugMailbox} from './sdlide-web-debug.mjs';
import {encodeDebugCommand, parseDebugEvent, validateBreakpoints} from './debug-protocol.mjs';

import {guestModules} from './assembler/format.mjs';
import {assemblyMachine} from './assembler/electron-vdu.mjs';
import {createLiveElectron} from './compiled-wasm-electron.mjs';
import {createBBCMos} from './assembler/mos.mjs';
import {createCompiledGuest, guestImportArity} from './assembler/guest.mjs';

const PAGE = 65536;
const MAX_BINARY_BYTES = 64 * 1024 * 1024;
const MAX_INPUT_BYTES = 16 * 1024 * 1024;
const MAX_ARGUMENT_BYTES = 1024 * 1024;
const MAX_ARGUMENTS = 1024;
const MAX_IOVECS = 65536;
const errno = Object.freeze({SUCCESS: 0, BADF: 8, FAULT: 21, INVAL: 28, SPIPE: 70});
const I32 = 0x7f, I64 = 0x7e;
const graphicsSignature = [[I32, I32, I32, I32, I32], [I32]];
const fileSignature = [[I32, I32, I32, I32], [I32]];
const debugSignatures = Object.freeze({probe: [[I32], [I32]], write: [[I32, I32], []], read_command: [[I32, I32], [I32]]});
export const WASM_DEBUG_COMMANDS = Object.freeze(['step', 'next', 'stepOut', 'continue', 'inspect']);
const signatures = Object.freeze({
    args_get: [[I32, I32], [I32]], args_sizes_get: [[I32, I32], [I32]],
    environ_get: [[I32, I32], [I32]], environ_sizes_get: [[I32, I32], [I32]],
    clock_time_get: [[I32, I64, I32], [I32]],
    fd_close: [[I32], [I32]], fd_fdstat_get: [[I32, I32], [I32]],
    fd_read: [[I32, I32, I32, I32], [I32]], fd_seek: [[I32, I64, I32, I32], [I32]],
    fd_write: [[I32, I32, I32, I32], [I32]], proc_exit: [[I32], []]
});
const simulationImports = Object.freeze({
    pin_mode: {method: 'pinMode', signature: [[I32, I32], []]},
    digital_write: {method: 'digitalWrite', signature: [[I32, I32], []]},
    digital_read: {method: 'digitalRead', signature: [[I32], [I32]]},
    digital_toggle: {method: 'digitalToggle', signature: [[I32], []]},
    delay: {method: 'delay', signature: [[I32], []]},
    millis: {method: 'millis', signature: [[], [I32]]}
});

/** Failures are separate from a command's normal (possibly nonzero) proc_exit.
 * Output captured before a failure is retained as independent byte arrays. */
export class CompiledWasmError extends Error {
    constructor(code, message, details = {}) {
        super(message);
        this.name = 'CompiledWasmError';
        this.code = code;
        Object.assign(this, details);
        this.stdout = details.stdout instanceof Uint8Array ? new Uint8Array(details.stdout) : new Uint8Array();
        this.stderr = details.stderr instanceof Uint8Array ? new Uint8Array(details.stderr) : new Uint8Array();
    }
}

function fail(code, message) { throw new CompiledWasmError(code, message); }
function integer(value, minimum, maximum, name) {
    if (!Number.isSafeInteger(value) || value < minimum || value > maximum)
        fail('invalid-options', `${name} must be an integer from ${minimum} to ${maximum}`);
    return value;
}
function errorText(error) {
    try { return String(error?.message ?? error).slice(0, 4096); }
    catch { return 'Unprintable host error'; }
}
function latin1(bytes) {
    const chunks = [];
    for (let index = 0; index < bytes.length; index += 8192)
        chunks.push(String.fromCharCode(...bytes.subarray(index, index + 8192)));
    return chunks.join('');
}
function join(chunks, length) {
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    return bytes;
}
function inputBytes(input) {
    if (input instanceof Uint8Array) {
        if (input.byteLength > MAX_INPUT_BYTES) fail('input-limit', 'Compiled WASM input exceeds 16 MiB');
        return new Uint8Array(input);
    }
    if (typeof input !== 'string') fail('invalid-options', 'input must be a Latin-1 string or Uint8Array');
    if (input.length > MAX_INPUT_BYTES) fail('input-limit', 'Compiled WASM input exceeds 16 MiB');
    const bytes = new Uint8Array(input.length);
    for (let index = 0; index < input.length; ++index) {
        const code = input.charCodeAt(index);
        if (code > 255) fail('invalid-options', 'input strings must contain only Latin-1 characters; use Uint8Array for bytes');
        bytes[index] = code;
    }
    return bytes;
}
function plainObject(value) {
    return value !== null && typeof value === 'object' &&
        (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}
function argumentBytes(args, env) {
    if (!Array.isArray(args) || args.length > MAX_ARGUMENTS)
        fail('invalid-options', 'args must be an array of at most 1024 strings');
    if (!plainObject(env) || Object.keys(env).length > MAX_ARGUMENTS)
        fail('invalid-options', 'env must be an object with at most 1024 own string entries');
    let total = 0;
    const encoder = new TextEncoder();
    const encode = value => {
        if (typeof value !== 'string' || value.includes('\0'))
            fail('invalid-options', 'Arguments must be NUL-free strings');
        // Check before allocating an encoded string. UTF-8 cannot be shorter
        // than this number of UTF-16 code units for any accepted string.
        if (value.length >= MAX_ARGUMENT_BYTES || total + value.length + 1 > MAX_ARGUMENT_BYTES)
            fail('argument-limit', 'Arguments and environment exceed 1 MiB');
        const encoded = encoder.encode(value + '\0');
        total += encoded.length;
        if (total > MAX_ARGUMENT_BYTES) fail('argument-limit', 'Arguments and environment exceed 1 MiB');
        return encoded;
    };
    const argumentRecords = Array.from(args, encode);
    const environment = Object.entries(env).map(([key, value]) => {
        if (!key || /[=\0]/.test(key) || typeof value !== 'string' || value.includes('\0'))
            fail('invalid-options', 'Environment names must be nonempty without = or NUL, and values must be NUL-free strings');
        if (total + key.length + value.length + 2 > MAX_ARGUMENT_BYTES)
            fail('argument-limit', 'Arguments and environment exceed 1 MiB');
        return encode(`${key}=${value}`);
    });
    return {args: argumentRecords, env: environment};
}

const guestProfiles = Object.freeze(Object.fromEntries(Object.entries(guestModules).map(([cpu, module]) => [module, cpu])));
function requiredAssembler(imports) {
    let required;
    for (const item of imports) {
        if (!Object.hasOwn(guestProfiles, item.module)) continue;
        const cpu = guestProfiles[item.module];
        if (required && cpu !== required) fail('invalid-abi', 'Cannot mix CPU guest import modules');
        required = cpu;
    }
    return required;
}

function allowedImport(item) {
    return item.kind === 'function' &&
        (guestImportArity(item) !== undefined ||
         (item.module === 'wasi_snapshot_preview1' && Object.hasOwn(signatures, item.name)) ||
         (item.module === 'crispbasic' && Object.hasOwn(simulationImports, item.name)) ||
         (item.module === 'crispbasic_graphics' && item.name === 'request') ||
         (item.module === 'crispbasic_file' && item.name === 'request') ||
         (item.module === 'crispbasic_debug' && Object.hasOwn(debugSignatures, item.name)));
}

function hasDebugTransport(imports, liveElectron = false) {
    const debugImports = imports.filter(item => item.module === 'crispbasic_debug');
    if (!debugImports.length) return false;
    const names = new Set(debugImports.map(item => item.name));
    if (debugImports.length !== names.size || !names.has('write') || !names.has('read_command'))
        fail('invalid-abi', 'Compiled WASM debugging requires both write and read_command exactly once');
    if (!liveElectron && imports.some(item => item.module === 'crispbasic_graphics'))
        fail('invalid-abi', 'Combined compiled WASM graphics and debugging requires live Electron');
    return true;
}

/** Validate and snapshot a debugger callback reply before resuming the guest. */
export function normalizeWasmDebugReply(reply) {
    if (WASM_DEBUG_COMMANDS.includes(reply)) return {command: reply};
    if (!reply || typeof reply !== 'object' || Array.isArray(reply) ||
        !Object.hasOwn(reply, 'command') || !Object.hasOwn(reply, 'breakpoints') ||
        Object.keys(reply).some(key => !['command', 'breakpoints', 'lineKind'].includes(key)))
        throw new TypeError('Expected a WASM debugger command or breakpoint update');
    const {command, breakpoints, lineKind = 'physical'} = reply;
    if (!WASM_DEBUG_COMMANDS.includes(command)) throw new TypeError('Unsupported WASM debugger command');
    return {command, breakpoints: validateBreakpoints(breakpoints, {lineKind}), lineKind};
}

/** Check a parsed event against the last command, paused depth and active breakpoints. */
export function validateWasmDebugEvent(event, expected, depth, breakpoints) {
    if (expected === 'inspect' && event.event === 'variables') return;
    const entering = expected === 'entry' && event.reason === 'entry' && event.depth === 0;
    const stepping = event.reason === 'step' && (expected === 'step' ||
        (expected === 'next' && event.depth <= depth) || (expected === 'stepOut' && event.depth < depth));
    const breakpoint = event.reason === 'breakpoint' && breakpoints &&
        (expected === 'continue' || (expected === 'next' && event.depth > depth) ||
            (expected === 'stepOut' && event.depth >= depth)) &&
        breakpoints.breakpoints.includes(breakpoints.lineKind === 'basic' ? event.basicLine : event.line);
    if (event.event !== 'stopped' || !(entering || stepping || breakpoint))
        fail('invalid-debug', 'Unexpected compiled WASM debugger event');
}

// A stop or snapshot may arrive in many small guest writes. Keep one bounded
// buffer and accept one command after the newline that completes each event.
function wasmDebugTransport(onDebug, guestBuffer, mixed) {
    const bytes = new Uint8Array(1024 * 1024);
    let length = 0, pendingEvent = null, expected = 'entry', depth = 0;
    let breakpoints, pendingCommand;
    function writeCommand(wire, destination) {
        if (wire.length > destination.length) fail('invalid-debug', 'Debugger command buffer is too small');
        // Replace the native pipe protocol's LF with a NUL for the C parser.
        for (let i = 0; i < wire.length - 1; i++) destination[i] = wire.charCodeAt(i);
        destination[wire.length - 1] = 0;
        return wire.length - 1;
    }
    function acceptEvent() {
        let event;
        try { event = parseDebugEvent(latin1(bytes.subarray(0, length))); }
        catch (error) { fail('invalid-debug', errorText(error)); }
        if (mixed) {
            // The mixed controller inspects several bindings inside the worker
            // before publishing a single screen + RAM + BASIC stop to the UI.
            if (expected === 'entry' || expected === 'continue') {
                if (event.event !== 'stopped' || (expected === 'entry' ?
                    event.reason !== 'entry' || event.depth !== 0 :
                    event.reason !== 'pause' || !mixed.probe(event.line)))
                    fail('invalid-debug', 'Unexpected mixed BASIC stop');
            } else if (event.event !== expected) fail('invalid-debug', 'Unexpected BASIC inspection response');
        } else validateWasmDebugEvent(event, expected, depth, breakpoints);
        if (event.event === 'stopped') depth = event.depth;
        return event;
    }
    const imports = {
        probe: line => Number(mixed?.probe(line) ?? false),
        write(pointer, size) {
            const fragment = guestBuffer(pointer, size);
            if (pendingEvent || pendingCommand)
                fail('invalid-debug', 'Debugger event preceded its pending command read');
            if (fragment.length > bytes.length - length + 1) fail('debug-limit', 'Compiled WASM debugger event exceeds 1 MiB');
            const newline = fragment.indexOf(10);
            if (newline >= 0 && newline !== fragment.length - 1)
                fail('invalid-debug', 'Trailing data after compiled WASM debugger event');
            const count = newline < 0 ? fragment.length : newline;
            if (count > bytes.length - length) fail('debug-limit', 'Compiled WASM debugger event exceeds 1 MiB');
            const payload = fragment.subarray(0, count);
            if (payload.some(byte => byte < 32 || byte > 126))
                fail('invalid-debug', 'Compiled WASM debugger events must be ASCII JSON');
            bytes.set(payload, length);
            length += count;
            if (newline >= 0) {
                pendingEvent = acceptEvent();
                length = 0;
            }
        },
        read_command(pointer, capacity) {
            const checked = guestBuffer(pointer, capacity);
            if (pendingCommand) {
                const size = writeCommand(pendingCommand, checked);
                pendingCommand = null;
                return size;
            }
            if (!pendingEvent) fail('invalid-debug', 'Debugger requested a command without a complete event');
            if (mixed) {
                const {command, payload, response} = mixed.debug(pendingEvent);
                expected = response;
                pendingEvent = null;
                return writeCommand(encodeDebugCommand(command, payload), guestBuffer(pointer, capacity));
            }
            let command;
            try { command = onDebug(pendingEvent); }
            catch (error) { fail('debug-callback', `onDebug: ${errorText(error)}`); }
            if (command && typeof command.then === 'function') {
                Promise.resolve(command).catch(() => {});
                fail('async-debug', 'Direct compiled WASM debug callbacks must return synchronously');
            }
            let reply;
            try { reply = normalizeWasmDebugReply(command); }
            catch (error) { fail('invalid-debug', errorText(error)); }
            let wire = encodeDebugCommand(reply.command);
            if (reply.breakpoints) {
                breakpoints = reply;
                pendingCommand = wire;
                const action = reply.lineKind === 'basic' ? 'setBasicBreakpoints' : 'setBreakpoints';
                wire = encodeDebugCommand(action, {lines: reply.breakpoints});
            }
            pendingEvent = null;
            expected = reply.command;
            // The callback may have grown the guest memory.
            return writeCommand(wire, guestBuffer(pointer, capacity));
        }
    };
    return {imports, finish() {
        if (length || pendingEvent || pendingCommand || expected === 'inspect' ||
            (mixed && expected !== 'entry' && expected !== 'continue'))
            fail('invalid-debug', 'Incomplete compiled WASM debugger exchange at exit');
    }};
}

// WebAssembly.Module's reflection API omits function signatures and memory
// limits. For byte input, inspect those declarations before instantiation.
// Engine validation still validates all code, indices and section structure.
export function inspectCompiledWasmDeclarations(bytes, maxMemoryBytes) {
    let position = 8, limit = bytes.length;
    const types = [], functionTypes = [], imports = [];
    let startType, memoryIndex, memoryFound = false;
    const u32 = () => {
        let value = 0;
        for (let shift = 0; shift <= 28; shift += 7) {
            if (position >= limit) fail('invalid-wasm', 'Truncated WebAssembly declaration');
            const byte = bytes[position++];
            if (shift === 28 && (byte & 0xf0)) fail('invalid-wasm', 'Invalid WebAssembly integer');
            value += (byte & 127) * 2 ** shift;
            if (!(byte & 128)) return value;
        }
        fail('invalid-wasm', 'Invalid WebAssembly integer');
    };
    const byte = () => {
        if (position >= limit) fail('invalid-wasm', 'Truncated WebAssembly declaration');
        return bytes[position++];
    };
    const decoder = new TextDecoder('utf-8', {fatal: true});
    const name = () => {
        const length = u32();
        if (length > limit - position) fail('invalid-wasm', 'Truncated WebAssembly name');
        const value = decoder.decode(bytes.subarray(position, position + length));
        position += length;
        return value;
    };
    const values = () => Array.from({length: u32()}, byte);
    while (position < bytes.length) {
        limit = bytes.length;
        const section = byte(), length = u32(), end = position + length;
        if (end > bytes.length) fail('invalid-wasm', 'Truncated WebAssembly section');
        limit = end;
        if (section === 1) {
            const count = u32();
            for (let index = 0; index < count; ++index) {
                if (byte() !== 0x60) fail('invalid-abi', 'Compiled WASM requires ordinary function types');
                types.push([values(), values()]);
            }
        } else if (section === 2) {
            const count = u32();
            for (let index = 0; index < count; ++index) {
                const module = name(), importedName = name();
                if (byte() !== 0) fail('invalid-import', 'Compiled WASM may import only supported host functions');
                const type = u32();
                imports.push({module, name: importedName, type});
                functionTypes.push(type);
            }
        } else if (section === 3) {
            const count = u32();
            for (let index = 0; index < count; ++index) functionTypes.push(u32());
        } else if (section === 5) {
            if (memoryFound || u32() !== 1) fail('invalid-memory', 'Compiled WASM must own one unshared wasm32 memory');
            if (u32() !== 1) fail('invalid-memory', 'Compiled WASM memory requires an explicit wasm32 maximum');
            const minimum = u32(), maximum = u32();
            if (minimum > maximum || maximum * PAGE > maxMemoryBytes)
                fail('memory-limit', 'Compiled WASM declared memory exceeds maxMemoryBytes');
            memoryFound = true;
        } else if (section === 7) {
            const count = u32();
            for (let index = 0; index < count; ++index) {
                const exportedName = name(), kind = byte(), item = u32();
                if (exportedName === '_start') {
                    if (kind !== 0) fail('invalid-abi', 'Compiled WASM _start must be a function');
                    startType = functionTypes[item];
                }
                if (exportedName === 'memory') {
                    if (kind !== 2) fail('invalid-memory', 'Compiled WASM memory must be a memory export');
                    memoryIndex = item;
                }
            }
        } else if (section === 8) {
            fail('invalid-abi', 'Compiled WASM commands must start through _start, without an implicit start function');
        }
        position = end;
    }
    if (!memoryFound || memoryIndex !== 0) fail('invalid-memory', 'Compiled WASM must export its owned memory');
    const same = (actual, expected) => actual && actual.length === expected.length &&
        actual.every((value, index) => Array.isArray(value)
            ? same(value, expected[index]) : value === expected[index]);
    if (!same(types[startType], [[], []])) fail('invalid-abi', 'Compiled WASM _start must have the signature () -> void');
    for (const item of imports) {
        if (!allowedImport({...item, kind: 'function'}))
            fail('invalid-import', `Unsupported compiled WASM import ${item.module}.${item.name}`);
        const arity = guestImportArity(item);
        const expected = item.module === 'wasi_snapshot_preview1' ? signatures[item.name] :
            arity !== undefined ? [Array(arity).fill(I32), [I32]] :
            item.module === 'crispbasic_graphics' ? graphicsSignature :
            item.module === 'crispbasic_file' ? fileSignature :
            item.module === 'crispbasic_debug' ? debugSignatures[item.name] : simulationImports[item.name]?.signature;
        if (!expected || !same(types[item.type], expected))
            fail('invalid-abi', `Invalid signature for ${item.module}.${item.name}`);
    }
    // A compiled Electron application can use both transports even when
    // the linker discarded unused guest imports. Runtime admission below
    // requires an explicit live Electron host, including for precompiled modules.
    const required = requiredAssembler(imports);
    hasDebugTransport(imports, !required || required === 'nmos6502');
}

/** Execute one compiled WASI/Brickwright command in a fresh instance.
 * This in-process call is synchronous while WASM executes. Use the worker
 * session for cancellable execution, including programs with tight loops.
 * Byte input gets declaration checks before allocation. A precompiled Module
 * is caller-validated; its memory is checked immediately after instantiation
 * and at every host boundary, since JS reflection does not expose its limits.
 */
export async function runCompiledWasm(wasm, options = {}) {
    const stdout = [], stderr = [];
    let stdoutLength = 0, stderrLength = 0, memory, host, ownedHost = false;
    let lastSimulationTime, simulationRequests = 0, requestLimit = DEFAULT_SIMULATION_REQUESTS;
    const snapshot = () => ({stdout: join(stdout, stdoutLength), stderr: join(stderr, stderrLength),
        ...(memory ? {memoryBytes: memory.buffer.byteLength} : {})});
    const simulationSnapshot = () => {
        if (!host) return {};
        if (host instanceof SimulationHost)
            return {simulationTrace: host.trace, simulationTimeMs: host.millis()};
        return {...(Array.isArray(host.trace) ? {simulationTrace: host.trace.slice()} : {}),
            ...(lastSimulationTime === undefined ? {} : {simulationTimeMs: lastSimulationTime})};
    };
    try {
        if (!plainObject(options)) fail('invalid-options', 'Compiled WASM options must be an object');
        const allowed = ['input', 'args', 'env', 'maxOutputBytes', 'maxMemoryBytes',
            'simulation', 'simulationHost', 'maxSimulationRequests', 'onStdout', 'onStderr',
            'onGraphics', 'maxGraphicsRequests', 'onDebug', 'workspace', 'sdlideDebugMailbox',
            'assembler', 'machine', 'keys', 'starterData', 'mixedDebug', 'onElectronStop', 'onAssembly', 'onGuestStep', 'onGuestCall', 'maxGuestInstructions'];
        if (Object.keys(options).some(key => !allowed.includes(key))) fail('invalid-options', 'Unknown compiled WASM option');
        const {assembler, onAssembly, onGuestStep, onGuestCall, maxGuestInstructions, onElectronStop} = options;
        if (assembler !== undefined && (typeof assembler !== 'string' || !Object.hasOwn(guestModules, assembler)))
            fail('invalid-options', 'Unknown assembler profile');
        if ([onAssembly, onGuestStep, onGuestCall].some(fn => fn !== undefined && typeof fn !== 'function'))
            fail('invalid-options', 'Expected a guest callback');
        if (maxGuestInstructions !== undefined) integer(maxGuestInstructions, 1, 1000000, 'maxGuestInstructions');
        let electron;
        if (options.starterData !== undefined && (!onElectronStop || options.machine !== 'electron'))
            fail('invalid-options', 'Starter data requires a live Electron');
        try { electron = assemblyMachine(assembler, options.machine, options.keys, options.starterData); }
        catch (error) { fail('invalid-options', errorText(error)); }
        if (electron && options.onGraphics !== undefined)
            fail('invalid-options', 'Electron provides its own graphics host');
        if (onElectronStop !== undefined && (!electron || typeof onElectronStop !== 'function'))
            fail('invalid-options', 'onElectronStop requires an Electron machine and a function');
        const {mixedDebug = false} = options;
        if (typeof mixedDebug !== 'boolean' || mixedDebug && (!onElectronStop || options.onDebug !== undefined))
            fail('invalid-options', 'Mixed debugging requires a live Electron session without a separate onDebug callback');
        const input = inputBytes(options.input ?? '');
        if (onElectronStop && input.length > 65536) fail('input-limit', 'Electron input queue exceeds 64 KiB');
        const live = onElectronStop && createLiveElectron({
            machine: electron, mixedDebug, input: latin1(input), onStop: onElectronStop, onGuestStep, maxGuestInstructions,
            fail: (code, error) => fail(code, errorText(error))
        });
        const mos = assembler === 'nmos6502' || assembler === 'w65c02' ? createBBCMos({
            electron, pendingInput: live?.pendingInput,
            readKey() {
                if (live) return live.readKey();
                if (inputOffset === input.length) return undefined;
                const b = input[inputOffset++];
                if (b === 13 && input[inputOffset] === 10) inputOffset++;
                return b === 10 ? 13 : b;
            },
            output(s) { deliver(1, Uint8Array.from(s, c => c.charCodeAt(0))); }
        }) : undefined;
        const guest = assembler !== undefined
            ? createCompiledGuest({assembler, mos, machine: electron, onGuestStep, onGuestCall,
                onAssembly: live ? row => { live.assembled(row); onAssembly?.(structuredClone(row)); } : onAssembly,
                maxInstructions: maxGuestInstructions, trace: !!live}) : undefined;
        // Snapshot callbacks before asynchronous compilation. Each callback
        // receives its own bytes, separate from the retained output record.
        let workspace;
        if (options.workspace !== undefined) {
            try { workspace = copyWorkspace(options.workspace); }
            catch (error) { fail('invalid-workspace', errorText(error)); }
        }
        const outputCallbacks = [undefined, options.onStdout, options.onStderr];
        if (outputCallbacks.some(callback => callback !== undefined && typeof callback !== 'function'))
            fail('invalid-options', 'onStdout and onStderr must be functions');
        const onGraphics = live ? live.graphics : electron ? mos.graphics : options.onGraphics;
        if (onGraphics !== undefined && typeof onGraphics !== 'function')
            fail('invalid-options', 'onGraphics must be a function');
        const onDebug = options.onDebug;
        if (onDebug !== undefined && typeof onDebug !== 'function')
            fail('invalid-options', 'onDebug must be a function');
        const graphicsLimit = integer(options.maxGraphicsRequests ?? DEFAULT_GRAPHICS_REQUESTS,
            1, MAX_GRAPHICS_REQUESTS, 'maxGraphicsRequests');
        let graphicsRequests = 0;
        const maxOutputBytes = integer(options.maxOutputBytes ?? 1024 * 1024, 0, MAX_BINARY_BYTES, 'maxOutputBytes');
        const maxMemoryBytes = integer(options.maxMemoryBytes ?? MAX_BINARY_BYTES, PAGE, 2 ** 31, 'maxMemoryBytes');
        if (maxMemoryBytes % PAGE) fail('invalid-options', 'maxMemoryBytes must be a multiple of 64 KiB');
        requestLimit = integer(options.maxSimulationRequests ?? DEFAULT_SIMULATION_REQUESTS,
            1, MAX_SIMULATION_REQUESTS, 'maxSimulationRequests');
        const argumentsAndEnvironment = argumentBytes(options.args ?? [], options.env ?? {});
        // Consume declarative options before the first await. The prepared
        // factory copies pin and stimulus records; later caller edits cannot
        // change the host belonging to this invocation.
        if (options.simulation !== undefined && options.simulationHost !== undefined)
            fail('invalid-options', 'Use simulation or simulationHost, not both');
        if (options.simulation !== undefined) {
            const descriptor = options.simulation;
            if (!plainObject(descriptor) || typeof descriptor.target !== 'string' ||
                Object.keys(descriptor).some(key => !['target', 'fixture'].includes(key)))
                fail('invalid-options', 'simulation must contain a target name and optional fixture');
            let prepared;
            try { prepared = prepareTargetSimulation(descriptor.target, descriptor.fixture); }
            catch (error) { fail('invalid-options', errorText(error)); }
            host = prepared.createHost(); ownedHost = true;
            requestLimit = Math.min(requestLimit, prepared.maxRequests);
        } else if (options.simulationHost !== undefined) {
            host = options.simulationHost;
            if (!host || typeof host !== 'object') fail('invalid-options', 'simulationHost must be a synchronous host object');
        }
        let module;
        if (wasm instanceof WebAssembly.Module) module = wasm;
        else {
            let bytes;
            if (wasm instanceof ArrayBuffer) bytes = new Uint8Array(wasm);
            else if (ArrayBuffer.isView(wasm)) bytes = new Uint8Array(wasm.buffer, wasm.byteOffset, wasm.byteLength);
            else fail('invalid-wasm', 'Expected WebAssembly.Module, ArrayBuffer or byte view');
            if (bytes.byteLength > MAX_BINARY_BYTES) fail('binary-limit', 'Compiled WASM binary exceeds 64 MiB');
            // Copy before asynchronous compilation so caller mutation cannot
            // make the inspected declarations differ from the executed code.
            bytes = bytes.slice();
            try { module = await WebAssembly.compile(bytes); }
            catch (error) { fail('invalid-wasm', errorText(error)); }
            inspectCompiledWasmDeclarations(bytes, maxMemoryBytes);
        }
        const imports = WebAssembly.Module.imports(module);
        for (const item of imports)
            if (!allowedImport(item)) fail('invalid-import', `Unsupported compiled WASM import ${item.module}.${item.name}`);
        const required = requiredAssembler(imports);
        if (required && assembler !== required)
            fail(guest ? 'assembler-mismatch' : 'missing-assembler', 'Guest assembly requires assembler: ' + required);
        const usesDebug = hasDebugTransport(imports, !!live);
        if (mixedDebug && !imports.some(i => i.module === 'crispbasic_debug' && i.name === 'probe'))
            fail('missing-debug', 'Recompile with debug and the NMOS 6502 profile for mixed debugging');
        const exports = WebAssembly.Module.exports(module);
        if (!exports.some(item => item.name === '_start' && item.kind === 'function') ||
            !exports.some(item => item.name === 'memory' && item.kind === 'memory'))
            fail('invalid-abi', 'Compiled WASM must export memory and _start');

        for (const item of imports.filter(item => item.module === 'crispbasic')) {
            if (!host) fail('missing-simulation', 'Compiled Brickwright GPIO/timing imports require a simulation host');
            if (typeof host[simulationImports[item.name].method] !== 'function')
                fail('invalid-simulation', `Simulation host does not implement ${simulationImports[item.name].method}`);
        }
        if (imports.some(item => item.module === 'crispbasic_graphics') && !onGraphics)
            fail('missing-graphics', 'Compiled graphics imports require an onGraphics host callback');
        if (imports.some(item => item.module === 'crispbasic_file') && !workspace)
            fail('missing-workspace', 'Compiled file imports require an explicit workspace');
        let inputOffset = 0, lastMonotonicMs = 0;
        const closed = new Set();
        const checkMemory = () => {
            if (!(memory instanceof WebAssembly.Memory)) fail('invalid-abi', 'A host call ran before command memory was available');
            if (typeof SharedArrayBuffer !== 'undefined' && memory.buffer instanceof SharedArrayBuffer)
                fail('invalid-memory', 'Compiled WASM host requires unshared memory');
            if (memory.buffer.byteLength > maxMemoryBytes) fail('memory-limit', 'Compiled WASM memory exceeds maxMemoryBytes');
            return new DataView(memory.buffer);
        };
        const asU32 = value => {
            if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647)
                fail('invalid-abi', 'Compiled WASM host arguments must have their declared i32 types');
            return value >>> 0;
        };
        const range = (pointer, length, view) => Number.isSafeInteger(length) && length >= 0 &&
            pointer <= view.byteLength && length <= view.byteLength - pointer;
        let sdlideDebug;
        if (options.sdlideDebugMailbox !== undefined) {
            if (!workspace) fail('invalid-options', 'SDLIDE debugging requires a compiled workspace');
            try { sdlideDebug = sdlideDebugMailbox(options.sdlideDebugMailbox); }
            catch (error) { fail('invalid-options', errorText(error)); }
        }
        const file = workspace && workspaceTransport(workspace, (pointer, length) => {
            const view = checkMemory(), address = asU32(pointer);
            if (!range(address, length, view)) fail('invalid-workspace', 'File buffer outside compiled WASM memory');
            return new Uint8Array(view.buffer, address, length);
        }, sdlideDebug);
        const debug = usesDebug ? wasmDebugTransport(onDebug, (pointer, size) => {
            const view = checkMemory(), address = asU32(pointer), length = asU32(size);
            if (!range(address, length, view)) fail('invalid-debug', 'Debugger buffer outside compiled WASM memory');
            return new Uint8Array(view.buffer, address, length);
        }, mixedDebug ? live : null) : null;
        if (debug && !onDebug && !mixedDebug) fail('missing-debug', 'Compiled debugging imports require an onDebug host callback');
        const descriptor = fd => fd <= 2 && !closed.has(fd);
        const vectors = (pointer, count, resultPointer, view) => {
            if (count > MAX_IOVECS || !range(pointer, count * 8, view) || !range(resultPointer, 4, view)) return null;
            const result = [];
            for (let index = 0; index < count; ++index) {
                const address = view.getUint32(pointer + index * 8, true), length = view.getUint32(pointer + index * 8 + 4, true);
                if (!range(address, length, view)) return null;
                result.push({address, length});
            }
            return result;
        };
        const writeSizes = (records, countPointer, bytesPointer) => {
            const view = checkMemory(), first = asU32(countPointer), second = asU32(bytesPointer);
            if (!range(first, 4, view) || !range(second, 4, view)) return errno.FAULT;
            view.setUint32(first, records.length, true);
            view.setUint32(second, records.reduce((sum, record) => sum + record.length, 0), true);
            return errno.SUCCESS;
        };
        const writeArguments = (records, pointers, buffer) => {
            const view = checkMemory(), table = asU32(pointers), base = asU32(buffer);
            const length = records.reduce((sum, record) => sum + record.length, 0);
            if (!range(table, records.length * 4, view) || !range(base, length, view)) return errno.FAULT;
            let offset = base;
            for (let index = 0; index < records.length; ++index) {
                new Uint8Array(memory.buffer, offset, records[index].length).set(records[index]);
                view.setUint32(table + index * 4, offset, true); offset += records[index].length;
            }
            return errno.SUCCESS;
        };
        const exit = {};
        let exitCode = 0;
        const wasi = {
            args_sizes_get: (first, second) => writeSizes(argumentsAndEnvironment.args, first, second),
            args_get: (first, second) => writeArguments(argumentsAndEnvironment.args, first, second),
            environ_sizes_get: (first, second) => writeSizes(argumentsAndEnvironment.env, first, second),
            environ_get: (first, second) => writeArguments(argumentsAndEnvironment.env, first, second),
            clock_time_get(clock, precision, pointer) {
                const view = checkMemory(), destination = asU32(pointer), id = asU32(clock);
                if (typeof precision !== 'bigint') fail('invalid-abi', 'WASI clock precision must be an i64');
                if (id !== 0 && id !== 1) return errno.INVAL;
                if (!range(destination, 8, view)) return errno.FAULT;
                if (live && id === 1) {
                    live.poll();
                    checkMemory().setBigUint64(destination, BigInt(electron.cycles) * 500n, true);
                    return errno.SUCCESS;
                }
                let milliseconds = id === 1 && typeof globalThis.performance?.now === 'function'
                    ? globalThis.performance.now() : Date.now();
                if (!Number.isFinite(milliseconds) || milliseconds < 0)
                    fail('clock-error', 'Host clock did not provide a finite nonnegative time');
                if (id === 1) { milliseconds = Math.max(lastMonotonicMs, milliseconds); lastMonotonicMs = milliseconds; }
                const nanoseconds = BigInt(Math.floor(milliseconds)) * 1000000n + BigInt(Math.floor((milliseconds % 1) * 1000000));
                if (nanoseconds > 0xffffffffffffffffn) fail('clock-error', 'Host clock exceeded the WASI timestamp range');
                view.setBigUint64(destination, nanoseconds, true);
                return errno.SUCCESS;
            },
            fd_close(fd) {
                checkMemory(); fd = asU32(fd);
                if (!descriptor(fd)) return errno.BADF;
                closed.add(fd); return errno.SUCCESS;
            },
            fd_fdstat_get(fd, pointer) {
                const view = checkMemory(); fd = asU32(fd); pointer = asU32(pointer);
                if (!descriptor(fd)) return errno.BADF;
                if (!range(pointer, 24, view)) return errno.FAULT;
                new Uint8Array(memory.buffer, pointer, 24).fill(0);
                view.setUint8(pointer, 2); // WASI character device; no seeking or inherited rights.
                view.setBigUint64(pointer + 8, fd === 0 ? 2n : 64n, true);
                return errno.SUCCESS;
            },
            fd_seek(fd, offset, whence, resultPointer) {
                const view = checkMemory(); fd = asU32(fd); whence = asU32(whence); resultPointer = asU32(resultPointer);
                if (typeof offset !== 'bigint') fail('invalid-abi', 'WASI seek offset must be an i64');
                if (!descriptor(fd)) return errno.BADF;
                if (whence > 2) return errno.INVAL;
                if (!range(resultPointer, 8, view)) return errno.FAULT;
                return errno.SPIPE;
            },
            fd_read(fd, pointer, count, resultPointer) {
                const view = checkMemory(); fd = asU32(fd); pointer = asU32(pointer); count = asU32(count); resultPointer = asU32(resultPointer);
                if (fd !== 0 || !descriptor(fd)) return errno.BADF;
                const iovecs = vectors(pointer, count, resultPointer, view);
                if (!iovecs) return errno.FAULT;
                if (live) {
                    const dest = iovecs.find(({length}) => length);
                    if (dest) {
                        const byte = live.stdin();
                        checkMemory().setUint8(dest.address, byte);
                    }
                    checkMemory().setUint32(resultPointer, dest ? 1 : 0, true);
                    return errno.SUCCESS;
                }
                let consumed = 0;
                for (const {address, length} of iovecs) {
                    const size = Math.min(length, input.length - inputOffset);
                    new Uint8Array(memory.buffer, address, size).set(input.subarray(inputOffset, inputOffset + size));
                    inputOffset += size; consumed += size;
                }
                view.setUint32(resultPointer, consumed, true);
                return errno.SUCCESS;
            },
            fd_write(fd, pointer, count, resultPointer) {
                const view = checkMemory(); fd = asU32(fd); pointer = asU32(pointer); count = asU32(count); resultPointer = asU32(resultPointer);
                if ((fd !== 1 && fd !== 2) || !descriptor(fd)) return errno.BADF;
                const iovecs = vectors(pointer, count, resultPointer, view);
                if (!iovecs) return errno.FAULT;
                let written = 0;
                for (const {address, length} of iovecs) {
                    deliver(fd, new Uint8Array(memory.buffer, address, length));
                    written += length;
                }
                view.setUint32(resultPointer, written, true);
                return errno.SUCCESS;
            },
            proc_exit(code) { checkMemory(); exitCode = asU32(code); throw exit; }
        };
        function deliver(fd, source) {
            const length = source.length;
            const size = Math.min(length, maxOutputBytes - stdoutLength - stderrLength);
            // Bound callback deliveries independently of a guest's
            // iovec size. A worker can acknowledge each chunk before
            // accepting more output, without changing guest stdio.
            const callback = outputCallbacks[fd];
            for (let offset = 0; offset < size;) {
                const chunkSize = callback ? Math.min(size - offset, 65536) : size;
                const bytes = source.slice(offset, offset + chunkSize);
                (fd === 1 ? stdout : stderr).push(bytes);
                if (fd === 1) stdoutLength += chunkSize; else stderrLength += chunkSize;
                if (fd === 1) mos?.observe(bytes);
                offset += chunkSize;
                if (callback) {
                    let response;
                    try { response = callback(bytes.slice()); }
                    catch (error) { fail('output-callback', `${fd === 1 ? 'onStdout' : 'onStderr'}: ${errorText(error)}`); }
                    if (response && typeof response.then === 'function') {
                        // Reject asynchronous callbacks on a synchronous
                        // direct WASM stack, and consume their rejection.
                        Promise.resolve(response).catch(() => {});
                        fail('async-output', 'Direct compiled WASM output callbacks must return synchronously; use a worker session for asynchronous consumers');
                    }
                }
            }
            if (size < length) fail('output-limit', 'Compiled WASM exceeded maxOutputBytes');
        }
        const callbacks = {};
        for (const [name, {method}] of Object.entries(simulationImports)) callbacks[name] = (...args) => {
            checkMemory();
            if (!host || typeof host[method] !== 'function') fail('missing-simulation', `Missing simulation callback ${method}`);
            if (++simulationRequests > requestLimit) fail('simulation-limit', 'Compiled WASM exceeded its simulation request budget');
            const values = args.map(asU32);
            if (name === 'pin_mode') {
                if (values[0] > 65535 || values[1] > 2) fail('invalid-simulation', 'Invalid pin or mode from compiled WASM');
                values[1] = SIMULATION_MODES[values[1]];
            } else if (name === 'digital_write') {
                if (values[0] > 65535 || values[1] > 1) fail('invalid-simulation', 'Invalid pin or digital level from compiled WASM');
            } else if (name === 'digital_read' || name === 'digital_toggle') {
                if (values[0] > 65535) fail('invalid-simulation', 'Invalid pin from compiled WASM');
            } else if (name === 'delay' && values[0] > 2147483647) fail('invalid-simulation', 'Invalid delay from compiled WASM');
            let value;
            try { value = host[method](...values); }
            catch (error) { fail('simulation-error', `${method}: ${errorText(error)}`); }
            if (value && typeof value.then === 'function') {
                // Attach a rejection handler before refusing the asynchronous
                // host so an already-rejected Promise cannot escape as unhandled.
                Promise.resolve(value).catch(() => {});
                fail('async-simulation', 'Compiled WASM callbacks must return synchronously');
            }
            if (name === 'digital_read' && value !== 0 && value !== 1)
                fail('invalid-simulation', 'digitalRead must return 0 or 1');
            if (name === 'millis') {
                if (!Number.isSafeInteger(value) || value < 0 || value > 2147483647)
                    fail('invalid-simulation', 'millis must return an integer from 0 to 2147483647');
                lastSimulationTime = value;
            }
            return value;
        };
        const graphics = {request(operation, argsPointer, argsCount, resultPointer, resultCount) {
            const view = checkMemory();
            let shape, argumentBytes;
            try {
                shape = graphicsOperation(operation);
                argumentBytes = graphicsArgumentByteLength(operation, argsCount);
            }
            catch (error) { fail('invalid-graphics', errorText(error)); }
            argsPointer = asU32(argsPointer); resultPointer = asU32(resultPointer);
            if (resultCount !== shape.resultsCount ||
                !range(argsPointer, argumentBytes, view) || !range(resultPointer, resultCount * 4, view))
                fail('invalid-graphics', 'Invalid compiled graphics argument/result memory range or count');
            if (++graphicsRequests > graphicsLimit)
                fail('graphics-limit', 'Compiled WASM exceeded its graphics request budget');
            const args = shape.argumentType === 'bytes'
                ? new Uint8Array(view.buffer, view.byteOffset + argsPointer, argsCount).slice()
                : Array.from({length: argsCount}, (_, index) => view.getInt32(argsPointer + index * 4, true));
            let result;
            try {
                if (operation === GRAPHICS_OPERATIONS.WEB_RUN) {
                    const program = file?.launch(String.fromCharCode(...args));
                    result = !program || program.error
                        ? [program?.error ?? 255]
                        : onGraphics(operation, args, {workspaceProgram: program});
                } else {
                    const workspaceChanges = operation === GRAPHICS_OPERATIONS.WEB_CHAIN ? file?.takeChanges() : undefined;
                    result = workspaceChanges === undefined
                        ? onGraphics(operation, args)
                        : onGraphics(operation, args, {workspaceChanges});
                }
            }
            catch (error) {
                if (live && error instanceof CompiledWasmError) throw error;
                fail('graphics-callback', `onGraphics: ${errorText(error)}`);
            }
            if (result && typeof result.then === 'function') {
                Promise.resolve(result).catch(() => {});
                fail('async-graphics', 'Direct compiled graphics callbacks must return synchronously; use a worker session for asynchronous hosts');
            }
            let status;
            try { ({status, results: result} = graphicsReply(result, resultCount, 'graphics results')); }
            catch (error) { fail('invalid-graphics', errorText(error)); }
            // A callback may grow a caller-validated module's memory. Refresh
            // the view before committing any result, including aliased ranges.
            const destination = checkMemory();
            for (let index = 0; index < resultCount; ++index)
                destination.setInt32(resultPointer + index * 4, result[index], true);
            // 17 reports Escape (revision 4); the program raises BASIC error 17.
            return status;
        }};
        live?.bind(guest, mos);
        let instance;
        try { instance = await WebAssembly.instantiate(module, {wasi_snapshot_preview1: wasi,
            crispbasic: callbacks, ...(guest && {[guestModules[assembler]]: guest}), crispbasic_graphics: graphics, crispbasic_debug: debug?.imports, crispbasic_file: file}); }
        catch (error) {
            if (error instanceof CompiledWasmError) throw error;
            fail(error instanceof WebAssembly.RuntimeError ? 'wasm-trap' : 'invalid-abi', errorText(error));
        }
        memory = instance.exports.memory;
        checkMemory();
        if (instance.exports._start.length !== 0) fail('invalid-abi', 'Compiled WASM _start must take no arguments');
        try {
            live?.start();
            const result = instance.exports._start();
            if (result !== undefined) fail('invalid-abi', 'Compiled WASM _start must not return a value');
        } catch (error) {
            if (error !== exit) {
                if (error instanceof CompiledWasmError) throw error;
                fail(error instanceof WebAssembly.RuntimeError ? 'wasm-trap' : 'host-error', errorText(error));
            }
        }
        checkMemory();
        debug?.finish();
        const result = {...snapshot(), ...simulationSnapshot(), exitCode};
        if (file && exitCode === 0) result.workspace = file.snapshot();
        if (mos) {
            const screen = mos.snapshot();
            if (screen) result.screen = screen;
        }
        if (live) Object.assign(result, live.snapshot());
        else if (electron) result.electron = electron.snapshot();
        result.text = latin1(result.stdout);
        return result;
    } catch (error) {
        const details = snapshot();
        try { Object.assign(details, simulationSnapshot()); } catch { /* Retain the original execution failure. */ }
        if (error instanceof CompiledWasmError) {
            Object.assign(error, details);
            throw error;
        }
        throw new CompiledWasmError('host-error', errorText(error), details);
    } finally {
        if (ownedHost) host.dispose();
    }
}
