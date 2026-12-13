// Whole-project autosave with a version list, like Tinkercad's.
//
// WHAT: the same archive File > Save writes (blocks, costumes, sounds, plus the
// Code / Circuit / Widgets / Robot Lab state and editable artwork that ride in
// it, lib/bw-project-bundle.js), so restoring a version restores every editor.
//
// WHEN: at most once per interval while something changed (the project's
// changed flag or any editor's history), and when the page is hidden. An
// archive identical to the newest version is not stored again.
//
// WHERE (Settings > Autosave & history…):
//   - always: this browser's IndexedDB, newest `keep` versions;
//   - optionally a folder: the desktop app writes into a folder chosen in a
//     native dialog (the Rust side owns the path, apps/tauri/src-tauri/src/
//     fileio.rs); Chromium browsers can use a folder picked with the File
//     System Access API. Folder failures never stop the browser copy.

import {attachBrickwrightState} from './bw-project-bundle.js';
import {writeArtworkToZip} from './bw-artwork-bundle.js';
import {subscribeUndoState} from './global-undo.js';
import {runProjectOperation} from './bw-project-operation.js';

const SETTINGS_KEY = 'bw-autosave-settings';
// Set while the project has unsaved changes, cleared when it is saved or
// replaced: still set at the next start means the last session ended unsaved
// (a crash, a killed app, a closed tab), and its autosave is offered back.
const UNCLEAN_KEY = 'bw-autosave-unclean';
const RECOVERY_WINDOW_MS = 24 * 60 * 60 * 1000;
let previousUnclean = null;
const DB_NAME = 'bw-autosave';
const DEFAULTS = Object.freeze({enabled: true, intervalSec: 60, keep: 30});
const MIN_INTERVAL = 15;
const MAX_INTERVAL = Math.floor(0x7fffffff / 1000);
const MAX_KEEP = 200;

const listeners = new Set();
let status = {lastSavedAt: 0, lastError: '', saving: false, folder: null, folderError: '', versionsRevision: 0};
let sessionSettings = null;
let dirty = false;
let dirtyRevision = 0;
let timer = null;
let vmRef = null;
let storeRef = null;
let lastDigest = '';
let pendingSave = null;
let restoring = false;

const markDirty = () => {
    dirty = true;
    dirtyRevision++;
};

const nativeInvoke = () => {
    const tauri = typeof window !== 'undefined' && window.__TAURI__;
    return tauri && tauri.core && typeof tauri.core.invoke === 'function' ? tauri.core.invoke : null;
};

export const isAndroidApp = () => !!nativeInvoke() && typeof navigator !== 'undefined' &&
    /Android/i.test(navigator.userAgent);

const boundedInteger = (input, fallback, min, max) => {
    const value = Number(input);
    return Number.isFinite(value) && value !== 0 ? Math.min(max, Math.max(min, Math.floor(value))) : fallback;
};
const normalizeSettings = saved => ({
    enabled: saved?.enabled !== false,
    intervalSec: boundedInteger(saved?.intervalSec, DEFAULTS.intervalSec, MIN_INTERVAL, MAX_INTERVAL),
    keep: boundedInteger(saved?.keep, DEFAULTS.keep, 1, MAX_KEEP)
});

export const readSettings = () => {
    if (sessionSettings) return {...sessionSettings};
    try {
        return normalizeSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
    } catch {
        return {...DEFAULTS};
    }
};

const emit = () => {
    const snapshot = {...status, settings: readSettings()};
    for (const listener of listeners) {
        try {
            listener(snapshot);
        } catch (e) { /* a broken listener must not stop autosave */ }
    }
};

export const subscribeAutosave = listener => {
    listeners.add(listener);
    listener({...status, settings: readSettings()});
    return () => listeners.delete(listener);
};

export const writeSettings = changes => {
    const next = normalizeSettings({...readSettings(), ...changes});
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
        sessionSettings = null;
    } catch {
        sessionSettings = {...next};
    }
    schedule();
    emit();
    return next;
};

// ---- IndexedDB ----
let dbPromise = null;
const openDb = () => {
    if (!dbPromise) {
        const opening = new Promise((resolve, reject) => {
            if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB is unavailable'));
            const request = indexedDB.open(DB_NAME, 1);
            let refused = false;
            const fail = error => {
                refused = true;
                reject(error);
            };
            request.onblocked = () => fail(new Error('Autosave storage is busy in another window'));
            request.onupgradeneeded = () => {
                if (refused) {
                    request.transaction?.abort();
                    return;
                }
                const db = request.result;
                if (!db.objectStoreNames.contains('versions')) {
                    db.createObjectStore('versions', {keyPath: 'id', autoIncrement: true});
                }
                if (!db.objectStoreNames.contains('handles')) db.createObjectStore('handles');
            };
            request.onsuccess = () => {
                const db = request.result;
                if (refused) { db.close(); return; }
                db.onclose = release;
                db.onversionchange = () => { db.close(); release(); };
                resolve(db);
            };
            request.onerror = () => fail(request.error);
        });
        const release = () => { if (dbPromise === opening) dbPromise = null; };
        dbPromise = opening;
        opening.catch(release);
    }
    return dbPromise;
};

const tx = async (storeName, mode, work) => {
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, mode);
        const result = work(transaction.objectStore(storeName));
        transaction.oncomplete = () => resolve(result && 'result' in result ? result.result : result);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error('Autosave storage aborted'));
    });
};

/**
 * @returns {Promise<Array<{id: number, at: number, title: string, size: number}>>} newest first
 */
export const listVersions = async () => {
    const all = await tx('versions', 'readonly', store => store.getAll());
    return (all || []).map(({id, at, title, size, reason}) => ({id, at, title, size, reason}))
        .sort((a, b) => b.at - a.at || b.id - a.id);
};

const prune = async (keep, preserveId) => {
    const versions = await listVersions();
    const doomed = versions.slice(keep).map(version => version.id).filter(id => id !== preserveId);
    if (doomed.length) await tx('versions', 'readwrite', store => doomed.forEach(id => store.delete(id)));
};

// ---- folder targets ----
let folderRevision = 0;
let folderChanging = null;
let nativeFolderChange = Promise.resolve();

const changeFolder = async work => {
    const revision = ++folderRevision;
    folderChanging = revision;
    try {
        return await work(revision);
    } finally {
        if (folderChanging === revision) folderChanging = null;
    }
};

// The native picker writes its selection before it replies. Keep native
// choose and clear requests ordered even if the earlier dialog is still open.
const changeNativeFolder = work => {
    const changing = nativeFolderChange.then(work);
    nativeFolderChange = changing.catch(() => {});
    return changing;
};


const folderLabel = async () => {
    // An older Android build may have enabled an app-private folder. Keep the
    // accessible in-app versions, but stop writing that invisible extra copy.
    if (isAndroidApp()) return null;
    const invoke = nativeInvoke();
    if (invoke) {
        const folder = await Promise.resolve(invoke('autosave_folder')).catch(() => null);
        return folder ? {kind: 'native', name: folder} : null;
    }
    const handle = await tx('handles', 'readonly', store => store.get('folder')).catch(() => null);
    return handle ? {kind: 'browser', name: handle.name, handle} : null;
};

export const folderPickerAvailable = () => !isAndroidApp() && (!!nativeInvoke() ||
    (typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function'));

/**
 * The app on a phone or tablet has no folder picker: "choosing" turns on its own
 * Autosave folder (on iPad/iPhone visible in the Files app), so there is nothing to change.
 * @returns {boolean} true in the native app on a touch device
 */
export const fixedFolder = () => !isAndroidApp() && !!nativeInvoke() && typeof navigator !== 'undefined' &&
    navigator.maxTouchPoints > 1 && /iPad|iPhone|Macintosh/.test(navigator.userAgent);

/**
 * Choose the autosave folder (native dialog in the app, directory picker in Chromium).
 * @returns {Promise<?string>} the folder's name, or null when cancelled
 */
export const chooseFolder = () => changeFolder(async revision => {
    if (isAndroidApp()) throw new Error('Android autosaves stay inside the app; download a saved version to keep a file.');
    const invoke = nativeInvoke();
    if (invoke) {
        const folder = await changeNativeFolder(() => revision === folderRevision && invoke('choose_autosave_folder'));
        await refreshFolder(revision);
        return revision === folderRevision ? folder || null : null;
    }
    if (typeof window === 'undefined' || typeof window.showDirectoryPicker !== 'function') {
        throw new Error('This browser cannot save into a folder');
    }
    let handle;
    try {
        handle = await window.showDirectoryPicker({id: 'bw-autosave', mode: 'readwrite'});
    } catch (error) {
        if (error?.name === 'AbortError') return null;
        throw error;
    }
    if (revision !== folderRevision) return null;
    await tx('handles', 'readwrite', store => store.put(handle, 'folder'));
    await refreshFolder(revision);
    return revision === folderRevision ? handle.name : null;
});

export const clearFolder = () => changeFolder(async revision => {
    const invoke = nativeInvoke();
    if (invoke) await changeNativeFolder(() => revision === folderRevision && invoke('clear_autosave_folder'));
    else await tx('handles', 'readwrite', store => store.delete('folder'));
    await refreshFolder(revision);
});

const refreshFolder = async (revision = folderRevision) => {
    const folder = await folderLabel().catch(() => null);
    if (revision !== folderRevision) return null;
    status = {...status, folder: folder ? {kind: folder.kind, name: folder.name} : null, folderError: ''};
    emit();
    return folder;
};

const safeName = title => {
    const cleaned = String(title || 'Project')
        .replace(/[\\/:*?"<>|\u0000-\u001f\u007f-\u009f]+/g, '_')
        .replace(/ autosave /g, ' autosave_').trim().replace(/^\.+/, '');
    // The native command bounds this UTF-8 filename to 160 bytes.
    const encoder = new TextEncoder();
    let name = '';
    for (const char of cleaned) {
        if (name.length >= 60 || encoder.encode(name + char).length > 106) break;
        name += char;
    }
    return name.trim() || 'Project';
};

// Match the old second-resolution format and the current millisecond and
// version-ID suffix. A project's handwritten backup can share its title.
const autosaveSuffix = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}(?:_\d{3}_\d{12,16})?\.sb3$/;

const writeFolder = async (blob, title, keep, at, id, revision) => {
    const current = () => revision === folderRevision && folderChanging === null;
    if (!current()) return;
    const folder = await folderLabel();
    if (!folder || !current()) return;
    const prefix = `${safeName(title)} autosave `;
    const stamp = new Date(at).toISOString().replace(/:/g, '-').replace('.', '_').replace(/Z$/, '');
    const filename = `${prefix}${stamp}_${String(id).padStart(12, '0')}.sb3`;
    if (folder.kind === 'native') {
        const bytes = Array.from(new Uint8Array(await blob.arrayBuffer()));
        if (current()) await nativeInvoke()('write_autosave', {filename, bytes, keep});
        return;
    }
    const handle = folder.handle;
    const permission = handle.queryPermission ? await handle.queryPermission({mode: 'readwrite'}) : 'granted';
    if (!current()) return;
    if (permission !== 'granted') {
        throw new Error(`Allow access to the folder "${handle.name}" again in Settings > Autosave & history`);
    }
    const file = await handle.getFileHandle(filename, {create: true});
    if (!current()) return;
    const writable = await file.createWritable();
    try {
        if (current()) await writable.write(blob);
        if (!current()) {
            await writable.abort();
            return;
        }
        await writable.close();
    } catch (error) {
        await writable.abort().catch(() => {});
        throw error;
    }
    const names = [];
    for await (const [name, entry] of handle.entries()) {
        if (!current()) return;
        if (entry.kind === 'file' && name.startsWith(prefix) && autosaveSuffix.test(name.slice(prefix.length))) {
            names.push(name);
        }
    }
    names.sort().reverse();
    for (const name of names.slice(keep)) {
        if (!current()) return;
        try {
            await handle.removeEntry(name);
        } catch (error) {
            if (error?.name !== 'NotFoundError') throw error;
        }
    }
};

/** Ask the browser again for a remembered folder (needs a click). */
export const regrantFolder = () => changeFolder(async revision => {
    const folder = await folderLabel();
    if (revision !== folderRevision) return null;
    if (folder?.handle?.requestPermission &&
        (await folder.handle.requestPermission({mode: 'readwrite'})) !== 'granted') {
        if (revision !== folderRevision) return null;
        throw new Error(`Access to the folder "${folder.name}" was not granted`);
    }
    return refreshFolder(revision);
});

// ---- saving ----
const digestOf = async blob => {
    const buffer = await blob.arrayBuffer();
    if (typeof crypto !== 'undefined' && crypto.subtle) {
        const hash = await crypto.subtle.digest('SHA-256', buffer);
        return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
    }
    return String(buffer.byteLength);
};

const projectTitle = (store = storeRef) => {
    try {
        return store.getState().scratchGui.projectTitle || 'Project';
    } catch (e) {
        return 'Project';
    }
};

/**
 * Save a version now.
 * @param {string} [reason] shown in the version list ('auto', 'manual', 'hidden', 'before-restore')
 * @returns {Promise<boolean>} whether a new version was stored
 */
export const saveNow = async (reason = 'manual') => {
    if (!vmRef || restoring || pendingSave) return false;
    return saveVersion(reason);
};

const saveVersion = (reason, preserveId) => {
    let finish;
    const saving = new Promise(resolve => { finish = resolve; });
    pendingSave = saving;
    // Queue capture in the same turn as saveNow, after publishing its promise.
    finish(saveSnapshot(reason, preserveId));
    return saving.finally(() => { pendingSave = null; });
};

const saveSnapshot = async (reason, preserveId) => {
    const vm = vmRef;
    const store = storeRef;
    const settings = readSettings();
    status = {...status, saving: true};
    emit();
    try {
        const snapshot = await runProjectOperation(vm, async () => {
            const project = vm.runtime?.getTargetForStage?.();
            const revision = dirtyRevision;
            let blob = await vm.saveProjectSb3();
            blob = await attachBrickwrightState(blob, {project,
                mutateZip: zip => writeArtworkToZip(zip, vm)});
            return {blob, title: projectTitle(store), revision};
        });
        const {blob, title} = snapshot;
        const digest = await digestOf(blob);
        if (digest === lastDigest && (reason === 'auto' || reason === 'hidden')) {
            if (snapshot.revision === dirtyRevision) dirty = false;
            status = {...status, saving: false, lastError: ''};
            emit();
            return false;
        }
        const at = Date.now();
        const id = await tx('versions', 'readwrite', store => store.add({at, title, size: blob.size, reason, blob}));
        lastDigest = digest;
        // A later edit or replacement may proceed while this finished snapshot
        // is persisted. It must not lose its own pending autosave signal.
        if (snapshot.revision === dirtyRevision) dirty = false;
        let lastError = '';
        try {
            await prune(readSettings().keep, preserveId);
        } catch (error) {
            lastError = String(error?.message || error);
        }
        let folderError = '';
        const revision = folderRevision;
        status = {...status, versionsRevision: status.versionsRevision + 1};
        emit();
        try {
            await writeFolder(blob, title, settings.keep, at, id, revision);
        } catch (error) {
            if (revision === folderRevision) folderError = String(error?.message || error);
        }
        status = {...status, saving: false, lastSavedAt: at, lastSavedId: id, lastError, folderError};
        emit();
        return true;
    } catch (error) {
        status = {...status, saving: false, lastError: String(error && error.message || error)};
        emit();
        return false;
    }
};

/**
 * Replace the current project with a stored version. The current state is
 * saved as a version first, so a restore can itself be undone.
 * @param {number} id version id
 * @returns {Promise<void>}
 */
export const restoreVersion = async id => {
    if (!vmRef) throw new Error('The project editor is still starting');
    if (restoring) throw new Error('A project version is already being restored');
    const vm = vmRef;
    const project = vm.runtime?.getTargetForStage?.();
    const revision = dirtyRevision;
    const checkCurrent = () => {
        if (vm !== vmRef || project !== vm.runtime?.getTargetForStage?.() || revision !== dirtyRevision) {
            throw new Error('The current project changed during backup or before the restore could start. Try restoring again.');
        }
    };
    restoring = true;
    try {
        const record = await tx('versions', 'readonly', store => store.get(id));
        if (!record?.blob) throw new Error('That autosave is no longer stored');
        const [{default: loadProjectFile}, bytes] = await Promise.all([
            import('./bw-project-load.js'), record.blob.arrayBuffer()
        ]);
        if (pendingSave) await pendingSave;
        checkCurrent();
        if (project || dirty || storeRef?.getState().scratchGui.projectChanged) {
            const backedUp = await saveVersion('before-restore', id);
            if (!backedUp) throw new Error(status.lastError || 'Could not save the current project before restoring');
            checkCurrent();
        }
        await loadProjectFile(vm, bytes, `${safeName(record.title)}.sb3`, {beforeCommit: checkCurrent});
        lastDigest = '';
        try {
            await prune(readSettings().keep);
            status = {...status, versionsRevision: status.versionsRevision + 1};
            emit();
        } catch (error) {
            status = {...status, lastError: String(error?.message || error)};
            emit();
        }
    } finally {
        restoring = false;
    }
};

/**
 * @param {number} id version id
 * @returns {Promise<?{blob: Blob, title: string}>} the stored archive
 */
export const readVersion = async id => {
    const record = await tx('versions', 'readonly', store => store.get(id));
    return record ? {blob: record.blob, title: record.title, at: record.at} : null;
};

export const deleteVersion = async id => {
    await tx('versions', 'readwrite', store => store.delete(id));
    status = {...status, versionsRevision: status.versionsRevision + 1};
    emit();
};

function schedule () {
    if (timer) clearTimeout(timer);
    timer = null;
    const settings = readSettings();
    if (!settings.enabled || !vmRef) return;
    timer = setTimeout(() => {
        timer = null;
        const changed = dirty || (storeRef && storeRef.getState().scratchGui.projectChanged);
        const next = changed ? saveNow('auto') : Promise.resolve();
        next.finally(schedule);
    }, settings.intervalSec * 1000);
}

/**
 * Start autosave for this VM and Redux store (once).
 * @param {object} vm the scratch-vm instance
 * @param {object} store the GUI's Redux store
 * @returns {void}
 */
export const startAutosave = (vm, store) => {
    if (vmRef) return;
    vmRef = vm;
    storeRef = store;
    // Redux's dirty flag stays true across consecutive Scratch edits.
    vm.runtime?.on?.('PROJECT_CHANGED', markDirty);
    try {
        previousUnclean = Number(localStorage.getItem(UNCLEAN_KEY)) || null;
        localStorage.removeItem(UNCLEAN_KEY);
    } catch (e) { /* no storage: no recovery offer */ }
    let lastProjectChanged = false;
    store.subscribe(() => {
        const changed = store.getState().scratchGui.projectChanged;
        if (changed && !lastProjectChanged) markDirty();
        if (changed !== lastProjectChanged) {
            try {
                if (changed) localStorage.setItem(UNCLEAN_KEY, String(Date.now()));
                else localStorage.removeItem(UNCLEAN_KEY);
            } catch (e) { /* private mode */ }
        }
        lastProjectChanged = changed;
    });
    // Editors that never set the project's changed flag (Code, Circuit, Widgets)
    // still announce their history; any new step there is a change.
    let last = null;
    subscribeUndoState(state => {
        const signature = `${state.undoDepth}:${state.redoDepth}:${state.project.past.length}`;
        if (last && last.surface === state.surface && last.signature !== signature) markDirty();
        last = {surface: state.surface, signature};
    });
    if (typeof window !== 'undefined') {
        window.addEventListener('bw-project-bundle-loaded', event => {
            if (['loaded', 'legacy'].includes(event.detail?.outcome)) markDirty();
        });
    }
    if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden' && dirty && readSettings().enabled) saveNow('hidden');
        });
    }
    refreshFolder();
    schedule();
};

/**
 * The autosave to offer when the previous session ended with unsaved changes.
 * @returns {Promise<?{id: number, at: number, title: string}>} null when there is nothing to recover
 */
export const recoveryCandidate = async () => {
    if (!previousUnclean) return null;
    const [newest, ...older] = await listVersions().catch(() => []);
    const recent = version => Math.abs(version.at - previousUnclean) <= RECOVERY_WINDOW_MS;
    if (!newest || !recent(newest)) return null;
    // A restore backup is a safety copy, so only fall back to an ordinary
    // save of the same named project within the recovery window.
    const candidate = newest.reason === 'before-restore' ?
        older.find(version => version.title === newest.title && version.reason !== 'before-restore' && recent(version)) : newest;
    return candidate ? {id: candidate.id, at: candidate.at, title: candidate.title} : null;
};
