const picoFlashBytes = 2 * 1024 * 1024;
const sector = 4096;
const maxSavedBytes = 512 * 1024;
const projectStorage = new WeakMap();

// The reviewed PicoBB UF2 includes an empty LittleFS image after the executable.
export const PICOBB_FLASH = Object.freeze({
    sha256: 'f0acd59bfd93182c2dcde4af65d36f3d20cf2e8eecc6c6ec760c1ac9654264d8',
    offset: 0x50000,
    length: 0x20000
});

export function picoFlashStorageFor (partition, sha256) {
    if (partition == null) return null;
    const {offset, length} = partition;
    if (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(sha256) || !Number.isInteger(offset) || !Number.isInteger(length) ||
        offset <= 0 || offset % sector || length <= 0 || length % sector || offset + length > picoFlashBytes) {
        throw new Error('Invalid Pico flash storage partition.');
    }
    return {offset, length, sha256: sha256.toLowerCase()};
}

const keyFor = ({sha256, offset, length}) => `${sha256}:${offset}:${length}`;
const picoBBKey = keyFor(PICOBB_FLASH);
const sameBytes = (bytes, baseline) => bytes.length === baseline.length &&
    bytes.every((byte, i) => byte === baseline[i]);

// A re-run within a project loads a fresh CPU and the reviewed firmware.
// Copy only its declared filesystem partition, never the executable flash.
export function mountPicoFlashStorage (project, flash, imageLength, partition, onChange) {
    if (!project || !partition) return null;
    const layout = picoFlashStorageFor(partition, partition.sha256);
    const {offset, length} = layout;
    const key = keyFor(layout);
    if (!(flash instanceof Uint8Array) || !Number.isSafeInteger(imageLength) || imageLength < 0) {
        throw new Error('Invalid Pico flash image.');
    }
    const end = offset + length;
    const seeded = key === picoBBKey && imageLength === end;
    if ((!seeded && offset < imageLength) || end > flash.length) {
        throw new Error('Pico flash storage overlaps the firmware or lies outside flash.');
    }
    let entries = projectStorage.get(project);
    if (!entries) {
        entries = new Map();
        projectStorage.set(project, entries);
    }
    const bytes = flash.subarray(offset, end);
    const initial = new Uint8Array(bytes);
    const previous = entries.get(key);
    if (previous) bytes.set(previous.bytes);
    const entry = {layout, bytes, initial};
    entries.set(key, entry);
    let last = previous ? new Uint8Array(bytes) : initial;
    let nextCheck = 0;
    let disposed = false;
    const ownsPartition = () => projectStorage.get(project) === entries && entries.get(key) === entry;
    return {
        tick (now) {
            if (disposed || !ownsPartition() || !Number.isFinite(now) || now < nextCheck) return;
            nextCheck = now + 1000;
            if (!sameBytes(bytes, last)) {
                last = new Uint8Array(bytes);
                onChange?.();
            }
        },
        dispose () {
            if (disposed) return;
            disposed = true;
            if (!ownsPartition()) return;
            // Detach from the old emulator before notifying the project. Its
            // change handler may save or start a replacement synchronously.
            const changed = !sameBytes(bytes, last);
            entry.bytes = new Uint8Array(bytes);
            if (changed) onChange?.();
        }
    };
}

/** Serialize a live Stage so Save works while the emulator is still running. */
export function capturePicoFlashProject (project) {
    const partitions = [];
    let total = 0;
    for (const {layout, bytes, initial} of projectStorage.get(project)?.values() || []) {
        if (initial && sameBytes(bytes, initial)) continue;
        total += bytes.length;
        if (total > maxSavedBytes) throw new Error('Pico flash storage exceeds 512 KiB per project.');
        const chunks = [];
        for (let i = 0; i < bytes.length; i += sector) {
            chunks.push(String.fromCharCode(...bytes.subarray(i, i + sector)));
        }
        partitions.push({...layout, data: btoa(chunks.join(''))});
    }
    return partitions.length ? {partitions} : undefined;
}

/** Validate and decode before any part of an incoming project is installed. */
export function decodePicoFlashProject (record) {
    const entries = new Map();
    let total = 0;
    if (!Array.isArray(record?.partitions)) throw new Error('Pico flash storage must contain partitions.');
    for (const item of record.partitions) {
        const layout = picoFlashStorageFor(item, item?.sha256);
        if (!layout) throw new Error('Invalid Pico flash storage partition.');
        const {length} = layout;
        total += length;
        if (total > maxSavedBytes) throw new Error('Pico flash storage exceeds 512 KiB per project.');
        const key = keyFor(layout);
        if (entries.has(key) || typeof item.data !== 'string' || item.data.length !== 4 * Math.ceil(length / 3)) {
            throw new Error('Invalid Pico flash storage data.');
        }
        let decoded;
        try {
            decoded = atob(item.data);
        } catch (error) {
            throw new Error('Invalid Pico flash storage data.', {cause: error});
        }
        if (decoded.length !== length || btoa(decoded) !== item.data) throw new Error('Invalid Pico flash storage data.');
        entries.set(key, {layout, bytes: Uint8Array.from(decoded, ch => ch.charCodeAt(0))});
    }
    return entries;
}

export function restorePicoFlashProject (project, partitions) {
    if (!project) return;
    if (!partitions?.size) {
        projectStorage.delete(project);
        return;
    }
    const entries = new Map();
    for (const [key, {layout, bytes}] of partitions) {
        entries.set(key, {layout: {...layout}, bytes: new Uint8Array(bytes)});
    }
    projectStorage.set(project, entries);
}
