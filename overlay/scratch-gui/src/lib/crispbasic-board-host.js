// SPDX-License-Identifier: BSD-3-Clause
// GUI-owned electrical adapter. The standalone CrispBASIC package has no
// dependency on bw-board or on the editor's circuit ownership protocol.
import {resolvePortableGpioController} from 'bw-board/portable-gpio.js';
import {transferI2c} from './circuit-i2c.js';
import {transferSpi} from './circuit-spi.js';

const MS_NS = 1000000n;
const BUS_TICK_NS = 5000n;
const BUS_TICKS_PER_TASK = 32;
const SAFE_NS = BigInt(Number.MAX_SAFE_INTEGER);
const MODES = Object.freeze(['input', 'output', 'input-pullup']);
// The engine owns verified board numbering, terminal availability and logic
// voltage. Keep the application adapter focused on run/clock ownership.
export const resolveCrispBasicPinMap = resolvePortableGpioController;

/** Fresh run host, constructed only after the GUI has acquired the Designer.
 * Keeps the circuit's component state and controls; FNmillis starts at zero
 * relative to the acquired board time. Never calls board.reset(), which would
 * revoke someone else's clock lease. Solver batches yield outside lease.run().
 * An OLED panel reserves enough steps for a full 1 KiB I²C upload and its
 * framing. Wired programs without one keep the standard solver budget.
 */
export function createCrispBasicBoardHost({board, signal, SimulationError, clock = null,
    maxTimeMs = 60000, maxSolverSteps = board?.getParts?.().some(part =>
        part.kind === 'ssd1306' || part.kind === 'sh1106') ? 262144 : 65536,
    maxTraceEvents = 4096,
    maxStepsPerBatch = 16, yieldTask = () => new Promise(resolve => setTimeout(resolve, 0)),
    onInvalidate = () => {}} = {}) {
    if (typeof SimulationError !== 'function') throw new TypeError('SimulationError constructor is required');
    const fail = (code, message) => { throw new SimulationError(code, message); };
    const limit = (value, minimum, maximum, name) => {
        if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
            throw new TypeError(`${name} must be an integer from ${minimum} to ${maximum}`);
        }
    };
    limit(maxTimeMs, 0, 0x7fffffff, 'maxTimeMs');
    limit(maxSolverSteps, 1, 1000000, 'maxSolverSteps');
    limit(maxTraceEvents, 1, 1000000, 'maxTraceEvents');
    limit(maxStepsPerBatch, 1, 128, 'maxStepsPerBatch');
    if (typeof yieldTask !== 'function') throw new TypeError('yieldTask must be a function');
    if (typeof onInvalidate !== 'function') throw new TypeError('onInvalidate must be a function');
    if (clock !== null && (!clock || ['run', 'isActive', 'release', 'completeStep'].some(name => typeof clock[name] !== 'function') ||
        typeof clock.nextBoundaryNs !== 'bigint')) throw new TypeError('Invalid coupled CAD clock');
    if (!signal || typeof signal.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function') {
        throw new TypeError('An AbortSignal is required');
    }
    if (signal.aborted) fail('disposed', 'BASIC circuit run was cancelled');
    for (const method of ['getTime', 'setPin', 'readPin', 'readAnalog', 'setPower', 'advanceToLive',
        'claimExternalClock', 'onChange', 'offChange']) {
        if (typeof board?.[method] !== 'function') fail('unavailable', `Circuit engine is missing ${method}`);
    }
    const mapping = resolveCrispBasicPinMap(board);
    const origin = board.getTime();
    if (typeof origin !== 'bigint' || origin < 0n || origin > SAFE_NS || typeof board.powered !== 'boolean') {
        fail('unavailable', 'The circuit has an invalid simulation clock or power state');
    }
    const parts = board.parts;
    const nets = board.nets;
    const oldPower = board.powered;
    const pinStates = new Map(mapping.pinMap.map(({pin, terminal}) => [pin, {terminal, mode: 'input', latch: 0}]));
    const serialPins = new Set();
    const controllerPrefix = `${String(mapping.controller.id).toLowerCase()}.`;
    const qualified = terminal => `${mapping.controller.id}.${terminal}`;
    const ownedPins = new Set(mapping.pinMap.map(({terminal}) => terminal.toLowerCase()));
    const trace = [];
    let serialInput = [];
    let i2cFrame = null;
    let lease, disposed = false, pending = false, internal = false, invalidated = false;
    let interfered = false, externalPowerChange = false;
    let lastTime = origin, solverSteps = 0, elapsedMs = 0, terminalFailure = null;
    let cleanupDone = false, cleanupFinished = false, disposalFailed = false, disposalFailure;
    let cleanupTask = null;
    const capabilities = Object.freeze({
        schemaVersion: 1, backend: 'brickwright-board-simulation', hardware: false,
        basicBridge: false, circuitPhysics: true, digitalPins: true, digitalToggle: true,
        analogPins: false, pwm: false, interrupts: false, i2cByteTransfer: true, i2cCombinedTransfer: true, spiMode0: true,
        clock: 'explicit-integer-milliseconds', digitalRead: 'solved-electrical-level',
        outputLatch: 'per-run-retained-electrical-level',
        cadPhysics: Boolean(clock), ...(clock ? {mechanicalStepMs: 5, mechanicalFeedback: 'last-completed-step'} : {}),
        floatingInputs: 'solver-default', pinModes: MODES, ...mapping,
        limits: Object.freeze({maxTimeMs, maxSolverSteps, maxTraceEvents, maxStepsPerBatch})
    });
    const topologyCurrent = () => board.parts === parts && board.nets === nets && !invalidated;
    const changed = event => {
        let message;
        if (event?.type === 'netlist' || event?.type === 'reset') {
            invalidated = true;
            message = 'The circuit changed; BASIC stopped';
        } else if (!internal && event?.type === 'pin') {
            interfered = true;
            const terminal = String(event.detail?.pin).toLowerCase();
            ownedPins.delete(terminal);
            if (terminal.startsWith(controllerPrefix)) {
                const pad = terminal.slice(controllerPrefix.length);
                ownedPins.delete(pad);
                for (const active of serialPins) {
                    if (active.toLowerCase() === pad) serialPins.delete(active);
                }
            }
            message = 'Another controller changed a circuit pin; BASIC stopped';
        } else if (!internal && event?.type === 'power' && !board.powered) {
            // The Designer can acknowledge Sim mode after the host powers the board.
            // That repeated power-on leaves the powered run intact.
            interfered = true;
            externalPowerChange = true;
            message = 'Circuit power changed; BASIC stopped';
        }
        if (!message || disposed) return;
        try { onInvalidate(new Error(message)); } catch (error) {
            if (!disposalFailed) { disposalFailed = true; disposalFailure = error; }
            try { dispose(); } catch { /* Retained for the parent disposer. */ }
        }
    };
    const ready = () => {
        if (disposed || signal.aborted) fail('disposed', 'BASIC circuit run was cancelled or disposed');
        if (terminalFailure) throw terminalFailure;
        if (!lease?.isActive() || !topologyCurrent() || interfered || board.getTime() !== lastTime) {
            fail('unavailable', 'The circuit changed or its simulation clock was replaced; run BASIC again');
        }
    };
    const budgetFailure = (code, message) => {
        terminalFailure = new SimulationError(code, message);
        throw terminalFailure;
    };
    const reserve = () => {
        if (trace.length >= maxTraceEvents) budgetFailure('trace-limit', 'BASIC circuit trace limit reached');
    };
    const record = (type, fields = {}) => trace.push(Object.freeze({sequence: trace.length + 1,
        atMs: elapsedMs, type, ...fields}));
    const synchronous = action => {
        ready();
        internal = true;
        try { return lease.run(action); } finally {
            internal = false;
            // Board change observers may synchronously cancel this request.
            // Mark it disposed immediately, then release drives only after
            // lease.run has unwound; nested lease work is correctly refused.
            if (disposed && !cleanupDone) dispose();
        }
    };
    const validateReceipt = (receipt, started, target, steps) => {
        const processed = board.getTime();
        if (!receipt || receipt.startedTimeNs !== started.toString() || receipt.requestedTimeNs !== target.toString() ||
            typeof processed !== 'bigint' || processed < started || processed > target ||
            receipt.processedTimeNs !== processed.toString() || receipt.completed !== (processed === target) ||
            receipt.maxSteps !== steps || !Number.isSafeInteger(receipt.steps) || receipt.steps < 0 || receipt.steps > steps ||
            (target > started && (processed <= started || receipt.steps === 0)) ||
            (target === started && (processed !== started || receipt.steps !== 0))) {
            throw new Error('Circuit solver returned an invalid advancement receipt');
        }
        lastTime = processed;
        solverSteps += receipt.steps;
        elapsedMs = Number((processed - origin) / MS_NS);
        ready();
    };
    const checkTarget = target => {
        if (target - origin > BigInt(maxTimeMs) * MS_NS || target > SAFE_NS) {
            budgetFailure('time-limit', 'BASIC circuit simulation time limit reached');
        }
    };
    const advance = async target => {
        checkTarget(target);
        while (lastTime < target) {
            ready();
            const remaining = maxSolverSteps - solverSteps;
            if (remaining <= 0) budgetFailure('solver-limit', 'BASIC circuit solver step limit reached');
            const batch = Math.min(maxStepsPerBatch, remaining);
            const started = lastTime;
            const boundary = clock?.nextBoundaryNs;
            if (clock && (typeof boundary !== 'bigint' || boundary <= started)) {
                throw new Error('The CAD clock returned an invalid boundary');
            }
            const until = clock && boundary < target ? boundary : target;
            const receipt = synchronous(() => board.advanceToLive(until, {maxSteps: batch}));
            validateReceipt(receipt, started, until, batch);
            if (clock && receipt.completed && lastTime === boundary) {
                // Electrical charge accumulated across all sub-millisecond
                // solver steps and all BASIC pin writes in this interval.
                // Mechanics consumes it once, then returns shaft/sensor
                // feedback before BASIC can observe the completed delay.
                await clock.completeStep(synchronous);
                ready();
            }
            if (!receipt.completed) {
                if (solverSteps >= maxSolverSteps) budgetFailure('solver-limit', 'BASIC circuit solver step limit reached');
                await yieldTask();
                ready();
            }
        }
    };
    const checkInstant = () => {
        const started = lastTime;
        const receipt = synchronous(() => board.advanceToLive(started, {maxSteps: 1}));
        validateReceipt(receipt, started, started, 1);
    };
    const pin = id => {
        ready();
        if (pending) fail('unavailable', 'A BASIC circuit delay is already pending');
        if (!Number.isSafeInteger(id) || !pinStates.has(id)) fail('invalid-pin', `Unknown logical circuit pin: ${String(id)}`);
        return pinStates.get(id);
    };
    const dispose = () => {
        disposed = true;
        if (internal) return;
        if (cleanupDone) {
            if (disposalFailed) throw disposalFailure;
            return;
        }
        cleanupDone = true;
        const attempt = action => {
            try { action(); } catch (error) {
                if (!disposalFailed) { disposalFailed = true; disposalFailure = error; }
            }
        };
        attempt(() => signal.removeEventListener('abort', abort));
        attempt(() => board.offChange(changed));
        let owns = false;
        attempt(() => { owns = lease?.isActive() && topologyCurrent(); });
        // A reset/replacement invalidates the lease. Its new owner must not
        // receive the old run's final writes or power change.
        if (owns) {
            for (const {terminal} of pinStates.values()) {
                if (ownedPins.has(terminal.toLowerCase())) {
                    attempt(() => lease.run(() => board.setPin(terminal, 'input', false)));
                }
                if (serialPins.has(terminal)) {
                    attempt(() => lease.run(() => board.setPin(qualified(terminal), 'input', false)));
                }
            }
            // A user who has just turned the circuit off keeps that choice.
            if (board.powered && !externalPowerChange) attempt(() => lease.run(() => board.setPower(oldPower)));
        }
        let released;
        attempt(() => { released = lease?.release(); });
        if (released && typeof released.then === 'function') {
            cleanupTask = Promise.resolve(released).then(() => {
                cleanupFinished = true;
            }, error => {
                cleanupFinished = true;
                if (!disposalFailed) { disposalFailed = true; disposalFailure = error; }
            });
        } else cleanupFinished = true;
        if (disposalFailed) throw disposalFailure;
    };
    const abort = () => { try { dispose(); } catch { /* The parent invokes dispose too; no deferred effect may survive. */ } };

    try {
        // A coupled CAD clock already owns the board. Borrow that exact lease,
        // and release its mechanics only after our GPIO cleanup has unwound.
        lease = clock || board.claimExternalClock();
        if (!lease || ['run', 'isActive', 'release'].some(name => typeof lease[name] !== 'function')) {
            throw new Error('Circuit engine returned an invalid clock lease');
        }
        board.onChange(changed);
        signal.addEventListener('abort', abort, {once: true});
        ready();
        checkInstant();
        for (const {terminal} of pinStates.values()) synchronous(() => board.setPin(terminal, 'input', false));
        synchronous(() => board.setPower(true));
        checkInstant();
    } catch (error) {
        try { dispose(); } catch { /* Preserve the original initialization failure. */ }
        throw error;
    }

    const isOctet = value => Number.isInteger(value) && value >= 0 && value <= 255;
    const validAddress = address => Number.isInteger(address) && address >= 8 && address <= 119;

    const runSerial = async (mode, pads, operation) => {
        if (new Set(pads).size !== pads.length || pads.some(pad => pad.mode !== 'input')) {
            fail('invalid-mode', 'Serial transfer requires distinct, available pads in input mode');
        }
        reserve();
        pending = true;
        const driven = new Set();
        try {
            checkInstant();
            let ticks = 0;
            // Qualified pins force actual solves, including pulls and connected loads.
            return await operation({
                drive: (target, high) => {
                    driven.add(target);
                    serialPins.add(target.terminal);
                    synchronous(() => board.setPin(qualified(target.terminal), mode, high));
                },
                read: target => synchronous(() => board.readPin(qualified(target.terminal))),
                tick: async () => {
                    await advance(lastTime + BUS_TICK_NS);
                    if (++ticks % BUS_TICKS_PER_TASK === 0) {
                        await yieldTask();
                        ready();
                    }
                }
            });
        } catch (error) {
            if (clock && !disposed) terminalFailure = error;
            throw error;
        } finally {
            try {
                if (!disposed && !interfered && !terminalFailure && topologyCurrent()) {
                    for (const target of driven) {
                        synchronous(() => board.setPin(qualified(target.terminal), 'input', false));
                        serialPins.delete(target.terminal);
                    }
                }
            } finally { pending = false; }
        }
    };
    const i2c = async (sclId, sdaId, address, output, inputLength) => {
        const scl = pin(sclId), sda = pin(sdaId);
        return runSerial('opendrain', [scl, sda], io => transferI2c(io, scl, sda, address, output, inputLength));
    };

    const transferI2cFrame = async (pins, address, output, readCount) => {
        const data = await i2c(pins >> 7, pins & 127, address, output, readCount);
        record('i2c-transfer', {pins, address, output: Object.freeze(output), readCount,
            result: Array.isArray(data) ? Object.freeze(data) : data});
        return data;
    };
    // Headers in the reserved address range stage octets without driving
    // either line. Commit consumes the run-local frame before doing any I/O.
    const extendedI2c = async (pins, header, payload, third) => {
        const frame = i2cFrame;
        i2cFrame = null;
        if (pins > 16383 || third) fail('invalid-level', 'Invalid extended I2C frame');
        if (header === 256) {
            const address = payload >> 8, writeCount = (payload >> 4) & 15, readCount = payload & 15;
            if (!validAddress(address) || writeCount > 9 || (pins >> 7) === (pins & 127))
                fail('invalid-level', 'Invalid extended I2C address, pins or byte count');
            pin(pins >> 7);
            pin(pins & 127);
            i2cFrame = {pins, address, writeCount, readCount, output: []};
            return [];
        }
        if (!frame || frame.pins !== pins) fail('invalid-level', 'No matching I2C frame');
        if (header === 259 && payload === 0 && frame.output.length === frame.writeCount)
            return transferI2cFrame(pins, frame.address, frame.output, frame.readCount);
        const octets = header === 257 ? [payload >> 8, payload & 255] :
            header === 258 && payload <= 255 ? [payload] : [];
        if (!octets.length || frame.output.length + octets.length > frame.writeCount)
            fail('invalid-level', 'Unexpected I2C frame octets or incomplete commit');
        frame.output.push(...octets);
        i2cFrame = frame;
        return [];
    };

    return Object.freeze({
        get state() { return disposed ? 'disposed' : 'ready'; },
        // `state` changes immediately inside a solver callback. Model edits
        // must wait until all synchronous pin/clock cleanup has unwound;
        // dispose() still reports any retained failure after completion.
        get cleanupComplete() { return cleanupFinished; },
        // The WASM host contract deliberately requires synchronous dispose().
        // GPIO is released in that call; the GUI separately awaits CAD's paused
        // worker and keeps the shared Circuit reserved until it has settled.
        async whenDisposed() {
            if (internal) await Promise.resolve();
            try {dispose();} catch { /* Report it after the clock settles too. */ }
            await cleanupTask;
            if (disposalFailed) throw disposalFailure;
        },
        capabilities,
        get trace() { return Object.freeze(trace.slice()); },
        get solverSteps() { return solverSteps; },
        pinMode(id, mode) {
            const target = pin(id);
            if (!MODES.includes(mode)) fail('invalid-mode', `Pin mode must be one of: ${MODES.join(', ')}`);
            reserve();
            synchronous(() => board.setPin(target.terminal, mode === 'output' ? 'pushpull' : mode, target.latch === 1));
            checkInstant();
            target.mode = mode;
            record('pin-mode', {pin: id, terminal: target.terminal, mode});
        },
        digitalWrite(id, value) {
            const target = pin(id);
            if (value !== 0 && value !== 1) fail('invalid-level', 'Digital level must be 0 or 1');
            if (target.mode !== 'output') fail('pin-not-output', `Pin ${id} is not configured as an output`);
            reserve();
            synchronous(() => board.setPin(target.terminal, 'pushpull', value === 1));
            checkInstant();
            target.latch = value;
            record('digital-write', {pin: id, terminal: target.terminal, value});
        },
        digitalToggle(id) {
            const target = pin(id);
            if (target.mode !== 'output') fail('pin-not-output', `Pin ${id} is not configured as an output`);
            reserve();
            // A clamped net can read low while the output request is high.
            // Toggle the retained electrical request, never the solved net.
            const value = 1 - target.latch;
            synchronous(() => board.setPin(target.terminal, 'pushpull', value === 1));
            checkInstant();
            target.latch = value;
            record('digital-toggle', {pin: id, terminal: target.terminal, value});
        },
        digitalRead(id) {
            const target = pin(id);
            reserve();
            checkInstant();
            const voltage = synchronous(() => board.readAnalog(target.terminal));
            const value = synchronous(() => board.readPin(target.terminal));
            if (!Number.isFinite(voltage) || (value !== 0 && value !== 1)) throw new Error('Circuit solver returned an invalid pin reading');
            record('digital-read', {pin: id, terminal: target.terminal, value});
            return value;
        },
        async delay(milliseconds) {
            ready();
            if (pending) fail('unavailable', 'A BASIC circuit delay is already pending');
            if (!Number.isSafeInteger(milliseconds) || milliseconds < 0 || milliseconds > 0x7fffffff) {
                fail('invalid-time', 'Delay must be an integer from 0 to 2147483647 milliseconds');
            }
            const fromMs = elapsedMs;
            const target = lastTime + BigInt(milliseconds) * MS_NS;
            checkTarget(target);
            reserve();
            pending = true;
            try {
                checkInstant();
                await advance(target);
                record('delay', {fromMs, milliseconds});
            } catch (error) {
                // A failed mechanical reply cannot be retried against an already
                // consumed torque integral, even if BASIC traps the host error.
                if (clock && !disposed) terminalFailure = error;
                throw error;
            } finally { pending = false; }
        },
        async i2cByte(sclId, sdaId, address, octet) {
            if (!validAddress(address) || (octet !== undefined && !isOctet(octet))) {
                fail('invalid-level', 'Expected a 7-bit I2C address and optional octet');
            }
            serialInput = [];
            i2cFrame = null;
            const reading = octet === undefined;
            const data = await i2c(sclId, sdaId, address, reading ? [] : [octet], Number(reading));
            const result = Array.isArray(data) ? (reading ? data[0] : 0) : data;
            record(reading ? 'i2c-read' : 'i2c-write', {scl: sclId, sda: sdaId, address, octet, result});
            return result;
        },
        async serialTransfer(kind, pins, command, third = 0) {
            ready();
            if (pending) fail('unavailable', 'A circuit operation is pending');
            serialInput = [];
            if (!Number.isSafeInteger(pins) || pins < 0 || !Number.isSafeInteger(command) || command < 0) {
                i2cFrame = null;
                fail('invalid-level', 'Expected packed serial pins and frame');
            }
            const header = Math.floor(command / 65536), first = (command >>> 8) & 255, second = command & 255;
            let data;
            if (kind === 'i2c' && header >= 256 && header <= 259) {
                data = await extendedI2c(pins, header, first * 256 + second, third);
            } else if (kind === 'i2c') {
                i2cFrame = null;
                const address = Math.floor(header / 64), writeCount = (header >> 4) & 3, readCount = header & 15;
                if (pins > 16383 || !validAddress(address) || !isOctet(third) || (writeCount < 3 && third) ||
                    (!writeCount && !readCount) || (writeCount < 2 && second) || (!writeCount && first)) {
                    fail('invalid-level', 'Expected up to three I2C write bytes and fifteen read bytes');
                }
                const output = [first, second, third].slice(0, writeCount);
                data = await transferI2cFrame(pins, address, output, readCount);
            } else if (kind === 'spi') {
                i2cFrame = null;
                // MISO equal to SCK is reserved for a write-only paired matrix frame.
                const clock = pins >>> 21, receive = pins & 127;
                const pairWrite = receive === clock && header >= 1 && header <= 15;
                if (pins > 0xfffffff || header > 256) fail('invalid-level', 'Invalid SPI frame');
                const clk = pin(clock), mosi = pin((pins >>> 14) & 127);
                const cs = pin((pins >>> 7) & 127), miso = pairWrite || receive === 127 ? null : pin(receive);
                const output = pairWrite ? [header, second, header, first] :
                    (header === 256 ? [first, second] : [first, second, header]);
                const pads = miso ? [clk, mosi, miso, cs] : [clk, mosi, cs];
                data = await runSerial('pushpull', pads, io => transferSpi(io, clk, mosi, miso, cs, output));
                record('spi-transfer', {pins, output: Object.freeze(output), result: Object.freeze(data)});
            } else {
                fail('invalid-operation', 'Unknown serial protocol');
            }
            if (!Array.isArray(data)) return data;
            serialInput = data;
            return 0;
        },
        serialResult(index) {
            ready();
            if (pending) fail('unavailable', 'A circuit operation is pending');
            if (!Number.isInteger(index) || index < 0 || index >= serialInput.length) {
                fail('invalid-level', 'Serial frame has no byte at that index');
            }
            return serialInput[index];
        },
        millis() {
            ready();
            if (pending) fail('unavailable', 'A BASIC circuit delay is already pending');
            return elapsedMs;
        },
        dispose
    });
}
