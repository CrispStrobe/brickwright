// SPDX-License-Identifier: BSD-3-Clause
// Managed file ABI for a single compiled WASM invocation. All paths refer
// to byte arrays supplied by or returned to the caller.
const MAX_BYTES = 16 * 1024 * 1024;
const MAX_FILES = 256;
const MAX_CHANNELS = 8;
const OPEN = 0, CLOSE = 1, READ = 2, WRITE = 3, SEEK = 4, TELL = 5, DELETE = 6;
const typedArrayPrototype = Object.getPrototypeOf(Uint8Array.prototype);
const {get: typedArrayByteLength} = Object.getOwnPropertyDescriptor(typedArrayPrototype, 'byteLength');
const {get: typedArrayName} = Object.getOwnPropertyDescriptor(typedArrayPrototype, Symbol.toStringTag);
const objectConstructorSource = Function.prototype.toString.call(Object);

function isWorkspaceRecord(value) {
    if (!value || typeof value !== 'object') return false;
    const prototype = Object.getPrototypeOf(value);
    if (prototype === null || prototype === Object.prototype) return true;
    if (Object.getPrototypeOf(prototype) !== null) return false;
    // A plain record from another realm has that realm's Object.prototype.
    const constructor = Object.getOwnPropertyDescriptor(prototype, 'constructor')?.value;
    return typeof constructor === 'function' && constructor.prototype === prototype &&
        Function.prototype.toString.call(constructor) === objectConstructorSource;
}

function validName(name) {
    return name.length > 0 && name.length <= 255 &&
        !/[^\x20-\xff]|[\x7f\\:"]/u.test(name) &&
        name.split('/').every(part => part && part !== '.' && part !== '..');
}

function workspaceEntries(workspace, copyBytes) {
    if (!isWorkspaceRecord(workspace))
        throw new TypeError('workspace must be a record of relative file names and Uint8Array values');
    const names = Object.keys(workspace);
    if (names.length > MAX_FILES) throw new RangeError('workspace exceeds 256 files');
    let total = 0;
    return names.map(name => {
        const bytes = workspace[name];
        if (!validName(name) || typedArrayName.call(bytes) !== 'Uint8Array')
            throw new TypeError('workspace requires relative Latin-1 file names and Uint8Array values');
        // Use the view's actual length and bytes, even if the caller has
        // overridden its byteLength property or iterator.
        total += typedArrayByteLength.call(bytes);
        if (total > MAX_BYTES) throw new RangeError('workspace exceeds 16 MiB');
        return [name, copyBytes ? new Uint8Array(bytes) : bytes];
    });
}

export function copyWorkspace(workspace) {
    return Object.fromEntries(workspaceEntries(workspace, true));
}

export function validateWorkspace(workspace) {
    workspaceEntries(workspace, false);
}

export function workspaceTransport(snapshot, memoryBytes) {
    const files = new Map(Object.entries(snapshot).map(([name, bytes]) => [name, {bytes, size: bytes.length}]));
    const channels = new Map();
    let capacity = [...files.values()].reduce((sum, file) => sum + file.bytes.length, 0);

    return {
        request(operation, handle, first, second) {
            if (operation === DELETE) {
                if (handle !== 0 || second < 1 || second > 255) return -1;
                const name = String.fromCharCode(...memoryBytes(first, second));
                const file = files.get(name);
                if (!file || [...channels.values()].some(channel => channel.file === file)) return -1;
                files.delete(name);
                capacity -= file.bytes.length;
                return 0;
            }
            if (operation === OPEN) {
                if (handle < 0 || handle > 2 || second < 1 || second > 255) return 0;
                const name = String.fromCharCode(...memoryBytes(first, second));
                if (!validName(name) || channels.size === MAX_CHANNELS) return 0;
                let file = files.get(name);
                if (handle === 1) {
                    if (!file) {
                        if (files.size === MAX_FILES) return 0;
                        file = {bytes: new Uint8Array(0), size: 0};
                        files.set(name, file);
                    }
                    capacity -= file.bytes.length;
                    file.bytes = new Uint8Array(0);
                    file.size = 0;
                }
                if (!file) return 0;
                let id = 1;
                while (channels.has(id)) id++;
                channels.set(id, {file, position: 0, writable: handle !== 0});
                return id;
            }
            const channel = channels.get(handle);
            if (!channel) return -1;
            const {file, position} = channel;
            if (operation === CLOSE) {
                channels.delete(handle);
                return 0;
            }
            if (operation === TELL) return position;
            if (operation === SEEK) {
                if (second < 0 || second > 2) return -1;
                const destination = [0, position, file.size][second] + first;
                if (destination < 0 || destination > MAX_BYTES) return -1;
                channel.position = destination;
                return 0;
            }
            if ((operation !== READ && operation !== WRITE) || second < 0 || second > 256)
                return -1;
            const bytes = memoryBytes(first, second);
            if (operation === READ) {
                const count = Math.min(second, Math.max(0, file.size - position));
                bytes.set(file.bytes.subarray(position, position + count));
                channel.position += count;
                return count;
            }
            if (!channel.writable) return -1;
            if (!second) return 0;
            const end = position + second;
            if (end > file.bytes.length) {
                let available = MAX_BYTES - capacity + file.bytes.length;
                if (end > available) {
                    const used = [...files.values()].reduce((sum, entry) => sum + entry.size, 0);
                    if (end > MAX_BYTES - used + file.size) return -1;
                    // Reclaim spare allocation before charging it against
                    // another file's data allowance.
                    for (const other of files.values()) {
                        if (other === file || other.bytes.length === other.size) continue;
                        capacity -= other.bytes.length - other.size;
                        other.bytes = other.bytes.slice(0, other.size);
                    }
                    available = MAX_BYTES - capacity + file.bytes.length;
                }
                const grown = new Uint8Array(Math.min(available, Math.max(end, file.bytes.length * 2)));
                grown.set(file.bytes);
                capacity += grown.length - file.bytes.length;
                file.bytes = grown;
            }
            file.bytes.set(bytes, position);
            file.size = Math.max(file.size, end);
            channel.position = end;
            return second;
        },
        snapshot() {
            return Object.fromEntries([...files].map(([name, file]) => [name, file.bytes.slice(0, file.size)]));
        }
    };
}
