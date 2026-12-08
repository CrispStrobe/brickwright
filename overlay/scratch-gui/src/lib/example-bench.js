export const normalizeDeviceId = id => String(id || '').trim().toLowerCase().replace(/_/g, '-');

// These targets deliberately have no Circuit-tab bench. Their board face and
// inputs live in the simulator/controller pane, so retargeting a program to
// one of them must not be rejected for lacking a circuit.json file.
export const SIMULATOR_ONLY_DEVICES = new Set(['microbit', 'calliopemini']);

/** Collect the actual Circuit Editor benches advertised by a gallery entry. */
export const circuitGalleryExample = example => {
    if (!example) return null;
    if (example.files?.cardiac) return example;
    const authored = normalizeDeviceId(example.authored || example.device) || null;
    const circuit = example.files?.circuit || example.benches?.[authored];
    if (!circuit) return null;
    const devices = [...new Set([authored, ...(example.devices || [])].filter(Boolean))].filter(device =>
        device === authored || (example.files?.program && example.benches?.[device]));
    return {
        ...example,
        files: {...example.files, circuit},
        ...(authored && {authored}),
        devices,
        ...(devices.length && {targets: devices.filter(device => !example.transformRefused?.[device])})
    };
};

/**
 * Resolve the circuit that belongs with a program target. Retargeting is an
 * atomic program+bench operation: returning the authored circuit for a newly
 * retargeted program would create a visually plausible but electrically false
 * project, so a missing generated bench is an explicit refusal.
 */
export const resolveExampleBench = (example, targetDevice, authoredDevice, override) => {
    const target = normalizeDeviceId(targetDevice);
    const authored = normalizeDeviceId(authoredDevice);
    const authoredPath = example && example.files && example.files.circuit;
    const retargeted = Boolean(target && authored && target !== authored);
    if (!retargeted) return {path: authoredPath || null, retargeted: false};
    if (SIMULATOR_ONLY_DEVICES.has(target)) return {path: null, retargeted: true};

    const entries = Object.entries((example && example.benches) || {});
    const indexed = entries.find(([device]) => normalizeDeviceId(device) === target);
    const path = override || (indexed && indexed[1]) || null;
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
export function requestExampleHandoff(host, type, detail, callback = 'onResult') {
    return new Promise(resolve => {
        const {signal} = detail;
        const finish = result => {
            signal?.removeEventListener('abort', cancel);
            resolve(result);
        };
        const cancel = () => finish({ok: false, cancelled: true});
        if (signal?.aborted) { cancel(); return; }
        signal?.addEventListener('abort', cancel, {once: true});
        const event = new CustomEvent(type, {cancelable: true, detail: {...detail, [callback]: finish}});
        try {
            if (host.dispatchEvent(event)) finish({ok: false, error: 'The Circuit example loader is unavailable.'});
        } catch (error) {
            finish({ok: false, error: error.message});
        }
    });
}
