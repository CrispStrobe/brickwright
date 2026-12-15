import {recordDiagnostic} from './bw-diagnostic-log.js';
import {resolveCodeTarget} from './code-source-document-record.js';

export const normalizeDeviceId = id => String(id || '').trim().toLowerCase().replace(/_/g, '-');

export const ATMEGA328P_FIRMWARE_BOARDS = new Set(['arduino-uno', 'arduino-nano']);
export const isAtmega328pCircuitFirmware = example =>
    example?.firmwareChip === 'atmega328p' && /\.hex$/i.test(example.files?.rom || '') &&
    ATMEGA328P_FIRMWARE_BOARDS.has(normalizeDeviceId(example.authored));

// These targets deliberately have no Circuit-tab bench. Their board face and
// inputs live in the simulator/controller pane, so retargeting a program to
// one of them must not be rejected for lacking a circuit.json file.
export const SIMULATOR_ONLY_DEVICES = new Set(['microbit', 'calliopemini']);

const benchDevice = id => resolveCodeTarget(normalizeDeviceId(id));

const forDevice = (entries, device) => Object.entries(entries || {})
    .find(([id]) => benchDevice(id) === device)?.[1];

// A curated program may be shared or authored separately for each bench.
export const exampleProgramForDevice = (example, target) =>
    forDevice(example?.programs, benchDevice(target)) || null;

/** Catalog drawings can carry a comment-only program file for their notes. */
export const isDrawingOnlyExample = example => example?.kind === 'circuit' && Boolean(example.files?.circuit) &&
    !example.files.rom && !example.device && !example.authored && !example.machine &&
    !example.devices?.length && !example.machines?.length && example.source == null;

/** Collect the actual Circuit Editor benches advertised by a gallery entry. */
export const circuitGalleryExample = example => {
    if (!example) return null;
    if (example.files?.cardiac) return example;
    const authored = benchDevice(example.authored || example.device) || null;
    const circuit = example.files?.circuit || forDevice(example.benches, authored);
    if (!circuit) return null;
    const avrFirmware = isAtmega328pCircuitFirmware(example);
    const devices = [...new Set([authored, ...(example.devices || [])].map(benchDevice).filter(Boolean))]
        .filter(device => device === authored || (forDevice(example.benches, device) &&
            (example.files?.program || (avrFirmware && ATMEGA328P_FIRMWARE_BOARDS.has(device)))));
    return {
        ...example,
        files: {...example.files, circuit},
        ...(authored && {authored}),
        devices,
        ...(devices.length && {targets: devices.filter(device => !forDevice(example.transformRefused, device))})
    };
};

/**
 * Resolve the circuit that belongs with a program target. Retargeting is an
 * atomic program+bench operation: returning the authored circuit for a newly
 * retargeted program would create a visually plausible but electrically false
 * project, so a missing generated bench is an explicit refusal.
 */
export const resolveExampleBench = (example, targetDevice, authoredDevice, override) => {
    const target = benchDevice(targetDevice);
    const authored = benchDevice(authoredDevice || example?.authored || example?.device);
    const authoredPath = example?.files?.circuit || forDevice(example?.benches, authored || target);
    const retargeted = Boolean(target && authored && target !== authored);
    if (!retargeted) return {path: authoredPath || null, retargeted: false};
    const refusal = forDevice(example?.transformRefused, target);
    if (refusal) return {path: null, retargeted: true, error: refusal};
    if (SIMULATOR_ONLY_DEVICES.has(target)) return {path: null, retargeted: true};
    const path = override || forDevice(example?.benches, target) || null;
    if (path) return {path, retargeted: true};
    return {
        path: null,
        retargeted: true,
        error: `cannot retarget ${example && example.id ? `"${example.id}" ` : ''}to ${target}: ` +
            'the matching circuit bench is not available'
    };
};

export async function fetchExampleBench(path, {signal, fetcher = fetch} = {}) {
    const response = await fetcher(`examples/${path}`, {signal});
    if (!response.ok) throw new Error(`Circuit HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data?.parts) || !(Array.isArray(data.wires) || Array.isArray(data.nets))) {
        throw new Error('The example circuit is missing parts, wires or nets.');
    }
    return data;
}

/** The receiving panel claims the event and settles it when its changes are live. */
export function requestExampleHandoff(host, type, detail, callback = 'onResult',
    unavailableError = 'The Circuit example loader is unavailable.') {
    return new Promise(resolve => {
        const {signal} = detail;
        const operation = recordDiagnostic('examples', 'handoff requested', {
            type, example: detail.exampleId || detail.example?.id, device: detail.device
        });
        let settled = false;
        const finish = reply => {
            if (settled) return;
            settled = true;
            const result = reply && typeof reply.ok === 'boolean' ? reply :
                {ok: false, error: 'The example loader returned an invalid response.'};
            signal?.removeEventListener('abort', cancel);
            recordDiagnostic('examples', 'handoff settled', {
                operation, type, outcome: result.ok ? 'accepted' : result.cancelled ? 'cancelled' : 'failed'
            }, result.error ? 'warn' : 'info');
            resolve(result);
        };
        const cancel = () => finish({ok: false, cancelled: true});
        if (signal?.aborted || detail.isCurrent?.() === false) { cancel(); return; }
        signal?.addEventListener('abort', cancel, {once: true});
        const event = new CustomEvent(type, {cancelable: true, detail: {...detail, [callback]: finish}});
        try {
            if (host.dispatchEvent(event)) finish({ok: false, error: unavailableError});
        } catch (error) {
            finish({ok: false, error: error.message});
        }
    });
}
