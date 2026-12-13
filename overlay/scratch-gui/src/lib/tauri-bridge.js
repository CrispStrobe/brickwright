import downloadBlob from './download-blob';
import loadProjectFile from './bw-project-load';
import {setProjectTitle} from '../reducers/project-title';
import {setProjectUnchanged} from '../reducers/project-changed';
import {nativeMessage} from './native-dialog';
import {subscribeUndoState} from './global-undo.js';

// Questions and messages (and why `window.confirm` cannot be used in the app): native-dialog.js.
export {nativeMessage};

// ---------------------------------------------------------------------------------------------
// Native project documents (desktop app): Open, Save, Save As, Recent Projects.
// The Rust side (apps/tauri/src-tauri/src/fileio.rs) owns every path: the web layer can only
// ask it to open a picked or recent file and to save to the document it opened.
// ---------------------------------------------------------------------------------------------

const nativeInvoke = () => {
    const tauri = typeof window !== 'undefined' && window.__TAURI__;
    return tauri && tauri.core && typeof tauri.core.invoke === 'function' ? tauri.core.invoke : null;
};
const guiStore = () => (typeof window !== 'undefined' && window.__brickwrightStore) || null;
const REPLACE_WARNING = 'Replace the current project? Unsaved changes will be lost.';
const PROJECT_EXTENSION = /\.(?:sb[23]?|lms)$/i;

let documentsAvailable = null;
/**
 * True in the desktop app. Phones keep the web file input and the share sheet: a file
 * opened there is a sandbox copy, so there is no document to save back to.
 * @returns {Promise<boolean>} whether File menu Open/Save use native documents
 */
export const nativeDocumentsAvailable = () => {
    const invoke = nativeInvoke();
    if (!invoke) return Promise.resolve(false);
    if (!documentsAvailable) {
        documentsAvailable = Promise.resolve().then(() => invoke('is_mobile')).then(mobile => !mobile, () => {
            documentsAvailable = null;
            return false;
        });
    }
    return documentsAvailable;
};

const waitForVm = (tries = 100) => new Promise((resolve, reject) => {
    const check = n => {
        const store = guiStore();
        const vm = store && store.getState().scratchGui.vm;
        if (vm) return resolve(vm);
        if (n <= 0) return reject(new Error('VM not available'));
        return setTimeout(() => check(n - 1), 200);
    };
    check(tries);
});

const trackedVms = new WeakMap();
let linkChanges = Promise.resolve();
let openQueue = Promise.resolve();
let latestTicket = 0;
const pendingTickets = new Set();

const changeDocumentLink = work => {
    const next = linkChanges.then(work);
    linkChanges = next.catch(() => {});
    return next;
};

const editorState = () => guiStore()?.getState().scratchGui;
const stageOf = vm => vm.runtime?.getTargetForStage?.();

const unlinkDocument = (tracking, invoke) => changeDocumentLink(async () => {
    if (!invoke) return;
    try {
        tracking.documentRevision = await invoke('clear_project_document');
    } catch (error) {
        tracking.documentRevision = null;
        // eslint-disable-next-line no-console
        console.warn('[brickwright] could not unlink the previous project file', error);
    }
});

const trackDocumentReplacement = vm => {
    if (trackedVms.has(vm)) return trackedVms.get(vm);
    const rawLoad = vm.loadProject.bind(vm);
    const tracking = {revision: 0, replacement: 0, loading: 0, documentRevision: null};
    const changed = () => { tracking.revision++; };
    vm.runtime?.on?.('PROJECT_CHANGED', changed);
    subscribeUndoState(changed);
    tracking.load = async (...args) => {
        tracking.loading++;
        try {
            const result = await rawLoad(...args);
            tracking.replacement++;
            const accepted = {result, replacement: tracking.replacement, revision: tracking.revision};
            await unlinkDocument(tracking, nativeInvoke());
            return accepted;
        } finally {
            tracking.loading--;
        }
    };
    vm.loadProject = async (...args) => (await tracking.load(...args)).result;
    trackedVms.set(vm, tracking);
    return tracking;
};

/** Keep a saved snapshot associated with the project that produced it. */
export const captureNativeSave = vm => {
    const tracking = trackDocumentReplacement(vm);
    const stage = stageOf(vm);
    const {revision, replacement, documentRevision} = tracking;
    const {projectTitle, projectChanged} = editorState() || {};
    const isCurrent = () => !tracking.loading && tracking.replacement === replacement && stageOf(vm) === stage &&
        (!editorState()?.vm || editorState().vm === vm);
    return {
        isCurrent,
        isUnchanged: () => isCurrent() && tracking.revision === revision &&
            editorState()?.projectTitle === projectTitle && editorState()?.projectChanged === projectChanged,
        documentRevision,
        markLinked: nextRevision => {
            if (isCurrent() && tracking.documentRevision === documentRevision) tracking.documentRevision = nextRevision;
        }
    };
};

/**
 * Native file associations can arrive on the event stream and in the cold
 * launch slot. A unique ticket identifies that exact read, including retries
 * and files that happen to have the same size.
 */
export const loadNativeProject = payload => {
    const invoke = nativeInvoke();
    const ticket = payload?.ticket;
    if (!invoke || !Number.isSafeInteger(ticket) || ticket <= 0 || !payload.bytes) return Promise.resolve(false);
    if (pendingTickets.has(ticket)) return Promise.resolve(false);
    if (ticket <= latestTicket) {
        if (ticket < latestTicket) Promise.resolve().then(() => invoke('discard_open_project', {ticket})).catch(() => {});
        return Promise.resolve(false);
    }
    latestTicket = ticket;
    pendingTickets.add(ticket);
    const pending = openQueue.then(async () => {
        let linked = false;
        try {
            if (ticket !== latestTicket) return false;
            const vm = await waitForVm();
            if (ticket !== latestTicket) return false;
            const guard = captureNativeSave(vm);
            const tracking = trackDocumentReplacement(vm);
            if (editorState()?.projectChanged && !await nativeMessage(REPLACE_WARNING, true)) return false;
            if (ticket !== latestTicket) return false;
            let accepted;
            await loadProjectFile(vm, new Uint8Array(payload.bytes).buffer, payload.name, {
                beforeCommit: () => {
                    if (ticket !== latestTicket) throw new DOMException('A newer project was requested.', 'AbortError');
                    if (!guard.isUnchanged()) {
                        throw new Error('The current project changed while the file was opening. Try opening it again.');
                    }
                },
                loadScratch: async bytes => {
                    accepted = await tracking.load(bytes);
                    return accepted.result;
                },
                afterCommit: () => changeDocumentLink(async () => {
                    if (tracking.loading || tracking.replacement !== accepted.replacement || editorState()?.vm !== vm) return;
                    const titleAtActivation = editorState()?.projectTitle;
                    tracking.documentRevision = await invoke('activate_project_document', {path: payload.path, ticket});
                    linked = true;
                    if (tracking.loading || tracking.replacement !== accepted.replacement || editorState()?.vm !== vm) return;
                    const store = guiStore();
                    const titleIsCurrent = editorState()?.projectTitle === titleAtActivation;
                    const unchanged = titleIsCurrent && tracking.revision === accepted.revision;
                    if (payload.name && titleIsCurrent) {
                        store?.dispatch(setProjectTitle(payload.name.replace(PROJECT_EXTENSION, '').substring(0, 100)));
                    }
                    if (unchanged) store?.dispatch(setProjectUnchanged());
                })
            });
            return linked;
        } catch (error) {
            if (ticket !== latestTicket && error?.name === 'AbortError') return false;
            throw error;
        } finally {
            if (!linked) await Promise.resolve().then(() => invoke('discard_open_project', {ticket})).catch(() => {});
            pendingTickets.delete(ticket);
        }
    });
    openQueue = pending.catch(() => {});
    return pending;
};

/**
 * File > Load from your computer, or a Recent Projects entry.
 * @param {string} [path] a path from `recentNativeProjects`; omitted, the Open dialog asks
 * @returns {Promise<boolean>} whether a project was loaded
 */
export const openNativeProject = async path => {
    const invoke = nativeInvoke();
    if (!invoke) return false;
    const payload = path ?
        await invoke('open_recent_project', {path}) :
        await invoke('open_project_document');
    return payload ? loadNativeProject(payload) : false;
};

/**
 * @returns {Promise<Array<{name: string, path: string}>>} newest first, existing files only
 */
export const recentNativeProjects = async () => (await nativeInvoke()?.('recent_projects')) || [];

/**
 * Save the project as a native document.
 * @param {string} filename suggested name, `.sb3`
 * @param {Blob} content the project archive
 * @param {'save'|'saveAs'|'copy'} mode `save` writes back to the open document when there is one
 * @returns {Promise<{saved: boolean, name: ?string}>} `name` is the file actually written
 */
export const saveNativeProject = async (filename, content, mode, guard) => {
    const invoke = nativeInvoke();
    if (!invoke) throw new Error('Native project saving is unavailable');
    if (guard?.isCurrent() === false) return {saved: false};
    const bytes = Array.from(new Uint8Array(await content.arrayBuffer()));
    if (guard?.isCurrent() === false) return {saved: false};
    const expectedRevision = guard?.documentRevision ?? null;
    let result = await invoke('save_project_document', {
        filename, bytes, expectedRevision, mode: mode === 'save' && expectedRevision === null ? 'saveAs' : mode
    });
    if (result.conflict) {
        if (guard?.isCurrent() === false) return {saved: false};
        await nativeMessage(`"${result.name}" was changed outside Brickwright since you opened it. ` +
            'Choose where to save your version as a separate file, so both are kept.');
        if (guard?.isCurrent() === false) return {saved: false};
        result = await invoke('save_project_document', {
            filename: filename.replace(/\.sb3$/i, ' (my copy).sb3'), bytes, expectedRevision, mode: 'saveAs'
        });
    }
    if (result.saved && mode !== 'copy') guard?.markLinked?.(result.revision);
    return result;
};

/**
 * Bridge native Tauri events and capabilities into the web editor. No-op in a
 * normal browser apart from installing the common artifact/costume handlers.
 * @returns {void}
 */
export default function initTauriBridge () {
    const tauri = typeof window !== 'undefined' && window.__TAURI__;

    // One export route for extension-generated photos/scan archives and future
    // code/firmware artifacts. In a browser downloadBlob downloads; in Tauri it
    // uses Save As or the mobile OS share sheet.
    if (typeof window !== 'undefined' && !window.__brickwrightArtifactExportInstalled) {
        window.__brickwrightArtifactExportInstalled = true;
        window.addEventListener('bw-export-artifact', event => {
            const {filename, blob} = event.detail || {};
            if (filename && blob instanceof Blob) downloadBlob(filename, blob);
        });
        window.addEventListener('bw-camera-add-costume', async event => {
            const {dataUrl, name = 'camera photo', dataFormat = 'jpg'} = event.detail || {};
            if (!dataUrl) return;
            try {
                const vm = window.__brickwrightStore.getState().scratchGui.vm;
                const targetId = vm.editingTarget && vm.editingTarget.id;
                const match = /^data:[^;,]+;base64,(.*)$/.exec(dataUrl);
                if (!match) throw new Error('camera photo is not a base64 data URL');
                const binary = window.atob(match[1]);
                const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
                const storage = vm.runtime.storage;
                const asset = storage.createAsset(
                    storage.AssetType.ImageBitmap,
                    dataFormat,
                    bytes,
                    null,
                    true
                );
                const md5 = `${asset.assetId}.${dataFormat}`;
                await vm.addCostume(md5, {
                    name,
                    dataFormat,
                    bitmapResolution: 1,
                    asset,
                    assetId: asset.assetId,
                    md5
                }, targetId);
            } catch (e) {
                // eslint-disable-next-line no-console
                console.error('[brickwright] add camera costume failed', e);
            }
        });
    }

    if (!tauri) return;

    if (tauri.core && typeof tauri.core.invoke === 'function') {
        const invoke = tauri.core.invoke;
        const depth = {
            available: false,
            running: false,
            label: 'RGB only',
            async refresh () {
                const status = await invoke('plugin:depth-capture|status').catch(() => null);
                if (status) Object.assign(this, status);
                return this;
            },
            async start () {
                await invoke('plugin:depth-capture|start');
                this.running = true;
            },
            capture (quality = 0.92) {
                return invoke('plugin:depth-capture|capture', {quality});
            },
            async stop () {
                await invoke('plugin:depth-capture|stop');
                this.running = false;
            }
        };
        window.__BRICKWRIGHT_DEPTH__ = depth;
        depth.refresh();
    }

    // Open external links (help pages, credits, "report a bug", extension docs)
    // in the system browser. Without this, clicking such a link navigates the
    // whole webview away from the editor — there is no back button, so the app
    // looks broken. Covers <a target=_blank>, cross-origin http(s) anchors, and
    // window.open. Uses tauri-plugin-opener via the global invoke.
    if (tauri.core && typeof tauri.core.invoke === 'function') {
        const openExternal = url => {
            try {
                tauri.core.invoke('plugin:opener|open_url', {url});
            } catch (e) {
                // best-effort; ignore
            }
        };
        const isExternal = href => {
            if (!href) return false;
            try {
                const u = new URL(href, window.location.href);
                return (u.protocol === 'http:' || u.protocol === 'https:') &&
                    u.origin !== window.location.origin;
            } catch (e) {
                return false;
            }
        };
        document.addEventListener('click', e => {
            const a = e.target && e.target.closest && e.target.closest('a[href]');
            if (!a) return;
            if (a.target === '_blank' || isExternal(a.getAttribute('href'))) {
                e.preventDefault();
                openExternal(a.href);
            }
        }, true);
        const nativeOpen = window.open;
        window.open = (url, ...rest) => {
            if (url && isExternal(url)) {
                openExternal(String(url));
                return null;
            }
            return nativeOpen ? nativeOpen.call(window, url, ...rest) : null;
        };
    }

    if (!tauri.event || typeof tauri.event.listen !== 'function') return;

    const reportOpenError = error => {
        // eslint-disable-next-line no-console
        console.error('[brickwright] load-project failed', error);
        nativeMessage(`Could not open the project: ${error.message || error}`);
    };
    // Finish subscribing before looking in the cold-launch slot. Both
    // deliveries use the same ticket when they carry the same read.
    Promise.resolve().then(() => tauri.event.listen('load-project', event => {
        loadNativeProject(event.payload).catch(reportOpenError);
    })).catch(reportOpenError)
        .then(() => tauri.core.invoke('pending_project'))
        .then(payload => payload && loadNativeProject(payload))
        .catch(reportOpenError);
    waitForVm().then(trackDocumentReplacement)
        .catch(e => {
            // eslint-disable-next-line no-console
            console.warn('[brickwright] project document tracking unavailable', e);
        });
}
