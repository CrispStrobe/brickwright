// SPDX-License-Identifier: BSD-3-Clause
import {detokenizeBbc} from './detokenize.mjs';

export const SDLIDE_DEBUG_STATUS = '/tmp/sdldebug.dat';
export const SDLIDE_DEBUG_COMMAND = '/tmp/sdldebug.cmd';
const STATUS_WORD = 0, COMMAND_WORD = 1, PRELUDE_BYTES = 512;
const RUNNING = 1, PAUSED = 2, FINISHED = 3;
const PAUSE = 1, CONTINUE = 2, STEP = 3, STOP = 4, RUN_TO_RANGE = 5;

export function sdlideDebugMailbox(buffer) {
    if (typeof SharedArrayBuffer !== 'function' || !(buffer instanceof SharedArrayBuffer) || buffer.byteLength !== 16)
        throw new TypeError('SDLIDE debugging requires a 16-byte SharedArrayBuffer');
    return new BigInt64Array(buffer);
}

export function readSDLIDEDebugStatus(mailbox) {
    const word = Atomics.load(mailbox, STATUS_WORD);
    if (word === 0n) return null;
    const bytes = new Uint8Array(10);
    const view = new DataView(bytes.buffer);
    view.setInt32(0, Number(BigInt.asIntN(32, word)), true);
    view.setInt32(4, -1, true); // No error-line offset in the portable status.
    view.setUint16(8, Number(word >> 32n), true);
    return bytes;
}

export function writeSDLIDEDebugCommand(mailbox, bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, 8);
    Atomics.store(mailbox, COMMAND_WORD, view.getBigInt64(0, true));
    Atomics.notify(mailbox, COMMAND_WORD);
}

export function prepareSDLIDEDebugProgram(launch) {
    return prepareSDLIDEProgram(launch, false);
}

export function prepareSDLIDEProfileProgram(launch) {
    return prepareSDLIDEProgram(launch, true);
}

/** Preserve every program offset recorded by the editor. */
function prepareSDLIDEProgram({path, program}, profiling, startupRange) {
    if (!path.startsWith('/tmp/') || !path.endsWith('.tmp') || program.length <= PRELUDE_BYTES) return null;
    const length = program[0];
    if (length < 4 || program[length - 1] !== 13 || program[1] !== 0 || program[2] !== 0) return null;
    const entryLength = program[PRELUDE_BYTES];
    if (entryLength < 4 || program[PRELUDE_BYTES + entryLength - 1] !== 13) return null;
    const first = Uint8Array.of(...program.subarray(0, length), 0, 255, 255);
    const prelude = 'P% = ' + (profiling ? 'TRUE' : 'FALSE') + ' : CALL @lib$+"sdldebug"';
    if (detokenizeBbc(first).trim() !== prelude) return null;
    const bytes = Uint8Array.from(program);
    bytes.fill(32, 3, length - 1);
    // Legacy hosts allow 20 centiseconds for the editor's initial command.
    // A synchronized launch already has the command before PAGE moves.
    const wait = !profiling && startupRange === undefined;
    bytes.set(wait ? [0x0b, 32, 50, 48] : [0x0b, 32, 48], 3);
    const mode = profiling ? 'CRISP_BASIC_PROFILE' : 'CRISP_BASIC_DEBUG';
    const environment = {[mode]: '1', CRISP_BASIC_DEBUG_ENTRY_OFFSET: '512'};
    if (startupRange) {
        environment.CRISP_BASIC_DEBUG_RANGE_START = String(startupRange[0]);
        environment.CRISP_BASIC_DEBUG_RANGE_END = String(startupRange[1]);
    }
    return {program: bytes, environment};
}

function readRunRange(word) {
    const start = Number(BigInt.asIntN(32, word)), end = Number(word >> 32n);
    return start >= PRELUDE_BYTES && end > start ? [start - PRELUDE_BYTES, end - PRELUDE_BYTES] : null;
}

function sendCommand(runtime, word, state, profiling) {
    const low = Number(BigInt.asIntN(32, word)), high = Number(word >> 32n);
    if (low === -1) return runtime._crisp_sdl_debug_command(STOP);
    if (profiling) return true;
    if (high === 0x10000000) {
        if (low === 0) return state !== PAUSED || runtime._crisp_sdl_debug_command(CONTINUE);
        if (low === 1) return runtime._crisp_sdl_debug_command(state === PAUSED ? STEP : PAUSE);
    }
    const range = readRunRange(word);
    if (range) return runtime._crisp_sdl_debug_command(RUN_TO_RANGE, ...range);
    return true; // An unsupported command has no effect on the child.
}

/** Values are the interpreter's display strings. Reading them does not
 * evaluate BASIC expressions or read live variable storage. */
export function readSDLIDEWebVariables(runtime) {
    if (typeof runtime._crisp_sdl_debug_variables_epoch !== 'function' ||
        runtime._crisp_sdl_debug_state() !== PAUSED) return null;
    const epoch = runtime._crisp_sdl_debug_variables_epoch();
    if (!epoch || epoch % 2) return null;
    const length = runtime._crisp_sdl_debug_variables_length(), start = runtime._crisp_sdl_debug_variables();
    const heap = runtime.HEAPU8;
    if (!ArrayBuffer.isView(heap) || heap.BYTES_PER_ELEMENT !== 1 ||
        !Number.isInteger(start) || start < 0 || !Number.isInteger(length) ||
        length < 1 || length > 16384 || start + length > heap.length) return null;
    const bytes = new Uint8Array(heap.buffer, heap.byteOffset + start, length).slice();
    if (runtime._crisp_sdl_debug_state() !== PAUSED ||
        runtime._crisp_sdl_debug_variables_epoch() !== epoch) return null;
    const decoder = new TextDecoder();
    const variables = [];
    for (let offset = 1; offset < bytes.length;) {
        const name = bytes[offset++], value = bytes[offset++];
        const endOfName = offset + name, endOfValue = endOfName + value;
        if (!name || !value || endOfValue > bytes.length) return null;
        variables.push({name: decoder.decode(bytes.subarray(offset, endOfName)),
            value: decoder.decode(bytes.subarray(endOfName, endOfValue))});
        offset = endOfValue;
    }
    return {variables, limited: Boolean(bytes[0])};
}

/** Copy the immutable report after the BASIC worker publishes completion. */
export function readSDLIDEWebProfile(runtime) {
    if (runtime._crisp_sdl_debug_state?.() !== FINISHED || !runtime._crisp_sdl_profile_enabled?.()) return null;
    const start = runtime._crisp_sdl_profile_records(), count = runtime._crisp_sdl_profile_count();
    const length = count * 16, heap = runtime.HEAPU8;
    if (!ArrayBuffer.isView(heap) || heap.BYTES_PER_ELEMENT !== 1 ||
        !Number.isInteger(start) || start < 0 || !Number.isInteger(count) ||
        count < 0 || count > 4096 || start + length > heap.length) return null;
    const view = new DataView(heap.buffer, heap.byteOffset + start, length);
    const lines = [];
    for (let index = 0; index < count; index++) {
        const offset = index * 16;
        const statements = view.getUint32(offset + 4, true);
        if (statements) lines.push({row: index + 1, line: view.getUint32(offset, true),
            statements, elapsedMs: view.getFloat64(offset + 8, true)});
    }
    return {lines, unattributedMs: runtime._crisp_sdl_profile_unattributed(),
        limited: Boolean(runtime._crisp_sdl_profile_limited())};
}

/** A host owns one mailbox per editor and binds it to its current debug
 * child. The returned disconnect function is safe to call again. */
export function createSDLIDEWebDebugger({onVariables, onProfile} = {}) {
    if (onVariables !== undefined && typeof onVariables !== 'function')
        throw new TypeError('onVariables must be a function');
    if (onProfile !== undefined && typeof onProfile !== 'function')
        throw new TypeError('onProfile must be a function');
    const buffer = new SharedArrayBuffer(16);
    const mailbox = sdlideDebugMailbox(buffer);
    let disconnect, startupRangeCommand;
    return {
        editorOptions: {sdlideDebugMailbox: buffer},
        reset() {
            disconnect?.();
            Atomics.store(mailbox, COMMAND_WORD, 0n);
            startupRangeCommand = 0n;
        },
        // Call after the editor finishes processing its launch action.
        prepareDebugProgram(launch) {
            const command = Atomics.load(mailbox, COMMAND_WORD);
            const range = readRunRange(command);
            const prepared = prepareSDLIDEProgram(launch, false, range);
            if (prepared && startupRangeCommand !== undefined) startupRangeCommand = range ? command : 0n;
            return prepared;
        },
        connect(runtime, {profiling = false} = {}) {
            disconnect?.();
            if (typeof runtime._crisp_sdl_debug_state !== 'function' ||
                typeof runtime._crisp_sdl_debug_position !== 'function' ||
                typeof runtime._crisp_sdl_debug_command !== 'function')
                throw new Error('SDLIDE debugging requires an SDL web runtime with interpreter debugger controls');
            if (profiling && typeof runtime._crisp_sdl_profile_enabled !== 'function')
                throw new Error('SDLIDE profiling requires an SDL web runtime with interpreter profiling');
            if (startupRangeCommand === undefined) Atomics.store(mailbox, COMMAND_WORD, 0n);
            else if (startupRangeCommand) {
                // The child already starts with this range. A command written
                // during startup still needs to reach the child.
                Atomics.compareExchange(mailbox, COMMAND_WORD, startupRangeCommand, 0n);
            }
            startupRangeCommand = undefined;
            let heartbeat = 0, variableEpoch = 0;
            function forwardCommand(state, command) {
                if (!command || (state !== RUNNING && state !== PAUSED) || !sendCommand(runtime, command, state, profiling))
                    return command;
                Atomics.compareExchange(mailbox, COMMAND_WORD, command, 0n);
                Atomics.notify(mailbox, COMMAND_WORD);
                return 0n;
            }
            async function watchCommands() {
                while (disconnect === close) {
                    const command = Atomics.load(mailbox, COMMAND_WORD);
                    const expected = command ? forwardCommand(runtime._crisp_sdl_debug_state(), command) : 0n;
                    // A rejected command waits for the next write or the heartbeat's retry.
                    if (disconnect === close) await Atomics.waitAsync(mailbox, COMMAND_WORD, expected).value;
                }
            }
            const timer = setInterval(() => {
                const state = runtime._crisp_sdl_debug_state();
                if (state === FINISHED) {
                    const report = profiling && onProfile ? readSDLIDEWebProfile(runtime) : null;
                    close();
                    if (profiling) onProfile?.(report);
                    return;
                }
                if (!state) return;
                heartbeat = (heartbeat + 2) & 255;
                const flags = heartbeat | (profiling ? 0x100 : 0) | (state === PAUSED ? 0x200 : 0);
                const position = PRELUDE_BYTES + runtime._crisp_sdl_debug_position();
                Atomics.store(mailbox, STATUS_WORD, (BigInt(flags) << 32n) | BigInt.asUintN(32, BigInt(position)));
                forwardCommand(state, Atomics.load(mailbox, COMMAND_WORD));
                if (onVariables) {
                    const epoch = state === PAUSED ? runtime._crisp_sdl_debug_variables_epoch?.() ?? 0 : 0;
                    if (epoch !== variableEpoch) {
                        const snapshot = epoch ? readSDLIDEWebVariables(runtime) : null;
                        if (!epoch || snapshot) {
                            variableEpoch = epoch;
                            onVariables(snapshot);
                        }
                    }
                }
            }, 25);
            function close() {
                clearInterval(timer);
                if (disconnect !== close) return;
                Atomics.store(mailbox, STATUS_WORD, 0n);
                Atomics.store(mailbox, COMMAND_WORD, 0n);
                Atomics.notify(mailbox, COMMAND_WORD);
                disconnect = undefined;
                if (variableEpoch) onVariables?.(null);
            }
            disconnect = close;
            if (typeof Atomics.waitAsync === 'function') watchCommands().catch(error => {
                close();
                queueMicrotask(() => { throw error; });
            });
            return close;
        }
    };
}
