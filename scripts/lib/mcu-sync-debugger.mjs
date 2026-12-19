// SPDX-License-Identifier: BSD-3-Clause
/**
 * Synchronized circuit-wide MCU debugger (`MCU-SYNC-BREAKPOINTS`) and
 * schematic-driven C HAL pin-map exporter (`pin_map.h`).
 *
 * Zero external dependencies, browser- and Node-safe.
 */

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function normalizeFilePath (file) {
    return String(file ?? '').trim().replace(/\\/g, '/');
}

function normalizeLineNumber (line) {
    const n = Number(line);
    if (!Number.isInteger(n) || n < 1) {
        throw new RangeError(`Breakpoint line must be a positive integer, got: ${line}`);
    }
    return n;
}

function breakpointKey (file, line) {
    return `${file}:${line}`;
}

function cloneValue (value) {
    if (value === null || value === undefined || typeof value !== 'object') {
        return value;
    }
    if (Array.isArray(value)) {
        return value.map(cloneValue);
    }
    if (ArrayBuffer.isView(value)) {
        return Array.from(value);
    }
    const out = {};
    for (const [k, v] of Object.entries(value)) {
        out[k] = cloneValue(v);
    }
    return out;
}

function normalizeLocation (raw, fallback) {
    if (raw && typeof raw === 'object' && raw.file !== undefined && raw.line !== undefined) {
        return {
            file: normalizeFilePath(raw.file),
            line: Number(raw.line),
            ...(raw.pc !== undefined ? {pc: raw.pc} : {})
        };
    }
    if (fallback) {
        return {...fallback};
    }
    return {file: '', line: 0};
}

// ---------------------------------------------------------------------------
// 1. Live Pin Overlay Classification
// ---------------------------------------------------------------------------

export const PIN_OVERLAY_STYLES = Object.freeze({
    HIGH: Object.freeze({state: 'HIGH', color: '#16A34A'}),
    LOW: Object.freeze({state: 'LOW', color: '#2563EB'}),
    'Hi-Z': Object.freeze({state: 'Hi-Z', color: '#6B7280'}),
    PWM: Object.freeze({state: 'PWM', color: '#9333EA'}),
    ANALOG: Object.freeze({state: 'ANALOG', color: '#D97706'}),
    FAULT: Object.freeze({state: 'FAULT', color: '#DC2626'})
});

const SINGLE_PIN_KEYS = new Set([
    'voltage', 'v', 'vcc', 'vref', 'mode', 'state', 'direction', 'dir',
    'level', 'value', 'logic', 'pwm', 'dutyCycle', 'duty', 'frequencyHz', 'freqHz',
    'analog', 'adcValue', 'dacValue', 'hiZ', 'highZ', 'tristate', 'floating',
    'fault', 'faultReason', 'shortCircuit', 'overcurrent', 'currentMa', 'maxCurrentMa',
    'pin', 'name'
]);

function isPinTelemetryMap (input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return false;
    }
    const entries = Object.entries(input);
    if (entries.length === 0) {
        return false;
    }
    for (const [k, v] of entries) {
        if (SINGLE_PIN_KEYS.has(k)) {
            return false;
        }
        if (!v || typeof v !== 'object' || Array.isArray(v)) {
            return false;
        }
    }
    return true;
}

function classifySinglePinOverlay (telemetry) {
    if (!telemetry || typeof telemetry !== 'object') {
        return {
            state: 'Hi-Z',
            color: PIN_OVERLAY_STYLES['Hi-Z'].color,
            badge: 'Hi-Z'
        };
    }

    const mode = String(telemetry.mode ?? telemetry.state ?? '').trim().toLowerCase();
    const direction = String(telemetry.direction ?? telemetry.dir ?? '').trim().toLowerCase();
    const vcc = Number.isFinite(Number(telemetry.vcc ?? telemetry.vref)) && Number(telemetry.vcc ?? telemetry.vref) > 0
        ? Number(telemetry.vcc ?? telemetry.vref)
        : 3.3;
    const rawVoltage = telemetry.voltage ?? telemetry.v;
    const hasVoltage = rawVoltage !== undefined && rawVoltage !== null && Number.isFinite(Number(rawVoltage));
    const voltage = hasVoltage ? Number(rawVoltage) : NaN;

    const currentMa = Number(telemetry.currentMa);
    const maxCurrentMa = Number(telemetry.maxCurrentMa);
    const hasOvercurrentLimit = Number.isFinite(currentMa) && Number.isFinite(maxCurrentMa) && Math.abs(currentMa) > maxCurrentMa;
    const hasRailViolation = hasVoltage && (voltage < -0.5 || voltage > vcc + 0.5);

    // 1. FAULT always takes top priority (electrical safety / contention / rail violation)
    if (
        telemetry.fault === true ||
        (typeof telemetry.fault === 'string' && telemetry.fault.trim().length > 0) ||
        telemetry.shortCircuit === true ||
        telemetry.overcurrent === true ||
        mode === 'fault' ||
        mode === 'short' ||
        mode === 'contention' ||
        hasOvercurrentLimit ||
        hasRailViolation
    ) {
        const detail = typeof telemetry.fault === 'string' && telemetry.fault.trim()
            ? telemetry.fault.trim()
            : (telemetry.faultReason
                ? String(telemetry.faultReason)
                : (telemetry.shortCircuit ? 'short' : (telemetry.overcurrent || hasOvercurrentLimit ? 'overcurrent' : (hasRailViolation ? 'overvoltage' : 'fault'))));
        return {
            state: 'FAULT',
            color: PIN_OVERLAY_STYLES.FAULT.color,
            badge: 'FAULT',
            detail
        };
    }

    // 2. PWM (explicit mode or active duty cycle / frequency)
    const rawDuty = telemetry.dutyCycle ?? telemetry.duty;
    const hasDuty = rawDuty !== undefined && rawDuty !== null && Number.isFinite(Number(rawDuty));
    const rawFreq = telemetry.frequencyHz ?? telemetry.freqHz;
    const hasFreq = rawFreq !== undefined && rawFreq !== null && Number.isFinite(Number(rawFreq)) && Number(rawFreq) > 0;
    const isPwm =
        mode === 'pwm' ||
        telemetry.pwm === true ||
        (hasDuty && Number(rawDuty) > 0 && (Number(rawDuty) < 1 || (Number(rawDuty) > 1 && Number(rawDuty) < 100))) ||
        (hasFreq && hasDuty);

    if (isPwm) {
        let pct = null;
        if (hasDuty) {
            const d = Number(rawDuty);
            pct = d <= 1 ? Math.round(d * 100) : Math.round(Math.min(100, Math.max(0, d)));
        }
        return {
            state: 'PWM',
            color: PIN_OVERLAY_STYLES.PWM.color,
            badge: pct !== null ? `PWM ${pct}%` : 'PWM',
            ...(pct !== null ? {dutyPercent: pct} : {}),
            ...(hasFreq ? {frequencyHz: Number(rawFreq)} : {})
        };
    }

    // 3. Explicit Hi-Z / tri-state / floating input
    if (
        mode === 'hi-z' ||
        mode === 'hiz' ||
        mode === 'hi_z' ||
        mode === 'tristate' ||
        mode === 'tri-state' ||
        mode === 'floating' ||
        mode === 'input_floating' ||
        telemetry.hiZ === true ||
        telemetry.highZ === true ||
        telemetry.tristate === true ||
        telemetry.floating === true
    ) {
        return {
            state: 'Hi-Z',
            color: PIN_OVERLAY_STYLES['Hi-Z'].color,
            badge: 'Hi-Z'
        };
    }

    // 4. Explicit ANALOG (ADC / DAC)
    if (
        mode === 'analog' ||
        mode === 'adc' ||
        mode === 'dac' ||
        telemetry.analog === true ||
        telemetry.adcValue !== undefined ||
        telemetry.dacValue !== undefined
    ) {
        return {
            state: 'ANALOG',
            color: PIN_OVERLAY_STYLES.ANALOG.color,
            badge: hasVoltage ? `${voltage.toFixed(2)}V` : 'ANALOG',
            ...(hasVoltage ? {voltage} : {})
        };
    }

    // 5. Explicit digital logic level
    const rawLevel = telemetry.level ?? telemetry.logic ?? telemetry.value;
    if (rawLevel !== undefined && rawLevel !== null) {
        const levelStr = String(rawLevel).trim().toUpperCase();
        if (rawLevel === true || rawLevel === 1 || levelStr === '1' || levelStr === 'HIGH' || levelStr === 'H') {
            return {
                state: 'HIGH',
                color: PIN_OVERLAY_STYLES.HIGH.color,
                badge: 'HIGH',
                ...(hasVoltage ? {voltage} : {})
            };
        }
        if (rawLevel === false || rawLevel === 0 || levelStr === '0' || levelStr === 'LOW' || levelStr === 'L') {
            return {
                state: 'LOW',
                color: PIN_OVERLAY_STYLES.LOW.color,
                badge: 'LOW',
                ...(hasVoltage ? {voltage} : {})
            };
        }
    }

    // 6. Voltage-based classification (CMOS 30% / 70% thresholds; mid-rail -> ANALOG)
    if (hasVoltage) {
        if (voltage >= 0.7 * vcc) {
            return {
                state: 'HIGH',
                color: PIN_OVERLAY_STYLES.HIGH.color,
                badge: 'HIGH',
                voltage
            };
        }
        if (voltage <= 0.3 * vcc) {
            return {
                state: 'LOW',
                color: PIN_OVERLAY_STYLES.LOW.color,
                badge: 'LOW',
                voltage
            };
        }
        return {
            state: 'ANALOG',
            color: PIN_OVERLAY_STYLES.ANALOG.color,
            badge: `${voltage.toFixed(2)}V`,
            voltage
        };
    }

    // 7. Unconnected / undriven input fallback
    if (direction === 'input' || direction === 'in') {
        return {
            state: 'Hi-Z',
            color: PIN_OVERLAY_STYLES['Hi-Z'].color,
            badge: 'Hi-Z'
        };
    }

    return {
        state: 'Hi-Z',
        color: PIN_OVERLAY_STYLES['Hi-Z'].color,
        badge: 'Hi-Z'
    };
}

/**
 * Classify MCU pin telemetry into a color-coded live overlay state
 * (`HIGH` / `LOW` / `Hi-Z` / `PWM` / `ANALOG` / `FAULT` with hex color and badge text).
 *
 * Accepts either a single pin telemetry object or a `{ [pinName]: telemetry }` map.
 */
export function classifyPinOverlay (pinTelemetry) {
    if (isPinTelemetryMap(pinTelemetry)) {
        const result = {};
        for (const [pinName, telemetry] of Object.entries(pinTelemetry)) {
            result[pinName] = classifySinglePinOverlay(telemetry);
        }
        return result;
    }
    return classifySinglePinOverlay(pinTelemetry);
}

// ---------------------------------------------------------------------------
// 2. Synchronized Circuit-Wide MCU Debugger
// ---------------------------------------------------------------------------

/**
 * Create a synchronized MCU + analog/digital board debugger that steps both
 * engines in lockstep and freezes both at the exact instant a line breakpoint hits.
 *
 * @param {{ mcu: object, board?: object }} params
 */
export function createSyncedMcuDebugger ({mcu, board} = {}) {
    if (!mcu || (typeof mcu.step !== 'function' && typeof mcu.stepInstruction !== 'function')) {
        throw new TypeError('createSyncedMcuDebugger requires an `mcu` object with a `step` or `stepInstruction` method');
    }

    const breakpoints = new Map(); // key -> { file, line }
    let simTimeUs = Number.isFinite(Number(board?.getSimTimeUs?.())) ? Number(board.getSimTimeUs()) : 0;
    let paused = false;
    let pauseReason = null;
    let lastStepUs = 1;
    let totalSteps = 0;
    let lastLocation = normalizeLocation(mcu.getLocation?.(), {file: '', line: 0});
    let frozenSnapshot = null;

    function readMcuLocation (stepResult) {
        const fromGetter = typeof mcu.getLocation === 'function' ? mcu.getLocation() : null;
        lastLocation = normalizeLocation(fromGetter ?? stepResult, lastLocation);
        return {...lastLocation};
    }

    function readAnalogSnapshot () {
        if (!board) return {};
        if (typeof board.getAnalogSnapshot === 'function') {
            return cloneValue(board.getAnalogSnapshot());
        }
        if (typeof board.getSnapshot === 'function') {
            return cloneValue(board.getSnapshot());
        }
        if (typeof board.snapshot === 'function') {
            return cloneValue(board.snapshot());
        }
        return {};
    }

    function readPinStates () {
        const mcuPins = typeof mcu.getPinStates === 'function' ? cloneValue(mcu.getPinStates()) : {};
        const boardPins = typeof board?.getPinStates === 'function' ? cloneValue(board.getPinStates()) : {};
        const merged = {};
        const pinNames = new Set([...Object.keys(mcuPins || {}), ...Object.keys(boardPins || {})]);
        for (const pin of pinNames) {
            const mp = mcuPins && typeof mcuPins[pin] === 'object' ? mcuPins[pin] : {};
            const bp = boardPins && typeof boardPins[pin] === 'object' ? boardPins[pin] : {};
            merged[pin] = {...mp, ...bp};
        }
        return merged;
    }

    function captureSnapshot (reason, location) {
        const pinStates = readPinStates();
        const registers = typeof mcu.getRegisters === 'function' ? cloneValue(mcu.getRegisters()) : {};
        const variables = typeof mcu.getVariables === 'function' ? cloneValue(mcu.getVariables()) : {};
        const analogSnapshot = readAnalogSnapshot();
        return {
            paused: true,
            reason,
            location: {...location},
            simTimeUs,
            registers,
            variables,
            pinStates,
            analogSnapshot
        };
    }

    function freezeAt (reason, location) {
        paused = true;
        pauseReason = reason;
        if (typeof board?.freeze === 'function') {
            board.freeze();
        } else if (typeof board?.pause === 'function') {
            board.pause();
        }
        frozenSnapshot = captureSnapshot(reason, location);
        return cloneValue(frozenSnapshot);
    }

    function hasBreakpoint (file, line) {
        const normFile = normalizeFilePath(file);
        const normLine = Number(line);
        if (!normFile || !Number.isInteger(normLine) || normLine < 1) return false;
        return breakpoints.has(breakpointKey(normFile, normLine));
    }

    function advanceOneLockstep (stepUs) {
        const stepFn = typeof mcu.step === 'function' ? mcu.step.bind(mcu) : mcu.stepInstruction.bind(mcu);
        const stepResult = stepFn(stepUs);
        const dtUs = stepResult && Number.isFinite(Number(stepResult.elapsedUs)) && Number(stepResult.elapsedUs) >= 0
            ? Number(stepResult.elapsedUs)
            : stepUs;

        const mcuPins = typeof mcu.getPinStates === 'function' ? cloneValue(mcu.getPinStates()) : {};
        if (board) {
            if (typeof board.step === 'function') {
                board.step(dtUs, mcuPins);
            } else if (typeof board.advance === 'function') {
                board.advance(dtUs, mcuPins);
            }
        }

        simTimeUs += dtUs;
        totalSteps += 1;

        if (typeof mcu.syncInputs === 'function' && board) {
            mcu.syncInputs(readAnalogSnapshot());
        }

        const nextLocation = readMcuLocation(stepResult);
        const halted = Boolean(stepResult?.halted || mcu.isHalted?.());
        return {stepResult, dtUs, nextLocation, halted};
    }

    function setBreakpoint (file, line) {
        const normFile = normalizeFilePath(file);
        if (!normFile) {
            throw new TypeError('Breakpoint file must be a non-empty string');
        }
        const normLine = normalizeLineNumber(line);
        const entry = {file: normFile, line: normLine};
        breakpoints.set(breakpointKey(normFile, normLine), entry);
        return {...entry};
    }

    function clearBreakpoint (file, line) {
        const normFile = normalizeFilePath(file);
        const normLine = normalizeLineNumber(line);
        return breakpoints.delete(breakpointKey(normFile, normLine));
    }

    function listBreakpoints () {
        return Array.from(breakpoints.values())
            .map(bp => ({...bp}))
            .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
    }

    function runLoop ({maxSteps = 10000, stepUs = lastStepUs, skipInitialBreakpoint = false} = {}) {
        const limit = Number.isInteger(maxSteps) && maxSteps >= 0 ? maxSteps : 10000;
        const dt = Number.isFinite(Number(stepUs)) && Number(stepUs) > 0 ? Number(stepUs) : 1;
        lastStepUs = dt;

        if (typeof board?.resume === 'function') {
            board.resume();
        }
        paused = false;
        pauseReason = null;
        frozenSnapshot = null;

        let skipPreCheck = skipInitialBreakpoint;

        for (let i = 0; i < limit; i++) {
            if (mcu.isHalted?.()) {
                return freezeAt('halted', readMcuLocation());
            }

            const currentLoc = readMcuLocation();
            if (!skipPreCheck && hasBreakpoint(currentLoc.file, currentLoc.line)) {
                return freezeAt('breakpoint', currentLoc);
            }
            skipPreCheck = false;

            const {nextLocation, halted} = advanceOneLockstep(dt);

            if (hasBreakpoint(nextLocation.file, nextLocation.line)) {
                return freezeAt('breakpoint', nextLocation);
            }
            if (halted) {
                return freezeAt('halted', nextLocation);
            }
        }

        return freezeAt('max_steps', readMcuLocation());
    }

    function runUntilBreakpoint ({maxSteps = 10000, stepUs = lastStepUs} = {}) {
        return runLoop({
            maxSteps,
            stepUs,
            skipInitialBreakpoint: false
        });
    }

    function stepInstruction ({stepUs = lastStepUs} = {}) {
        const dt = Number.isFinite(Number(stepUs)) && Number(stepUs) > 0 ? Number(stepUs) : 1;
        lastStepUs = dt;

        if (mcu.isHalted?.()) {
            return freezeAt('halted', readMcuLocation());
        }

        if (typeof board?.resume === 'function') {
            board.resume();
        }

        const {nextLocation, halted} = advanceOneLockstep(dt);
        return freezeAt(halted ? 'halted' : 'step', nextLocation);
    }

    function continueRun ({maxSteps = 10000, stepUs = lastStepUs} = {}) {
        return runLoop({
            maxSteps,
            stepUs,
            skipInitialBreakpoint: paused && pauseReason === 'breakpoint'
        });
    }

    function getState () {
        const loc = readMcuLocation();
        if (paused && frozenSnapshot) {
            return cloneValue(frozenSnapshot);
        }
        return {
            paused,
            reason: pauseReason,
            location: loc,
            simTimeUs,
            totalSteps,
            registers: typeof mcu.getRegisters === 'function' ? cloneValue(mcu.getRegisters()) : {},
            variables: typeof mcu.getVariables === 'function' ? cloneValue(mcu.getVariables()) : {},
            pinStates: readPinStates(),
            analogSnapshot: readAnalogSnapshot()
        };
    }

    function getPinOverlays () {
        const states = paused && frozenSnapshot ? frozenSnapshot.pinStates : readPinStates();
        const overlays = {};
        for (const [pinName, telemetry] of Object.entries(states || {})) {
            overlays[pinName] = classifySinglePinOverlay(telemetry);
        }
        return overlays;
    }

    return {
        setBreakpoint,
        clearBreakpoint,
        listBreakpoints,
        runUntilBreakpoint,
        stepInstruction,
        continueRun,
        classifyPinOverlay,
        getPinOverlays,
        getState
    };
}

// ---------------------------------------------------------------------------
// 3. Schematic-Driven C HAL Pin-Map Exporter (`pin_map.h`)
// ---------------------------------------------------------------------------

const SUPPORTED_HAL_TARGETS = new Set(['avr', 'rp2040', 'stm32', 'esp32']);

const MCU_KIND_TO_TARGET = new Map([
    ['avr', 'avr'],
    ['atmega328p', 'avr'],
    ['atmega328', 'avr'],
    ['atmega2560', 'avr'],
    ['attiny85', 'avr'],
    ['arduino', 'avr'],
    ['arduino_uno', 'avr'],
    ['arduino_nano', 'avr'],
    ['arduino_mega', 'avr'],
    ['uno', 'avr'],
    ['nano', 'avr'],
    ['rp2040', 'rp2040'],
    ['rp2350', 'rp2040'],
    ['pico', 'rp2040'],
    ['pi_pico', 'rp2040'],
    ['pico2', 'rp2040'],
    ['stm32', 'stm32'],
    ['stm32f103', 'stm32'],
    ['stm32f401', 'stm32'],
    ['stm32g030', 'stm32'],
    ['esp32', 'esp32'],
    ['esp32_s3', 'esp32'],
    ['esp32_c3', 'esp32'],
    ['esp32s3', 'esp32'],
    ['esp32c3', 'esp32']
]);

const NON_GPIO_MCU_PINS = new Set([
    'vcc', 'vdd', 'vbus', 'vsys', 'vin', '3v3', '3v3_en', '5v', 'avcc', 'aref',
    'gnd', 'vss', 'agnd', 'dgnd', 'pgnd', 'reset', 'rst', 'nrst', 'run', 'en',
    'boot0', 'boot1', 'swdio', 'swclk', 'xtal1', 'xtal2', 'osc_in', 'osc_out', 'nc'
]);

const SERIES_PASSIVE_KINDS = new Set(['resistor', 'r', 'fuse', 'inductor', 'l', 'ferrite', 'jumper']);

const RAIL_KINDS = new Set([
    'vcc', 'vdd', 'power', 'rail', 'battery', 'cell', 'voltage_source', 'dc_source',
    'gnd', 'ground', 'earth', 'vss', 'dgnd', 'agnd', 'pgnd'
]);

const OUTPUT_PART_KINDS = new Set([
    'led', 'rgb_led', 'buzzer', 'piezo', 'speaker', 'relay', 'motor', 'dc_motor',
    'stepper', 'servo', 'solenoid', 'fan', 'neopixel', 'ws2812', 'seven_segment',
    '7seg', 'led_matrix', 'transistor', 'npn', 'pnp', 'mosfet', 'nmos', 'pmos'
]);

const INPUT_PULLUP_PART_KINDS = new Set([
    'button', 'pushbutton', 'switch', 'spst', 'spdt', 'dpdt', 'tact_switch',
    'dip_switch', 'rotary_encoder', 'keypad'
]);

const ANALOG_PART_KINDS = new Set([
    'potentiometer', 'pot', 'trimmer', 'thermistor', 'ldr', 'photoresistor',
    'photodiode', 'mic', 'microphone', 'analog_sensor'
]);

const GENERIC_TERMINAL_NAMES = new Set([
    'a', 'b', '1', '2', 'p1', 'p2', 't1', 't2', 'pin1', 'pin2', 'anode', 'cathode', 'pos', 'neg', 'plus', 'minus'
]);

function normalizeKind (kind) {
    return String(kind ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function sanitizeCIdent (raw) {
    const cleaned = String(raw ?? '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
    return cleaned || 'PIN';
}

function inferTargetFromPart (part) {
    const norm = normalizeKind(part?.kind);
    if (MCU_KIND_TO_TARGET.has(norm)) return MCU_KIND_TO_TARGET.get(norm);
    if (/^atmega|^attiny|^avr/.test(norm)) return 'avr';
    if (/^rp20|^rp23|^pico/.test(norm)) return 'rp2040';
    if (/^stm32/.test(norm)) return 'stm32';
    if (/^esp32/.test(norm)) return 'esp32';
    return null;
}

function isMcuPart (part) {
    if (!part) return false;
    const norm = normalizeKind(part.kind);
    return norm === 'mcu' || inferTargetFromPart(part) !== null;
}

function getWireEndpoint (ep) {
    if (!ep || typeof ep !== 'object') return null;
    const part = String(ep.part ?? ep.partId ?? '').trim();
    const terminal = String(ep.terminal ?? ep.pin ?? ep.name ?? '').trim();
    if (!part || !terminal) return null;
    return {part, terminal};
}

function inferRoleAndDirection (part, terminal) {
    const kind = normalizeKind(part?.kind);
    const termLower = String(terminal ?? '').trim().toLowerCase();
    const termIdent = sanitizeCIdent(terminal);

    if (OUTPUT_PART_KINDS.has(kind)) {
        const role = (!GENERIC_TERMINAL_NAMES.has(termLower) && termIdent) ? termIdent : 'OUT';
        return {role, direction: 'OUTPUT'};
    }
    if (INPUT_PULLUP_PART_KINDS.has(kind)) {
        const role = (!GENERIC_TERMINAL_NAMES.has(termLower) && termIdent) ? termIdent : 'IN';
        return {role, direction: 'INPUT_PULLUP'};
    }
    if (ANALOG_PART_KINDS.has(kind) || termLower === 'wiper' || termLower === 'adc' || termLower === 'ain') {
        return {role: 'ADC', direction: 'ANALOG'};
    }
    if (termLower === 'echo' || termLower === 'rx' || termLower === 'miso' || termLower === 'int' || termLower === 'irq' || termLower === 'in' || termLower === 'input') {
        return {role: termIdent, direction: 'INPUT'};
    }
    if (termLower === 'trig' || termLower === 'tx' || termLower === 'mosi' || termLower === 'sck' || termLower === 'clk' || termLower === 'cs' || termLower === 'ss' || termLower === 'rst' || termLower === 'en' || termLower === 'dc' || termLower === 'rs' || termLower === 'pwm' || termLower === 'out' || termLower === 'output') {
        return {role: termIdent, direction: 'OUTPUT'};
    }
    if (termLower === 'sda' || termLower === 'scl') {
        return {role: termIdent, direction: 'INPUT'};
    }
    const role = (!GENERIC_TERMINAL_NAMES.has(termLower) && termIdent) ? termIdent : 'IO';
    return {role, direction: 'OUTPUT'};
}

function parseGpioForTarget (mcuPin, target) {
    const raw = String(mcuPin ?? '').trim().toUpperCase();

    if (target === 'avr') {
        // Explicit AVR port/bit: PB5, PC0, PD2
        const portMatch = raw.match(/^P([A-L])([0-7])$/);
        if (portMatch) {
            const port = portMatch[1];
            const bit = Number(portMatch[2]);
            return {
                gpio: `P${port}${bit}`,
                port,
                bit,
                ddrReg: `DDR${port}`,
                portReg: `PORT${port}`,
                pinReg: `PIN${port}`
            };
        }
        // Analog A0..A5 -> PC0..PC5
        const analogMatch = raw.match(/^A([0-5])$/);
        if (analogMatch) {
            const bit = Number(analogMatch[1]);
            return {
                gpio: `PC${bit}`,
                port: 'C',
                bit,
                ddrReg: 'DDRC',
                portReg: 'PORTC',
                pinReg: 'PINC'
            };
        }
        // Arduino Uno/Nano digital D0..D13 or numeric 0..13
        const digMatch = raw.match(/^(?:D|GPIO|IO)?(\d+)$/);
        if (digMatch) {
            const num = Number(digMatch[1]);
            if (num >= 0 && num <= 7) {
                return {gpio: `PD${num}`, port: 'D', bit: num, ddrReg: 'DDRD', portReg: 'PORTD', pinReg: 'PIND'};
            }
            if (num >= 8 && num <= 13) {
                const bit = num - 8;
                return {gpio: `PB${bit}`, port: 'B', bit, ddrReg: 'DDRB', portReg: 'PORTB', pinReg: 'PINB'};
            }
            if (num >= 14 && num <= 19) {
                const bit = num - 14;
                return {gpio: `PC${bit}`, port: 'C', bit, ddrReg: 'DDRC', portReg: 'PORTC', pinReg: 'PINC'};
            }
        }
        return null;
    }

    if (target === 'rp2040') {
        const adcMatch = raw.match(/^ADC([0-3])$/);
        if (adcMatch) {
            const num = 26 + Number(adcMatch[1]);
            return {gpio: `${num}U`, gpioNum: num};
        }
        const gpMatch = raw.match(/^(?:GPIO|GP|IO|D)?(\d+)$/);
        if (gpMatch) {
            const num = Number(gpMatch[1]);
            if (num >= 0 && num <= 29) {
                return {gpio: `${num}U`, gpioNum: num};
            }
        }
        return null;
    }

    if (target === 'stm32') {
        const stmMatch = raw.match(/^P([A-K])(\d{1,2})$/);
        if (stmMatch) {
            const port = stmMatch[1];
            const bit = Number(stmMatch[2]);
            if (bit >= 0 && bit <= 15) {
                return {
                    gpio: `GPIO_PIN_${bit}`,
                    port: `GPIO${port}`,
                    portLetter: port,
                    bit
                };
            }
        }
        return null;
    }

    if (target === 'esp32') {
        const espMatch = raw.match(/^(?:GPIO_NUM_|GPIO|IO|D)?(\d+)$/);
        if (espMatch) {
            const num = Number(espMatch[1]);
            if (num >= 0 && num <= 48) {
                return {gpio: `GPIO_NUM_${num}`, gpioNum: num};
            }
        }
        return null;
    }

    return null;
}

function buildAvrHeader (pins, guard, title, mcuId) {
    const lines = [
        `/* Auto-generated by CrispWright HAL Pin-Map Exporter (target: avr, MCU: ${mcuId}) */`,
        ...(title ? [`/* Schematic: ${title} */`] : []),
        `#ifndef ${guard}`,
        `#define ${guard}`,
        '',
        '#include <avr/io.h>',
        '#include <stdint.h>',
        ''
    ];

    if (pins.length === 0) {
        lines.push('/* No GPIO connections detected on MCU */', '');
    } else {
        for (const p of pins) {
            lines.push(`#define ${p.macro} ${p.gpio}`);
            lines.push(`#define ${p.macro}_DDR ${p.parsed.ddrReg}`);
            lines.push(`#define ${p.macro}_PORT ${p.parsed.portReg}`);
            lines.push(`#define ${p.macro}_BIT ${p.parsed.bit}U`);
        }
        lines.push('');
    }

    lines.push('static inline void pin_map_init(void) {');
    for (const p of pins) {
        if (p.direction === 'OUTPUT') {
            lines.push(`    ${p.macro}_DDR |= (uint8_t)(1U << ${p.macro}_BIT); /* ${p.targetPartId} (${p.direction}) */`);
        } else if (p.direction === 'INPUT_PULLUP') {
            lines.push(`    ${p.macro}_DDR &= (uint8_t)~(1U << ${p.macro}_BIT); /* ${p.targetPartId} (${p.direction}) */`);
            lines.push(`    ${p.macro}_PORT |= (uint8_t)(1U << ${p.macro}_BIT);`);
        } else {
            lines.push(`    ${p.macro}_DDR &= (uint8_t)~(1U << ${p.macro}_BIT); /* ${p.targetPartId} (${p.direction}) */`);
        }
    }
    lines.push('}', '', `#endif /* ${guard} */`, '');
    return lines.join('\n');
}

function buildRp2040Header (pins, guard, title, mcuId) {
    const hasAnalog = pins.some(p => p.direction === 'ANALOG');
    const lines = [
        `/* Auto-generated by CrispWright HAL Pin-Map Exporter (target: rp2040, MCU: ${mcuId}) */`,
        ...(title ? [`/* Schematic: ${title} */`] : []),
        `#ifndef ${guard}`,
        `#define ${guard}`,
        '',
        '#include "pico/stdlib.h"',
        '#include "hardware/gpio.h"',
        ...(hasAnalog ? ['#include "hardware/adc.h"'] : []),
        ''
    ];

    if (pins.length === 0) {
        lines.push('/* No GPIO connections detected on MCU */', '');
    } else {
        for (const p of pins) {
            lines.push(`#define ${p.macro} ${p.gpio}`);
        }
        lines.push('');
    }

    lines.push('static inline void pin_map_init(void) {');
    if (hasAnalog) {
        lines.push('    adc_init();');
    }
    for (const p of pins) {
        if (p.direction === 'OUTPUT') {
            lines.push(`    gpio_init(${p.macro});`);
            lines.push(`    gpio_set_dir(${p.macro}, GPIO_OUT); /* ${p.targetPartId} */`);
        } else if (p.direction === 'INPUT_PULLUP') {
            lines.push(`    gpio_init(${p.macro});`);
            lines.push(`    gpio_set_dir(${p.macro}, GPIO_IN); /* ${p.targetPartId} */`);
            lines.push(`    gpio_pull_up(${p.macro});`);
        } else if (p.direction === 'ANALOG') {
            lines.push(`    adc_gpio_init(${p.macro}); /* ${p.targetPartId} */`);
        } else {
            lines.push(`    gpio_init(${p.macro});`);
            lines.push(`    gpio_set_dir(${p.macro}, GPIO_IN); /* ${p.targetPartId} */`);
        }
    }
    lines.push('}', '', `#endif /* ${guard} */`, '');
    return lines.join('\n');
}

function buildStm32Header (pins, guard, title, mcuId) {
    const lines = [
        `/* Auto-generated by CrispWright HAL Pin-Map Exporter (target: stm32, MCU: ${mcuId}) */`,
        ...(title ? [`/* Schematic: ${title} */`] : []),
        `#ifndef ${guard}`,
        `#define ${guard}`,
        '',
        '#include <stdint.h>',
        '#include "stm32_hal.h"',
        ''
    ];

    if (pins.length === 0) {
        lines.push('/* No GPIO connections detected on MCU */', '');
    } else {
        for (const p of pins) {
            lines.push(`#define ${p.macro} ${p.gpio}`);
            lines.push(`#define ${p.macro}_PORT ${p.parsed.port}`);
        }
        lines.push('');
    }

    const ports = Array.from(new Set(pins.map(p => p.parsed.port))).sort();
    lines.push('static inline void pin_map_init(void) {');
    for (const port of ports) {
        lines.push(`    __HAL_RCC_${port}_CLK_ENABLE();`);
    }
    if (pins.length > 0) {
        lines.push('    GPIO_InitTypeDef init = {0};');
    }
    for (const p of pins) {
        lines.push(`    init.Pin = ${p.macro};`);
        if (p.direction === 'OUTPUT') {
            lines.push('    init.Mode = GPIO_MODE_OUTPUT_PP;');
            lines.push('    init.Pull = GPIO_NOPULL;');
            lines.push('    init.Speed = GPIO_SPEED_FREQ_LOW;');
        } else if (p.direction === 'INPUT_PULLUP') {
            lines.push('    init.Mode = GPIO_MODE_INPUT;');
            lines.push('    init.Pull = GPIO_PULLUP;');
        } else if (p.direction === 'ANALOG') {
            lines.push('    init.Mode = GPIO_MODE_ANALOG;');
            lines.push('    init.Pull = GPIO_NOPULL;');
        } else {
            lines.push('    init.Mode = GPIO_MODE_INPUT;');
            lines.push('    init.Pull = GPIO_NOPULL;');
        }
        lines.push(`    HAL_GPIO_Init(${p.macro}_PORT, &init); /* ${p.targetPartId} */`);
    }
    lines.push('}', '', `#endif /* ${guard} */`, '');
    return lines.join('\n');
}

function buildEsp32Header (pins, guard, title, mcuId) {
    const lines = [
        `/* Auto-generated by CrispWright HAL Pin-Map Exporter (target: esp32, MCU: ${mcuId}) */`,
        ...(title ? [`/* Schematic: ${title} */`] : []),
        `#ifndef ${guard}`,
        `#define ${guard}`,
        '',
        '#include "driver/gpio.h"',
        ''
    ];

    if (pins.length === 0) {
        lines.push('/* No GPIO connections detected on MCU */', '');
    } else {
        for (const p of pins) {
            lines.push(`#define ${p.macro} ${p.gpio}`);
        }
        lines.push('');
    }

    lines.push('static inline void pin_map_init(void) {');
    for (const p of pins) {
        lines.push(`    gpio_reset_pin(${p.macro});`);
        if (p.direction === 'OUTPUT') {
            lines.push(`    gpio_set_direction(${p.macro}, GPIO_MODE_OUTPUT); /* ${p.targetPartId} */`);
        } else if (p.direction === 'INPUT_PULLUP') {
            lines.push(`    gpio_set_direction(${p.macro}, GPIO_MODE_INPUT); /* ${p.targetPartId} */`);
            lines.push(`    gpio_set_pull_mode(${p.macro}, GPIO_PULLUP_ONLY);`);
        } else if (p.direction === 'ANALOG') {
            lines.push(`    gpio_set_direction(${p.macro}, GPIO_MODE_INPUT); /* ${p.targetPartId} (ADC) */`);
        } else {
            lines.push(`    gpio_set_direction(${p.macro}, GPIO_MODE_INPUT); /* ${p.targetPartId} */`);
        }
    }
    lines.push('}', '', `#endif /* ${guard} */`, '');
    return lines.join('\n');
}

/**
 * Inspect schematic wires attached to the MCU part and generate a clean,
 * ready-to-compile starter C header (`pin_map.h`) defining
 * `#define PIN_<PART>_<ROLE> <GPIO>` constants and `pin_map_init()`.
 *
 * @param {object} circuitJson
 * @param {{ target?: 'avr'|'rp2040'|'stm32'|'esp32', mcuPartId?: string, headerGuard?: string }} [options]
 */
export function exportPinMapHal (circuitJson, options = {}) {
    if (!circuitJson || typeof circuitJson !== 'object') {
        throw new TypeError('exportPinMapHal requires a circuitJson object');
    }

    const parts = Array.isArray(circuitJson.parts) ? circuitJson.parts : [];
    const wires = Array.isArray(circuitJson.wires) ? circuitJson.wires : [];
    const partsById = new Map();
    for (const part of parts) {
        if (part && part.id !== undefined) {
            partsById.set(String(part.id), part);
        }
    }

    const mcuPart = options.mcuPartId
        ? partsById.get(String(options.mcuPartId))
        : parts.find(isMcuPart);

    const rawTarget = options.target
        ? String(options.target).trim().toLowerCase()
        : inferTargetFromPart(mcuPart);

    if (!rawTarget || !SUPPORTED_HAL_TARGETS.has(rawTarget)) {
        throw new Error(`Unsupported HAL target "${options.target ?? ''}". Expected one of: avr, rp2040, stm32, esp32.`);
    }

    const guard = sanitizeCIdent(options.headerGuard ?? 'PIN_MAP_H');
    const title = circuitJson.title ? String(circuitJson.title).trim() : '';
    const warnings = [];

    if (!mcuPart) {
        warnings.push('No MCU part found in schematic');
        const builders = {avr: buildAvrHeader, rp2040: buildRp2040Header, stm32: buildStm32Header, esp32: buildEsp32Header};
        return {
            filename: 'pin_map.h',
            target: rawTarget,
            mcuPartId: null,
            header: builders[rawTarget]([], guard, title, 'NONE'),
            pins: [],
            warnings
        };
    }

    const mcuId = String(mcuPart.id);

    // Build adjacency list: partId -> [{ ownTerminal, peerPart, peerTerminal }]
    const adj = new Map();
    const addEdge = (a, b) => {
        if (!adj.has(a.part)) adj.set(a.part, []);
        adj.get(a.part).push({ownTerminal: a.terminal, peerPart: b.part, peerTerminal: b.terminal});
    };

    for (const wire of wires) {
        const from = getWireEndpoint(wire?.from);
        const to = getWireEndpoint(wire?.to);
        if (!from || !to) continue;
        addEdge(from, to);
        addEdge(to, from);
    }

    const mcuEdges = adj.get(mcuId) || [];
    const usedMacros = new Map();
    const seenMcuPinTarget = new Set();
    const pins = [];

    for (const edge of mcuEdges) {
        const mcuPin = edge.ownTerminal;
        if (NON_GPIO_MCU_PINS.has(mcuPin.toLowerCase())) {
            continue;
        }

        const parsed = parseGpioForTarget(mcuPin, rawTarget);
        if (!parsed) {
            warnings.push(`Skipped unmapped MCU pin "${mcuPin}" for target "${rawTarget}"`);
            continue;
        }

        let targetPart = partsById.get(edge.peerPart);
        let targetTerminal = edge.peerTerminal;

        // If connected through a 2-terminal series passive (e.g. LED current-limiting resistor),
        // follow it one hop to identify the driven peripheral.
        if (targetPart && SERIES_PASSIVE_KINDS.has(normalizeKind(targetPart.kind))) {
            const passiveEdges = (adj.get(String(targetPart.id)) || []).filter(
                e => e.ownTerminal !== targetTerminal && e.peerPart !== mcuId
            );
            const downstream = passiveEdges.find(e => {
                const candidate = partsById.get(e.peerPart);
                return candidate && !RAIL_KINDS.has(normalizeKind(candidate.kind));
            });
            if (downstream) {
                targetPart = partsById.get(downstream.peerPart);
                targetTerminal = downstream.peerTerminal;
            }
        }

        if (!targetPart || RAIL_KINDS.has(normalizeKind(targetPart.kind))) {
            continue;
        }

        const dedupeKey = `${mcuPin}:${targetPart.id}:${targetTerminal}`;
        if (seenMcuPinTarget.has(dedupeKey)) {
            continue;
        }
        seenMcuPinTarget.add(dedupeKey);

        const partToken = sanitizeCIdent(targetPart.label ?? targetPart.name ?? targetPart.id);
        const {role, direction} = inferRoleAndDirection(targetPart, targetTerminal);
        const baseMacro = `PIN_${partToken}_${sanitizeCIdent(role)}`;
        const count = (usedMacros.get(baseMacro) || 0) + 1;
        usedMacros.set(baseMacro, count);
        const macro = count === 1 ? baseMacro : `${baseMacro}_${count}`;

        pins.push({
            macro,
            gpio: parsed.gpio,
            port: parsed.port ?? null,
            bit: parsed.bit ?? parsed.gpioNum ?? null,
            mcuPin,
            targetPartId: String(targetPart.id),
            targetPartKind: normalizeKind(targetPart.kind),
            role: sanitizeCIdent(role),
            direction,
            parsed
        });
    }

    const builders = {
        avr: buildAvrHeader,
        rp2040: buildRp2040Header,
        stm32: buildStm32Header,
        esp32: buildEsp32Header
    };

    const header = builders[rawTarget](pins, guard, title, mcuId);

    return {
        filename: 'pin_map.h',
        target: rawTarget,
        mcuPartId: mcuId,
        header,
        pins: pins.map(({parsed, ...rest}) => rest),
        warnings
    };
}
