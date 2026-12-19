// SPDX-License-Identifier: BSD-3-Clause
/**
 * Schematic drawing-quality linter (`AGENT-COEDIT-LINT`) and compact XSS-safe
 * SVG preview card renderer for CrispWright MCP and co-editing workflows.
 *
 * Zero external dependencies, zero network access.
 */

const PLACEHOLDER_KINDS = new Set([
    'box',
    'rect',
    'rectangle',
    'placeholder',
    'generic',
    'generic_box',
    'generic_ic',
    'ic_box',
    'ic_placeholder',
    'custom_box',
    'block',
    'unknown',
    'dummy',
    'todo',
    'shape',
    'stub',
    'tbd'
]);

const KNOWN_PART_KINDS = new Set([
    // Power & ground
    'vcc', 'vdd', 'power', 'rail', 'battery', 'cell', 'voltage_source', 'current_source', 'dc_source', 'ac_source',
    'gnd', 'ground', 'earth', 'vss', 'dgnd', 'agnd', 'pgnd',
    // Passives
    'resistor', 'r', 'potentiometer', 'pot', 'trimmer', 'thermistor', 'ldr', 'photoresistor',
    'capacitor', 'c', 'cap', 'electrolytic', 'inductor', 'l', 'coil', 'choke', 'ferrite', 'transformer', 'fuse', 'crystal', 'xtal', 'oscillator',
    // Semiconductors & optoelectronics
    'diode', 'd', 'led', 'rgb_led', 'zener', 'schottky', 'photodiode', 'bridge_rectifier',
    'transistor', 'bjt', 'npn', 'pnp', 'mosfet', 'nmos', 'pmos', 'jfet', 'igbt', 'optocoupler',
    'opamp', 'op_amp', 'comparator', 'regulator', 'ldo', 'buck', 'boost', 'vreg',
    // Switches, electromechanical & audio
    'switch', 'spst', 'spdt', 'dpdt', 'button', 'pushbutton', 'tact_switch', 'dip_switch', 'rotary_encoder', 'keypad',
    'relay', 'buzzer', 'piezo', 'speaker', 'mic', 'microphone', 'motor', 'dc_motor', 'stepper', 'servo', 'solenoid', 'fan',
    // Logic & ICs
    'and', 'or', 'not', 'inv', 'inverter', 'nand', 'nor', 'xor', 'xnor', 'buffer', 'schmitt', 'mux', 'demux',
    'flipflop', 'latch', 'register', 'counter', 'shift_register', 'decoder', 'encoder', 'adder', 'alu',
    'ram', 'rom', 'eeprom', 'flash', 'sram', 'dac', 'adc', 'timer', 'ne555', '555', 'ic',
    // MCUs, CPUs & boards
    'mcu', 'cpu', 'fpga', 'cpld', 'pi_pico', 'pico', 'pico2', 'rp2040', 'rp2350',
    'esp32', 'esp32_s3', 'esp32_c3', 'esp8266',
    'arduino', 'arduino_uno', 'arduino_nano', 'arduino_mega', 'uno', 'nano', 'avr', 'atmega328p', 'attiny85',
    'stm32', 'stm32f103', 'stm32g030', 'microbit', 'microbit_v2',
    'stc89', 'stc12', '8051', '6502', '65c02', 'z80', '8086', '8088', '68000', 'rv32',
    // Displays & peripherals
    'ssd1306', 'sh1106', 'oled', 'lcd', 'lcd1602', 'lcd2004', 'tft', 'seven_segment', '7seg', 'led_matrix', 'max7219', 'neopixel', 'ws2812',
    'bmp280', 'bme280', 'dht11', 'dht22', 'ds18b20', 'mpu6050', 'hc_sr04', 'ultrasonic', 'ir_receiver', 'sensor',
    'l293d', 'l298n', 'uln2003', 'mcp3008', 'ads1115', 'pcf8574', 'ds1307', 'rtc', 'sd_card', 'uart', 'i2c', 'spi',
    // Connectors, test & breadboard
    'breadboard', 'header', 'pin_header', 'connector', 'terminal_block', 'usb', 'barrel_jack', 'jumper', 'test_point', 'probe',
    'voltmeter', 'ammeter', 'multimeter', 'meter', 'scope', 'oscilloscope', 'logic_analyzer', 'signal_generator',
    // Net / port symbols
    'net_label', 'label', 'port', 'junction', 'tie'
]);

const KNOWN_KIND_PATTERNS = [
    /^74(?:hc|hct|ls|ac|act|f|s)?\d+[a-z]*$/i,
    /^cd40\d+[a-z]*$/i,
    /^lm\d+[a-z]*$/i,
    /^ne\d+[a-z]*$/i,
    /^tl\d+[a-z]*$/i,
    /^stm32[a-z0-9_]+$/i,
    /^atmega\d+[a-z0-9_]*$/i,
    /^attiny\d+[a-z0-9_]*$/i,
    /^esp32[a-z0-9_-]*$/i,
    /^stc\d+[a-z0-9_]*$/i,
    /^mcp\d+[a-z0-9_]*$/i,
    /^max\d+[a-z0-9_]*$/i,
    /^ads\d+[a-z0-9_]*$/i,
    /^pcf\d+[a-z0-9_]*$/i,
    /^ds\d+[a-z0-9_]*$/i,
    /^l29\d[a-z0-9_]*$/i,
    /^via[a-z0-9_]*$/i
];

const GROUND_KINDS = new Set(['gnd', 'ground', 'earth', 'vss', 'dgnd', 'agnd', 'pgnd']);

const LABEL_KINDS = new Set(['net_label', 'label', 'port', 'tie']);

const ACTIVE_OR_SOURCE_KINDS = new Set([
    'vcc', 'vdd', 'power', 'rail', 'battery', 'cell', 'voltage_source', 'current_source', 'dc_source', 'ac_source',
    'led', 'rgb_led', 'diode', 'zener', 'schottky', 'transistor', 'bjt', 'npn', 'pnp', 'mosfet', 'nmos', 'pmos',
    'opamp', 'op_amp', 'comparator', 'regulator', 'ldo', 'buck', 'boost', 'vreg',
    'and', 'or', 'not', 'inv', 'inverter', 'nand', 'nor', 'xor', 'xnor', 'buffer', 'flipflop', 'latch', 'counter', 'ne555', '555', 'ic',
    'mcu', 'cpu', 'fpga', 'pi_pico', 'pico', 'pico2', 'rp2040', 'rp2350',
    'esp32', 'esp32_s3', 'esp32_c3', 'esp8266', 'arduino', 'arduino_uno', 'arduino_nano', 'arduino_mega', 'uno', 'nano', 'avr', 'atmega328p', 'attiny85',
    'stm32', 'stm32f103', 'stm32g030', 'microbit', 'microbit_v2', 'stc89', 'stc12', '8051', '6502', '65c02', 'z80', '8086', '8088', '68000', 'rv32',
    'ssd1306', 'sh1106', 'oled', 'lcd', 'lcd1602', 'lcd2004', 'tft', 'max7219', 'neopixel', 'ws2812', 'bmp280', 'bme280', 'l293d', 'mcp3008',
    'buzzer', 'motor', 'dc_motor', 'servo', 'relay'
]);

const SEVERITY_DEDUCTION = Object.freeze({
    error: 20,
    warning: 8
});

function normalizeKind (kind) {
    return String(kind ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function isKnownPartKind (kind, extraKnownKinds) {
    const norm = normalizeKind(kind);
    if (!norm) return false;
    if (PLACEHOLDER_KINDS.has(norm)) return false;
    if (KNOWN_PART_KINDS.has(norm)) return true;
    if (extraKnownKinds && extraKnownKinds.has(norm)) return true;
    return KNOWN_KIND_PATTERNS.some(re => re.test(norm));
}

function isGroundPart (part) {
    if (!part) return false;
    if (part.isGround === true) return true;
    const norm = normalizeKind(part.kind);
    if (GROUND_KINDS.has(norm)) return true;
    const id = String(part.id || '').trim().toLowerCase();
    return id === 'gnd' || id === 'ground' || id === 'vss' || id === '0';
}

function isGroundNetName (name) {
    const n = String(name || '').trim().toLowerCase();
    return n === '0' || n === 'gnd' || n === 'gnd!' || n === 'ground' || n === 'vss' || n === 'dgnd' || n === 'agnd';
}

function isActiveOrSourcePart (part) {
    if (!part) return false;
    const norm = normalizeKind(part.kind);
    if (ACTIVE_OR_SOURCE_KINDS.has(norm)) return true;
    return KNOWN_KIND_PATTERNS.some(re => re.test(norm));
}

function getPartBox (part, defaultW, defaultH) {
    const x = Number(part.x);
    const y = Number(part.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    const w = Number.isFinite(Number(part.width)) && Number(part.width) > 0 ? Number(part.width) : defaultW;
    const h = Number.isFinite(Number(part.height)) && Number(part.height) > 0 ? Number(part.height) : defaultH;
    return {
        x,
        y,
        w,
        h,
        left: x - w / 2,
        right: x + w / 2,
        top: y - h / 2,
        bottom: y + h / 2
    };
}

function boxesOverlap (a, b, clearance = 0) {
    if (!a || !b) return false;
    return (
        a.left < b.right + clearance &&
        a.right + clearance > b.left &&
        a.top < b.bottom + clearance &&
        a.bottom + clearance > b.top
    );
}

/**
 * Resolve every pin/terminal of a part to absolute `{ partId, name, x, y }`.
 */
function resolvePartPins (part, box) {
    const partId = String(part.id ?? '');
    const resolved = [];

    if (Array.isArray(part.pins) && part.pins.length > 0) {
        for (let i = 0; i < part.pins.length; i++) {
            const p = part.pins[i];
            if (!p || typeof p !== 'object') continue;
            const name = String(p.id ?? p.name ?? p.terminal ?? `pin${i + 1}`);
            let px;
            let py;
            if (Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) {
                px = p.relative && box ? box.x + Number(p.x) : Number(p.x);
                py = p.relative && box ? box.y + Number(p.y) : Number(p.y);
            } else if (box && Number.isFinite(Number(p.dx)) && Number.isFinite(Number(p.dy))) {
                px = box.x + Number(p.dx);
                py = box.y + Number(p.dy);
            } else {
                continue;
            }
            resolved.push({partId, name, x: px, y: py});
        }
        return resolved;
    }

    if (Array.isArray(part.terminals) && part.terminals.length > 0) {
        const list = part.terminals;
        const allObjectsWithCoords = list.every(
            t => t && typeof t === 'object' && Number.isFinite(Number(t.x)) && Number.isFinite(Number(t.y))
        );
        if (allObjectsWithCoords) {
            return list.map((t, i) => ({
                partId,
                name: String(t.id ?? t.name ?? t.terminal ?? `t${i + 1}`),
                x: t.relative && box ? box.x + Number(t.x) : Number(t.x),
                y: t.relative && box ? box.y + Number(t.y) : Number(t.y)
            }));
        }
        if (!box) return resolved;

        const names = list.map((t, i) => (typeof t === 'string' ? t : String(t?.id ?? t?.name ?? `t${i + 1}`)));
        if (names.length === 1) {
            resolved.push({partId, name: names[0], x: box.x, y: box.y});
        } else if (names.length === 2) {
            resolved.push({partId, name: names[0], x: box.left, y: box.y});
            resolved.push({partId, name: names[1], x: box.right, y: box.y});
        } else {
            const leftCount = Math.ceil(names.length / 2);
            const rightCount = names.length - leftCount;
            for (let i = 0; i < leftCount; i++) {
                const frac = leftCount === 1 ? 0.5 : i / (leftCount - 1);
                resolved.push({
                    partId,
                    name: names[i],
                    x: box.left,
                    y: box.top + frac * box.h
                });
            }
            for (let i = 0; i < rightCount; i++) {
                const frac = rightCount === 1 ? 0.5 : i / (rightCount - 1);
                resolved.push({
                    partId,
                    name: names[leftCount + i],
                    x: box.right,
                    y: box.top + frac * box.h
                });
            }
        }
        return resolved;
    }

    // Fallback: single center anchor if no explicit pins/terminals.
    if (box) {
        resolved.push({partId, name: 'center', x: box.x, y: box.y});
    }
    return resolved;
}

function pointDistance (a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Perpendicular distance from point P to segment AB, plus projection parameter t in [0, 1].
 */
function pointToSegmentDistance (p, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
        return {dist: Math.hypot(p.x - a.x, p.y - a.y), t: 0};
    }
    const rawT = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
    const t = Math.max(0, Math.min(1, rawT));
    const projX = a.x + t * dx;
    const projY = a.y + t * dy;
    return {
        dist: Math.hypot(p.x - projX, p.y - projY),
        t: rawT
    };
}

function lookupPin (pinMap, ref) {
    if (!ref || typeof ref !== 'object') return null;
    if (ref.part === undefined || ref.part === null) return null;
    const partId = String(ref.part);
    const term = ref.terminal !== undefined ? String(ref.terminal) : (ref.pin !== undefined ? String(ref.pin) : null);
    const byPart = pinMap.get(partId);
    if (!byPart) return null;
    if (term !== null && byPart.has(term)) return byPart.get(term);
    if (term === null && byPart.size === 1) return [...byPart.values()][0];
    return null;
}

function extractWireGeometry (wire, pinMap) {
    const points = [];
    const endpointPins = new Set();
    let fromRef = null;
    let toRef = null;
    let fromMissingRef = false;
    let toMissingRef = false;

    const pushPt = pt => {
        if (!pt || !Number.isFinite(Number(pt.x)) || !Number.isFinite(Number(pt.y))) return;
        const next = {x: Number(pt.x), y: Number(pt.y)};
        const prev = points[points.length - 1];
        if (!prev || prev.x !== next.x || prev.y !== next.y) {
            points.push(next);
        }
    };

    if (wire.from && typeof wire.from === 'object' && wire.from.part !== undefined) {
        fromRef = wire.from;
        const pin = lookupPin(pinMap, wire.from);
        if (pin) {
            endpointPins.add(`${pin.partId}::${pin.name}`);
            pushPt(pin);
        } else {
            fromMissingRef = true;
        }
    } else if (wire.from && Number.isFinite(Number(wire.from.x)) && Number.isFinite(Number(wire.from.y))) {
        pushPt(wire.from);
    }

    const rawPts = Array.isArray(wire.points) ? wire.points : (Array.isArray(wire.waypoints) ? wire.waypoints : null);
    if (rawPts) {
        for (const p of rawPts) pushPt(p);
    } else if (
        Number.isFinite(Number(wire.x1)) &&
        Number.isFinite(Number(wire.y1)) &&
        Number.isFinite(Number(wire.x2)) &&
        Number.isFinite(Number(wire.y2))
    ) {
        pushPt({x: wire.x1, y: wire.y1});
        pushPt({x: wire.x2, y: wire.y2});
    }

    if (wire.to && typeof wire.to === 'object' && wire.to.part !== undefined) {
        toRef = wire.to;
        const pin = lookupPin(pinMap, wire.to);
        if (pin) {
            endpointPins.add(`${pin.partId}::${pin.name}`);
            pushPt(pin);
        } else {
            toMissingRef = true;
        }
    } else if (wire.to && Number.isFinite(Number(wire.to.x)) && Number.isFinite(Number(wire.to.y))) {
        pushPt(wire.to);
    }

    return {points, endpointPins, fromRef, toRef, fromMissingRef, toMissingRef};
}

/**
 * Lint a schematic/circuit JSON object for visual and structural defects.
 *
 * @param {object} circuitJson
 * @param {object} [opts]
 * @returns {{ ok: boolean, score: number, issues: Array<{code: string, severity: string, partIds: string[], wireIndices: number[], message: string, fix: string}>, summary: { parts: number, wires: number, errors: number, warnings: number } }}
 */
export function checkDrawing (circuitJson, opts = {}) {
    const defaultPartWidth = Number.isFinite(opts.defaultPartWidth) ? opts.defaultPartWidth : 36;
    const defaultPartHeight = Number.isFinite(opts.defaultPartHeight) ? opts.defaultPartHeight : 24;
    const snapTolerance = Number.isFinite(opts.snapTolerance) ? opts.snapTolerance : 6;
    const pinHitRadius = Number.isFinite(opts.pinHitRadius) ? opts.pinHitRadius : 4;
    const extraKnownKinds = Array.isArray(opts.knownKinds)
        ? new Set(opts.knownKinds.map(normalizeKind))
        : null;

    const circuit = circuitJson && typeof circuitJson === 'object' ? circuitJson : {};
    const parts = Array.isArray(circuit.parts) ? circuit.parts : [];
    const wires = Array.isArray(circuit.wires) ? circuit.wires : [];
    const junctions = Array.isArray(circuit.junctions) ? circuit.junctions : [];
    const nets = Array.isArray(circuit.nets) ? circuit.nets : [];
    const issues = [];

    // 1. Resolve part bounding boxes & pin coordinates
    const partBoxes = new Map();
    const pinMap = new Map(); // partId -> Map(pinName -> pin)
    const allPins = [];

    for (let i = 0; i < parts.length; i++) {
        const part = parts[i] || {};
        const partId = String(part.id ?? `part_${i}`);
        const box = getPartBox(part, defaultPartWidth, defaultPartHeight);
        if (box) partBoxes.set(partId, box);
        const pins = resolvePartPins({...part, id: partId}, box);
        const byName = new Map();
        for (const pin of pins) {
            byName.set(pin.name, pin);
            allPins.push(pin);
        }
        pinMap.set(partId, byName);
    }

    // 2. PLACEHOLDER_BOX: generic rectangle/box or unknown part kind
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i] || {};
        const partId = String(part.id ?? `part_${i}`);
        const kind = part.kind ?? part.type ?? '';
        if (part.placeholder === true || !isKnownPartKind(kind, extraKnownKinds)) {
            issues.push({
                code: 'PLACEHOLDER_BOX',
                severity: 'error',
                partIds: [partId],
                wireIndices: [],
                message: `Part "${partId}" uses placeholder or unknown symbol kind "${kind || '(empty)'}".`,
                fix: `Replace "${partId}" with a real schematic symbol kind (e.g., "resistor", "capacitor", "led", "opamp", "pi_pico").`
            });
        }
    }

    // 3. OVERLAPPING_PARTS: identical or colliding bounding coordinates
    for (let i = 0; i < parts.length; i++) {
        const a = parts[i] || {};
        const aId = String(a.id ?? `part_${i}`);
        const aBox = partBoxes.get(aId);
        if (!aBox) continue;
        for (let j = i + 1; j < parts.length; j++) {
            const b = parts[j] || {};
            const bId = String(b.id ?? `part_${j}`);
            const bBox = partBoxes.get(bId);
            if (!bBox) continue;
            if (boxesOverlap(aBox, bBox, 0)) {
                issues.push({
                    code: 'OVERLAPPING_PARTS',
                    severity: 'error',
                    partIds: [aId, bId],
                    wireIndices: [],
                    message: `Parts "${aId}" (${aBox.x}, ${aBox.y}) and "${bId}" (${bBox.x}, ${bBox.y}) have colliding footprints.`,
                    fix: `Move "${bId}" at least ${Math.ceil((aBox.w + bBox.w) / 2 + 12)}px horizontally or ${Math.ceil((aBox.h + bBox.h) / 2 + 12)}px vertically away from "${aId}".`
                });
            }
        }
    }

    // Extract wire geometries once for wire checks & connectivity
    const wireGeoms = wires.map(w => extractWireGeometry(w || {}, pinMap));
    const connectedPartIds = new Set();

    // Helper: check if a coordinate point snaps to any pin, junction, or another wire
    const isSnappedPoint = (pt, selfWireIdx) => {
        for (const pin of allPins) {
            if (pointDistance(pt, pin) <= snapTolerance) {
                connectedPartIds.add(pin.partId);
                return true;
            }
        }
        for (const j of junctions) {
            if (j && Number.isFinite(Number(j.x)) && Number.isFinite(Number(j.y))) {
                if (pointDistance(pt, {x: Number(j.x), y: Number(j.y)}) <= snapTolerance) return true;
            }
        }
        for (let otherIdx = 0; otherIdx < wireGeoms.length; otherIdx++) {
            if (otherIdx === selfWireIdx) continue;
            const pts = wireGeoms[otherIdx].points;
            for (let k = 0; k < pts.length; k++) {
                if (pointDistance(pt, pts[k]) <= snapTolerance) return true;
                if (k + 1 < pts.length) {
                    const {dist, t} = pointToSegmentDistance(pt, pts[k], pts[k + 1]);
                    if (t >= 0 && t <= 1 && dist <= snapTolerance) return true;
                }
            }
        }
        return false;
    };

    // 4. FLOATING_WIRE_ENDPOINT & 5. WIRE_THROUGH_PIN
    for (let wIdx = 0; wIdx < wireGeoms.length; wIdx++) {
        const wire = wires[wIdx] || {};
        const geom = wireGeoms[wIdx];
        const wireLabel = wire.id ? `Wire "${wire.id}" (#${wIdx})` : `Wire #${wIdx}`;

        // Track connected parts from explicit terminal references
        if (geom.fromRef && !geom.fromMissingRef) connectedPartIds.add(String(geom.fromRef.part));
        if (geom.toRef && !geom.toMissingRef) connectedPartIds.add(String(geom.toRef.part));

        // Floating endpoint checks
        if (geom.fromMissingRef) {
            issues.push({
                code: 'FLOATING_WIRE_ENDPOINT',
                severity: 'error',
                partIds: [],
                wireIndices: [wIdx],
                message: `${wireLabel} start references unknown terminal "${geom.fromRef.part}.${geom.fromRef.terminal ?? ''}".`,
                fix: `Connect ${wireLabel} start to an existing part and terminal name.`
            });
        }
        if (geom.toMissingRef) {
            issues.push({
                code: 'FLOATING_WIRE_ENDPOINT',
                severity: 'error',
                partIds: [],
                wireIndices: [wIdx],
                message: `${wireLabel} end references unknown terminal "${geom.toRef.part}.${geom.toRef.terminal ?? ''}".`,
                fix: `Connect ${wireLabel} end to an existing part and terminal name.`
            });
        }

        if (geom.points.length >= 2) {
            const startPt = geom.points[0];
            const endPt = geom.points[geom.points.length - 1];
            if (!geom.fromRef && !isSnappedPoint(startPt, wIdx)) {
                issues.push({
                    code: 'FLOATING_WIRE_ENDPOINT',
                    severity: 'error',
                    partIds: [],
                    wireIndices: [wIdx],
                    message: `${wireLabel} start endpoint (${startPt.x}, ${startPt.y}) is not snapped to any terminal or junction.`,
                    fix: `Snap the start of ${wireLabel} to a part pin or wire junction within ${snapTolerance}px.`
                });
            }
            if (!geom.toRef && !isSnappedPoint(endPt, wIdx)) {
                issues.push({
                    code: 'FLOATING_WIRE_ENDPOINT',
                    severity: 'error',
                    partIds: [],
                    wireIndices: [wIdx],
                    message: `${wireLabel} end endpoint (${endPt.x}, ${endPt.y}) is not snapped to any terminal or junction.`,
                    fix: `Snap the end of ${wireLabel} to a part pin or wire junction within ${snapTolerance}px.`
                });
            }

            // WIRE_THROUGH_PIN: check interior of each segment against every unrelated pin
            const flaggedPinsForWire = new Set();
            for (let s = 0; s < geom.points.length - 1; s++) {
                const a = geom.points[s];
                const b = geom.points[s + 1];
                for (const pin of allPins) {
                    const pinKey = `${pin.partId}::${pin.name}`;
                    if (flaggedPinsForWire.has(pinKey)) continue;
                    if (geom.endpointPins.has(pinKey)) continue;
                    // Do not flag pins that are the wire's actual start or end points
                    if (pointDistance(pin, startPt) <= snapTolerance || pointDistance(pin, endPt) <= snapTolerance) {
                        continue;
                    }
                    const {dist, t} = pointToSegmentDistance(pin, a, b);
                    if (t > 0.01 && t < 0.99 && dist <= pinHitRadius) {
                        flaggedPinsForWire.add(pinKey);
                        issues.push({
                            code: 'WIRE_THROUGH_PIN',
                            severity: 'error',
                            partIds: [pin.partId],
                            wireIndices: [wIdx],
                            message: `${wireLabel} passes directly across unrelated pin "${pin.partId}.${pin.name}" at (${pin.x}, ${pin.y}), creating an accidental visual short.`,
                            fix: `Re-route ${wireLabel} around "${pin.partId}.${pin.name}" by adding orthogonal waypoints outside the pin clearance zone.`
                        });
                    }
                }
            }
        } else if (!geom.fromMissingRef && !geom.toMissingRef) {
            issues.push({
                code: 'FLOATING_WIRE_ENDPOINT',
                severity: 'error',
                partIds: [],
                wireIndices: [wIdx],
                message: `${wireLabel} has fewer than two endpoints.`,
                fix: `Provide both start and end endpoints for ${wireLabel}.`
            });
        }
    }

    // 6. LABEL_ONLY_SPAGHETTI: excessive unconnected parts or label-only nets with zero physical wires
    const nonLabelParts = parts.filter(p => !LABEL_KINDS.has(normalizeKind(p?.kind)));
    const labelParts = parts.filter(p => LABEL_KINDS.has(normalizeKind(p?.kind)));
    const unconnectedPartIds = nonLabelParts
        .map((p, idx) => String(p?.id ?? `part_${idx}`))
        .filter(id => !connectedPartIds.has(id));

    const hasZeroWiresWithDesign = wires.length === 0 && (nonLabelParts.length >= 2 || nets.length > 0 || labelParts.length > 0);
    const excessUnconnected = nonLabelParts.length >= 2 && (
        unconnectedPartIds.length >= 2 ||
        (unconnectedPartIds.length > 0 && unconnectedPartIds.length / nonLabelParts.length >= 0.5)
    );
    const labelOnlyRatio = labelParts.length > 0 && labelParts.length > wires.length;

    if (hasZeroWiresWithDesign || excessUnconnected || labelOnlyRatio) {
        const affected = unconnectedPartIds.length > 0
            ? unconnectedPartIds
            : nonLabelParts.map((p, idx) => String(p?.id ?? `part_${idx}`));
        issues.push({
            code: 'LABEL_ONLY_SPAGHETTI',
            severity: 'error',
            partIds: affected,
            wireIndices: [],
            message: wires.length === 0
                ? `Schematic has ${nonLabelParts.length} parts (${nets.length + labelParts.length} labels/nets) with zero physical wires.`
                : `Schematic has ${unconnectedPartIds.length} of ${nonLabelParts.length} parts unconnected by physical wires (${labelParts.length} net labels).`,
            fix: 'Connect related pins with explicit orthogonal physical wires instead of leaving floating parts or label-only nets.'
        });
    }

    // 7. MISSING_GROUND_REF: active/source parts with no ground reference
    const activeParts = parts.filter(isActiveOrSourcePart);
    const hasGroundRef =
        parts.some(isGroundPart) ||
        wires.some(w => isGroundNetName(w?.net) || isGroundNetName(w?.label) || isGroundNetName(w?.from?.terminal) || isGroundNetName(w?.to?.terminal)) ||
        nets.some(n => isGroundNetName(typeof n === 'string' ? n : n?.name));

    if (activeParts.length > 0 && !hasGroundRef) {
        issues.push({
            code: 'MISSING_GROUND_REF',
            severity: 'error',
            partIds: activeParts.map((p, idx) => String(p?.id ?? `part_${idx}`)),
            wireIndices: [],
            message: `Circuit contains ${activeParts.length} active/source part(s) but no ground reference ("gnd").`,
            fix: 'Add a ground reference symbol (kind: "gnd") and wire return pins to ground.'
        });
    }

    let score = 100;
    let errors = 0;
    let warnings = 0;
    for (const issue of issues) {
        if (issue.severity === 'error') errors++;
        else warnings++;
        score -= SEVERITY_DEDUCTION[issue.severity] ?? 10;
    }
    score = Math.max(0, Math.min(100, score));

    return {
        ok: errors === 0,
        score,
        issues,
        summary: {
            parts: parts.length,
            wires: wires.length,
            errors,
            warnings
        }
    };
}

// ---------------------------------------------------------------------------
// Compact XSS-safe SVG schematic preview card (`renderSchematicCardSvg`)
// ---------------------------------------------------------------------------

function escapeXml (str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

const SAFE_COLOR_NAMES = new Set([
    'black', 'white', 'red', 'green', 'blue', 'yellow', 'orange', 'purple',
    'cyan', 'magenta', 'gray', 'grey', 'brown', 'pink', 'lime', 'teal', 'navy', 'gold', 'silver'
]);

function sanitizeColor (color, fallback = '#38bdf8') {
    const c = String(color ?? '').trim().toLowerCase();
    if (/^#[0-9a-f]{3}([0-9a-f]{3})?([0-9a-f]{2})?$/.test(c)) return c;
    if (SAFE_COLOR_NAMES.has(c)) return c;
    return fallback;
}

/**
 * Render a compact, self-contained, XSS-safe SVG schematic preview card
 * suitable for inline MCP tool payloads.
 *
 * @param {object} circuitJson
 * @param {object} [opts]
 * @returns {string}
 */
export function renderSchematicCardSvg (circuitJson, opts = {}) {
    const width = Number.isFinite(opts.width) && opts.width >= 160 ? Math.round(opts.width) : 480;
    const height = Number.isFinite(opts.height) && opts.height >= 120 ? Math.round(opts.height) : 280;
    const circuit = circuitJson && typeof circuitJson === 'object' ? circuitJson : {};
    const parts = Array.isArray(circuit.parts) ? circuit.parts : [];
    const wires = Array.isArray(circuit.wires) ? circuit.wires : [];
    const checkResult = opts.checkResult || checkDrawing(circuit, opts);
    const title = opts.title || circuit.title || circuit.name || 'CrispWright Schematic Preview';

    const defaultW = 36;
    const defaultH = 24;
    const partBoxes = new Map();
    const pinMap = new Map();
    const allCoords = [];

    for (let i = 0; i < parts.length; i++) {
        const p = parts[i] || {};
        const id = String(p.id ?? `part_${i}`);
        const box = getPartBox(p, defaultW, defaultH);
        if (box) {
            partBoxes.set(id, box);
            allCoords.push({x: box.left, y: box.top}, {x: box.right, y: box.bottom});
        }
        const pins = resolvePartPins({...p, id}, box);
        const byName = new Map();
        for (const pin of pins) {
            byName.set(pin.name, pin);
            allCoords.push({x: pin.x, y: pin.y});
        }
        pinMap.set(id, byName);
    }

    const wireGeoms = wires.map(w => extractWireGeometry(w || {}, pinMap));
    for (const g of wireGeoms) {
        for (const pt of g.points) allCoords.push(pt);
    }

    // Compute world -> SVG viewport transform
    const headerH = 30;
    const pad = 28;
    const drawW = width - pad * 2;
    const drawH = height - headerH - pad * 2;

    let minX = 0;
    let maxX = 200;
    let minY = 0;
    let maxY = 120;
    if (allCoords.length > 0) {
        minX = Math.min(...allCoords.map(c => c.x));
        maxX = Math.max(...allCoords.map(c => c.x));
        minY = Math.min(...allCoords.map(c => c.y));
        maxY = Math.max(...allCoords.map(c => c.y));
    }
    const spanX = Math.max(40, maxX - minX);
    const spanY = Math.max(40, maxY - minY);
    const scale = Math.min(drawW / spanX, drawH / spanY, 2.0);
    const offsetX = pad + (drawW - spanX * scale) / 2 - minX * scale;
    const offsetY = headerH + pad + (drawH - spanY * scale) / 2 - minY * scale;

    const tx = x => Math.round((x * scale + offsetX) * 10) / 10;
    const ty = y => Math.round((y * scale + offsetY) * 10) / 10;

    const flaggedPartIds = new Set();
    const flaggedWireIndices = new Set();
    for (const issue of checkResult.issues || []) {
        for (const pid of issue.partIds || []) flaggedPartIds.add(pid);
        for (const wi of issue.wireIndices || []) flaggedWireIndices.add(wi);
    }

    const wireEls = [];
    for (let i = 0; i < wireGeoms.length; i++) {
        const geom = wireGeoms[i];
        if (geom.points.length < 2) continue;
        const ptsStr = geom.points.map(p => `${tx(p.x)},${ty(p.y)}`).join(' ');
        const isFlagged = flaggedWireIndices.has(i);
        const stroke = isFlagged ? '#f87171' : sanitizeColor(wires[i]?.color, '#38bdf8');
        const dash = isFlagged ? ' stroke-dasharray="4 2"' : '';
        wireEls.push(`<polyline points="${ptsStr}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${dash}/>`);
    }

    const partEls = [];
    for (let i = 0; i < parts.length; i++) {
        const p = parts[i] || {};
        const id = String(p.id ?? `part_${i}`);
        const box = partBoxes.get(id);
        if (!box) continue;
        const norm = normalizeKind(p.kind ?? p.type);
        const cx = tx(box.x);
        const cy = ty(box.y);
        const rw = Math.max(18, Math.round(box.w * scale * 10) / 10);
        const rh = Math.max(12, Math.round(box.h * scale * 10) / 10);
        const isFlagged = flaggedPartIds.has(id);
        const stroke = isFlagged ? '#f87171' : '#e2e8f0';
        const fill = isFlagged ? '#3f1d24' : '#1e293b';

        if (GROUND_KINDS.has(norm)) {
            partEls.push(
                `<g data-part="${escapeXml(id)}">` +
                `<line x1="${cx}" y1="${cy - 6}" x2="${cx}" y2="${cy}" stroke="${stroke}" stroke-width="1.8"/>` +
                `<line x1="${cx - 9}" y1="${cy}" x2="${cx + 9}" y2="${cy}" stroke="${stroke}" stroke-width="1.8"/>` +
                `<line x1="${cx - 6}" y1="${cy + 4}" x2="${cx + 6}" y2="${cy + 4}" stroke="${stroke}" stroke-width="1.5"/>` +
                `<line x1="${cx - 3}" y1="${cy + 8}" x2="${cx + 3}" y2="${cy + 8}" stroke="${stroke}" stroke-width="1.2"/>` +
                `</g>`
            );
        } else if (norm === 'vcc' || norm === 'vdd' || norm === 'power') {
            partEls.push(
                `<g data-part="${escapeXml(id)}">` +
                `<line x1="${cx - 8}" y1="${cy - 4}" x2="${cx + 8}" y2="${cy - 4}" stroke="#f59e0b" stroke-width="2"/>` +
                `<line x1="${cx}" y1="${cy - 4}" x2="${cx}" y2="${cy + 6}" stroke="#f59e0b" stroke-width="1.8"/>` +
                `<text x="${cx}" y="${cy - 8}" text-anchor="middle" font-family="monospace" font-size="9" fill="#fbbf24">${escapeXml(id)}</text>` +
                `</g>`
            );
        } else {
            const dash = PLACEHOLDER_KINDS.has(norm) || !isKnownPartKind(norm) ? ' stroke-dasharray="3 2"' : '';
            partEls.push(
                `<g data-part="${escapeXml(id)}">` +
                `<rect x="${Math.round((cx - rw / 2) * 10) / 10}" y="${Math.round((cy - rh / 2) * 10) / 10}" width="${rw}" height="${rh}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1.5"${dash}/>` +
                `<text x="${cx}" y="${cy + 3}" text-anchor="middle" font-family="monospace" font-size="9" fill="#f8fafc">${escapeXml(id)}</text>` +
                `</g>`
            );
        }

        // Draw pin dots
        const pins = pinMap.get(id);
        if (pins) {
            for (const pin of pins.values()) {
                partEls.push(`<circle cx="${tx(pin.x)}" cy="${ty(pin.y)}" r="2.2" fill="#94a3b8"/>`);
            }
        }
    }

    const badgeBg = checkResult.ok ? '#14532d' : '#7f1d1d';
    const badgeFg = checkResult.ok ? '#86efac' : '#fecaca';
    const badgeText = checkResult.ok
        ? `PASS ${checkResult.score}`
        : `FAIL ${checkResult.score} (${checkResult.issues.length})`;

    return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(title)}">`,
        `<rect x="0" y="0" width="${width}" height="${height}" rx="8" fill="#0f172a"/>`,
        `<rect x="0" y="0" width="${width}" height="${headerH}" rx="8" fill="#1e293b"/>`,
        `<text x="12" y="19" font-family="sans-serif" font-size="12" font-weight="600" fill="#f8fafc">${escapeXml(title)}</text>`,
        `<rect x="${width - 118}" y="6" width="106" height="18" rx="9" fill="${badgeBg}"/>`,
        `<text x="${width - 65}" y="18" text-anchor="middle" font-family="monospace" font-size="10" fill="${badgeFg}">${escapeXml(badgeText)}</text>`,
        ...wireEls,
        ...partEls,
        '</svg>'
    ].join('');
}
