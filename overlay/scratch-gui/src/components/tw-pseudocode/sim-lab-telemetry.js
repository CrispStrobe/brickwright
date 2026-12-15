// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors

export const READINGS_STEP_MS = 100;
const READINGS_SAMPLES = 100;
const MISSING = '–';
const refOf = device => device.id ?? device.part ?? device.port;

const distanceValue = reading => {
    const raw = reading?.raw?.distance;
    if (!reading?.ok || !Number.isFinite(raw) || raw < 0 || !Number.isFinite(reading.value) || reading.value < 0) return null;
    return reading.value;
};
export const readDistance = (api, device) => distanceValue(api.readSensor(refOf(device)));

const motorReading = (api, device) => {
    const reading = api.encoder(refOf(device));
    const angle = reading?.ok && Number.isFinite(reading.angleDeg) ? reading.angleDeg : null;
    const speed = reading?.ok && Number.isFinite(reading.speedDps) ? reading.speedDps : null;
    if (angle === null && speed === null) return {value: null, now: MISSING};
    return {
        value: angle,
        now: `${angle === null ? MISSING : `${Math.round(angle)}°`} · ${speed === null ? MISSING : `${Math.round(speed)} °/s`}`
    };
};
const sensorReading = (api, device) => {
    const reading = api.readSensor(refOf(device));
    if (device.kind === 'distance') {
        const value = distanceValue(reading);
        return {value, now: value === null ? MISSING : `${value} cm`};
    }
    const absent = reading?.raw && Object.keys(reading.raw).every(key => key === 'kind');
    const value = reading?.ok && !absent ? reading.value : null;
    if (Number.isFinite(value)) return {value, now: String(value)};
    return {value: null, now: typeof value === 'string' && value ? value : MISSING};
};

/** Live values can refresh while paused, without adding points at the same simulated instant. */
export const updateReadings = (history, api, time, append) => {
    let next = history;
    const devices = new Set();
    const store = (key, {now, value}) => {
        devices.add(key);
        const previous = history.get(key);
        if (!append && previous?.now === now) return;
        const entry = previous ? {...previous, now} : {now, values: [], at: null};
        if (append) {
            // Reserve positions for samples that were missed while the panel or physics was idle.
            const gap = entry.at === null ? 0 : Math.min(READINGS_SAMPLES, Math.max(0,
                Math.floor((time - entry.at) / READINGS_STEP_MS) - 1));
            entry.values = [...entry.values, ...Array(gap).fill(null), value].slice(-READINGS_SAMPLES);
            entry.at = time;
        }
        if (next === history) next = new Map(history);
        next.set(key, entry);
    };
    for (const motor of api.motors()) store(`motor-${refOf(motor)}`, motorReading(api, motor));
    for (const sensor of api.sensors()) store(`sensor-${refOf(sensor)}`, sensorReading(api, sensor));
    for (const key of history.keys()) {
        if (devices.has(key)) continue;
        if (next === history) next = new Map(history);
        next.delete(key);
    }
    return next;
};

/** Keep a row's identity stable, even when two virtual hubs expose the same port name. */
export const deviceReadingRows = (devices, prefix, history, label) => {
    const ports = new Map();
    for (const {port} of devices) if (port != null) ports.set(port, (ports.get(port) || 0) + 1);
    return devices.map(device => {
        const ref = refOf(device);
        const key = `${prefix}-${ref}`;
        const samePort = ports.get(device.port) > 1;
        const port = samePort && device.hub ? `${device.hub} · ${device.port}` : device.port ?? ref;
        const display = history.get(key);
        return {
            key,
            testId: `${prefix}-${samePort ? ref : device.port ?? ref}`,
            label: label(device, port),
            now: display?.now ?? '…',
            values: display?.values ?? []
        };
    });
};

export const sparkPath = (values, width, height) => {
    const numbers = values.filter(Number.isFinite);
    if (numbers.length < 2) return '';
    const lo = Math.min(...numbers);
    const hi = Math.max(...numbers);
    const mid = lo / 2 + hi / 2;
    const halfRange = hi / 2 - lo / 2;
    const step = width / (values.length - 1);
    let path = '';
    let joined = false;
    values.forEach((value, i) => {
        if (!Number.isFinite(value)) { joined = false; return; }
        const x = step * i;
        const y = height / 2 - (halfRange > 0 ? ((value - mid) / halfRange) * (height / 2 - 2) : 0);
        path += `${joined ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        joined = true;
    });
    return path;
};
