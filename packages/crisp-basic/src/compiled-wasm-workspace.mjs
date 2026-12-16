// SPDX-License-Identifier: BSD-3-Clause
// Managed file ABI for a single compiled WASM invocation. All paths refer
// to byte arrays supplied by or returned to the caller.
import {SDLIDE_DEBUG_STATUS, SDLIDE_DEBUG_COMMAND, readSDLIDEDebugStatus, writeSDLIDEDebugCommand}
    from './sdlide-web-debug.mjs';

const MAX_BYTES = 16 * 1024 * 1024;
const MAX_FILES = 256;
const MAX_CHANNELS = 8;
const OPEN = 0, CLOSE = 1, READ = 2, WRITE = 3, SEEK = 4, TELL = 5, DELETE = 6;
const OPEN_DIRECTORY = 3, OPEN_APPEND = 4;
const WORKSPACE_ROOT = '/workspace', TEMP_ROOT = '/tmp';
const typedArrayPrototype = Object.getPrototypeOf(Uint8Array.prototype);
const {get: typedArrayBuffer} = Object.getOwnPropertyDescriptor(typedArrayPrototype, 'buffer');
const {get: typedArrayByteLength} = Object.getOwnPropertyDescriptor(typedArrayPrototype, 'byteLength');
const {get: typedArrayByteOffset} = Object.getOwnPropertyDescriptor(typedArrayPrototype, 'byteOffset');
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
function workspaceName(path) {
    // The SDL renderer returns absolute paths inside this virtual mount.
    // Keep host input and output keys relative, with identical validation.
    if (path.startsWith(TEMP_ROOT + '/')) {
        return validName(path.slice(TEMP_ROOT.length + 1)) ? path : null;
    }
    const name = path.startsWith(WORKSPACE_ROOT + '/') ? path.slice(WORKSPACE_ROOT.length + 1) : path;
    return validName(name) ? name : null;
}

function directoryPrefix(path) {
    if (path.endsWith('/')) path = path.slice(0, -1);
    if (path === '.' || path === WORKSPACE_ROOT) return '';
    if (path === TEMP_ROOT) return TEMP_ROOT + '/';
    const name = workspaceName(path);
    return name === null ? null : name + '/';
}

function directoryEntries(files, prefix) {
    if (prefix === null) return null;
    const names = new Set(['.', '..']);
    for (const path of files.keys()) {
        if (path.startsWith(prefix) && (prefix || !path.startsWith('/')))
            names.add(path.slice(prefix.length).split('/', 1)[0]);
    }
    return prefix === '' || prefix === TEMP_ROOT + '/' || names.size > 2 ? [...names] : null;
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

export function workspaceChanges(changes, copyBytes = false) {
    if (!isWorkspaceRecord(changes) || !Array.isArray(changes.deleted) || changes.deleted.length > MAX_FILES)
        throw new TypeError('Invalid compiled workspace changes');
    const files = Object.fromEntries(workspaceEntries(changes.files, copyBytes));
    const deleted = [...changes.deleted];
    if (new Set(deleted).size !== deleted.length ||
        deleted.some(name => typeof name !== 'string' || !validName(name) || Object.hasOwn(files, name)))
        throw new TypeError('Invalid compiled workspace deletions');
    return {files, deleted};
}

function validProgram(bytes) {
    if (!bytes[0]) return false;
    for (let offset = 0; offset < bytes.length && bytes[offset];) {
        const size = bytes[offset];
        if (size < 4 || size > bytes.length - offset || bytes[offset + size - 1] !== 13) return false;
        offset += size;
    }
    return true;
}

export function workspaceProgram(value, copyBytes = false) {
    if (!isWorkspaceRecord(value) || typeof value.path !== 'string' || value.path.length > 255 ||
        (!value.path.startsWith(WORKSPACE_ROOT + '/') && !value.path.startsWith(TEMP_ROOT + '/')) ||
        workspaceName(value.path) === null || typedArrayName.call(value.program) !== 'Uint8Array' ||
        typedArrayByteLength.call(value.program) > MAX_BYTES)
        throw new TypeError('Invalid compiled workspace program');
    const bytes = new Uint8Array(typedArrayBuffer.call(value.program), typedArrayByteOffset.call(value.program),
        typedArrayByteLength.call(value.program));
    const program = copyBytes ? new Uint8Array(bytes) : bytes;
    if (!validProgram(program)) throw new TypeError('Invalid tokenized BASIC records');
    return {
        path: value.path,
        program,
        workspace: Object.fromEntries(workspaceEntries(value.workspace, copyBytes))
    };
}

export function workspaceTransport(snapshot, memoryBytes, sdlideDebug) {
    const files = new Map(Object.entries(snapshot).map(([name, bytes]) => [name, {bytes, size: bytes.length}]));
    const channels = new Map();
    const synced = new Set(files.keys()), changed = new Set();
    const mark = name => {
        if (name.startsWith('/')) return;
        if (files.has(name) || synced.has(name)) changed.add(name);
        else changed.delete(name);
    };
    let capacity = [...files.values()].reduce((sum, file) => sum + file.bytes.length, 0);
    const snapshotFiles = () => {
        const retained = [...files].filter(([name]) => !name.startsWith('/'));
        return Object.fromEntries(retained.map(([name, file]) => [name, file.bytes.slice(0, file.size)]));
    };

    return {
        request(operation, handle, first, second) {
            if (operation === DELETE) {
                if (handle !== 0 || second < 1 || second > 255) return -1;
                const name = workspaceName(String.fromCharCode(...memoryBytes(first, second)));
                const file = files.get(name);
                // A renderer can own scratch output from commands like *GSAVE.
                // Distinguish that lookup from a blocked or invalid deletion.
                if (!file) return name?.startsWith(TEMP_ROOT + '/') ? -2 : -1;
                if ([...channels.values()].some(channel => channel.file === file)) return -1;
                files.delete(name);
                capacity -= file.bytes.length;
                mark(name);
                return 0;
            }
            if (operation === OPEN) {
                if (handle < 0 || handle > OPEN_APPEND || second < 1 || second > 255 || channels.size === MAX_CHANNELS)
                    return 0;
                const path = String.fromCharCode(...memoryBytes(first, second));
                let id = 1;
                while (channels.has(id)) id++;
                if (handle === OPEN_DIRECTORY) {
                    const names = directoryEntries(files, directoryPrefix(path));
                    if (!names) return 0;
                    channels.set(id, {names, position: 0});
                    return id;
                }
                const name = workspaceName(path);
                if (!name) return 0;
                if (sdlideDebug && name === SDLIDE_DEBUG_STATUS && handle === 0) {
                    const bytes = readSDLIDEDebugStatus(sdlideDebug);
                    if (!bytes) return 0;
                    channels.set(id, {name, file: {bytes, size: bytes.length}, position: 0, writable: false});
                    return id;
                }
                let file = files.get(name);
                const append = handle === OPEN_APPEND;
                if (!file && (handle === 1 || append)) {
                    if (files.size === MAX_FILES) return 0;
                    // Keep new files mountable in SDL's filesystem.
                    const directory = name + '/';
                    for (const existing of files.keys()) {
                        if (existing.startsWith(directory) || name.startsWith(existing + '/')) return 0;
                    }
                    file = {bytes: new Uint8Array(0), size: 0};
                    files.set(name, file);
                    mark(name);
                }
                if (!file) return 0;
                if (handle === 1) {
                    capacity -= file.bytes.length;
                    file.bytes = new Uint8Array(0);
                    file.size = 0;
                    mark(name);
                }
                channels.set(id, {name, file, position: append ? file.size : 0, writable: handle !== 0, append});
                return id;
            }
            const channel = channels.get(handle);
            if (!channel) return -1;
            if (operation === CLOSE) {
                if (sdlideDebug && channel.name === SDLIDE_DEBUG_COMMAND && channel.writable && channel.file.size === 8)
                    writeSDLIDEDebugCommand(sdlideDebug, channel.file.bytes);
                channels.delete(handle);
                return 0;
            }
            if (channel.names) {
                if (operation !== READ || second < 1 || second > 256) return -1;
                const name = channel.names[channel.position];
                if (name === undefined) return 0;
                if (name.length >= second) return -1;
                const bytes = memoryBytes(first, second);
                for (let i = 0; i < name.length; i++) bytes[i] = name.charCodeAt(i);
                bytes[name.length] = 0;
                channel.position++;
                return name.length + 1;
            }
            const {file} = channel;
            const position = channel.append && operation === WRITE ? file.size : channel.position;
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
            mark(channel.name);
            return second;
        },
        takeChanges() {
            if (!changed.size) return undefined;
            const updated = [], deleted = [];
            for (const name of changed) {
                const file = files.get(name);
                if (file) {
                    updated.push([name, file.bytes.slice(0, file.size)]);
                    synced.add(name);
                } else {
                    deleted.push(name);
                    synced.delete(name);
                }
            }
            changed.clear();
            return {files: Object.fromEntries(updated), deleted};
        },
        launch(path) {
            const name = workspaceName(path);
            if (!name) return {error: 204};
            const temporary = name.startsWith('/');
            const absolute = temporary ? name : WORKSPACE_ROOT + '/' + name;
            if (absolute.length > 255) return {error: 204};
            const file = files.get(name);
            if (!file) return {error: 214};
            if ([...channels.values()].some(channel => channel.file === file && channel.writable) ||
                !validProgram(file.bytes.subarray(0, file.size))) return {error: 189};
            const workspace = snapshotFiles();
            return {path: absolute, program: temporary ? file.bytes.slice(0, file.size) : workspace[name], workspace};
        },
        snapshot: snapshotFiles
    };
}
