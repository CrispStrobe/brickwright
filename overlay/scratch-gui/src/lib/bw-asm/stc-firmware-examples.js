import {computeLeadMap, FOOTPRINTS} from 'bw-circuit-ui/model/footprints.js';
import {stcAssemblyFirmware} from './stc-image.js';

// The picker and replacement prompt share the same bilingual metadata.
const TEXT = {
    en: {
        'hourglass-stage2': {label: 'Hourglass: LED scan and release',
            description: 'Early hourglass firmware alternates driving one LED and releasing the pins to high impedance. A second LED checks that an unselected line stays dark. Later tilt, sleep and EEPROM stages are not included.'},
        'clock-mod4': {label: 'Clock: four digits and DS1302',
            description: 'Four-digit clock firmware reads the DS1302 and multiplexes common-anode displays. The electrical simulation can run slower than real time. NMEA is disabled; EEPROM settings persistence is not simulated.'}
    },
    de: {
        'hourglass-stage2': {label: 'Sanduhr: LED und hochohmige Pins',
            description: 'Die frühe Sanduhr-Firmware schaltet eine LED ein und gibt die Pins anschließend hochohmig frei. Eine zweite LED zeigt, dass eine unbenutzte Leitung dunkel bleibt. Spätere Neigungs-, Schlaf- und EEPROM-Stufen sind nicht enthalten.'},
        'clock-mod4': {label: 'Uhr: vier Ziffern und DS1302',
            description: 'Die Uhr-Firmware liest den DS1302 und multiplext Anzeigen mit gemeinsamer Anode. Die elektrische Simulation kann langsamer als Echtzeit laufen. NMEA ist ausgeschaltet; EEPROM-Einstellungen werden nicht dauerhaft gespeichert.'}
    }
};

export const STC_FIRMWARE_EXAMPLES = Object.freeze(Object.keys(TEXT.en).map(id => ({
    id, device: 'stc15w408as', label: TEXT.en[id].label, labelDe: TEXT.de[id].label,
    description: TEXT.en[id].description, descriptionDe: TEXT.de[id].description
})));

export const STC_FIRMWARE_ASSET_ROOT = 'static/firmware/bw8051-1/';

// Lay out the shipped circuits without changing their component connections.
const hourglassSeats = {MCU: [1, 'e3'], R1: [1, 'a26'], L1: [1, 'a33'], R2: [1, 'f26'], L2: [1, 'f33']};
const clockSeats = {
    MCU: [1, 'e3'], RTC: [1, 'e23'], BAT: [1, 'a28'], LIGHT: [1, 'a32'], TEMP: [1, 'f32'],
    S1: [1, 'e39'], S2: [1, 'e43'], BZ: [1, 'a48'], VCC: [1, 'a54'], GND: [1, 'f54']
};
const clockDigitPins = {e: ['a', 'b', 'common', 'c', 'dp'], f: ['g', 'f', 'e', 'd']};
const clockRtcPins = {e: ['vcc1', 'sclk', 'io', 'ce'], f: ['vcc', 'x1', 'x2', 'gnd']};
const dipLeads = (rows, column) => Object.fromEntries(Object.entries(rows).flatMap(([row, pins]) =>
    pins.map((pin, offset) => [pin, `${row}${column + offset}`])));

function seatFirmwareCircuit (circuit, id) {
    const clock = id === 'clock-mod4';
    const seats = {...(clock ? clockSeats : hourglassSeats)};
    const leadMaps = {};
    if (clock) {
        leadMaps.RTC = dipLeads(clockRtcPins, 23);
        for (let digit = 0; digit < 4; digit++) {
            const column = 3 + 14 * digit;
            seats[`D${digit}`] = [2, `e${column}`];
            leadMaps[`D${digit}`] = dipLeads(clockDigitPins, column);
            seats[`Q${digit}`] = [2, `a${column + 7}`];
            seats[`RB${digit}`] = [2, `f${column + 7}`];
            seats[`RS${digit}`] = [3, `a${6 + 10 * digit}`];
            seats[`RS${digit + 4}`] = [3, `f${6 + 10 * digit}`];
        }
    }
    // Accept authored placements in a newer supplier file and leave arbitrary
    // circuit inputs intact. This layout belongs to these exact two fixtures.
    if (circuit.parts.some(part => part.kind === 'breadboard') ||
        !Object.keys(seats).every(name => circuit.parts.some(part => part.id === name))) return circuit;

    const breadboardId = n => `firmware-breadboard-${n}`;
    const parts = Array.from({length: clock ? 3 : 1}, (_, index) => ({
        id: breadboardId(index + 1), kind: 'breadboard', params: {}, x: 470, y: 240 + 265 * index, rotation: 0
    }));
    for (const part of circuit.parts) {
        const placement = seats[part.id];
        if (!placement) {
            parts.push(clock && part.id === 'Y1' ? {...part, x: 395, y: 420} : part);
            continue;
        }
        const [board, hole] = placement;
        const leads = leadMaps[part.id] || computeLeadMap(FOOTPRINTS[part.kind], hole);
        const leadMap = Object.fromEntries(Object.entries(leads).filter(([terminal]) => part.terminals.includes(terminal)));
        parts.push({...part, seat: {boardId: breadboardId(board), leadMap}});
    }
    return {...circuit, parts};
}

/** Both artifacts load before the caller changes the current circuit. */
export async function loadStcFirmwareExample (id, fetchAsset = globalThis.fetch) {
    const example = STC_FIRMWARE_EXAMPLES.find(item => item.id === id);
    if (!example) throw new Error('Unknown STC firmware example');
    const read = async suffix => {
        const response = await fetchAsset(`${STC_FIRMWARE_ASSET_ROOT}${id}.${suffix}`);
        if (!response.ok) throw new Error(`${id}.${suffix}: HTTP ${response.status}`);
        return suffix === 'json' ? response.json() : response.text();
    };
    const [circuit, hex] = await Promise.all([read('json'), read('hex')]);
    if (!Array.isArray(circuit.parts) || !(Array.isArray(circuit.nets) || Array.isArray(circuit.wires))) {
        throw new Error('Firmware example has no circuit');
    }
    const device = String(circuit.board?.device || '').toLowerCase();
    if (device !== example.device) throw new Error('Firmware example has an unexpected chip');
    const detail = stcAssemblyFirmware({target: device, bytes: new TextEncoder().encode(hex)}, circuit.board?.fosc);
    detail.firmware.name = `${id}.hex`;
    return {example, circuit: seatFirmwareCircuit(circuit, id), detail};
}
