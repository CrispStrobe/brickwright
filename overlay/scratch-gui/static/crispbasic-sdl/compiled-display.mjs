// SPDX-License-Identifier: BSD-3-Clause
import {createCompiledWasmSession} from './compiled-wasm-session.mjs';
import {createSDLStream} from './sdl-stream.mjs';
import {loadSdlPack} from './program.mjs';

export function mountCompiledDisplay ({onStatus, onFinish, artifact = null}) {
    const form = document.createElement('form');
    const label = document.createElement('label');
    label.textContent = 'CrispBASIC compiled Wasm ';
    const file = document.createElement('input');
    file.type = 'file';
    file.accept = '.wasm,application/wasm';
    file.required = true;
    label.append(file);
    const start = document.createElement('button');
    start.textContent = 'Run Wasm';
    const stop = document.createElement('button');
    stop.type = 'button';
    stop.textContent = 'Stop';
    stop.disabled = true;
    const canvas = document.createElement('canvas');
    canvas.id = 'canvas';
    canvas.width = 640;
    canvas.height = 500;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'CrispBASIC compiled SDL display');
    form.append(...(artifact ? [stop] : [label, start, stop]));
    document.body.append(form, canvas);
    const abort = new AbortController();
    let application;
    let display;
    let moduleUrl;
    let loadedScript;

    async function release () {
        await Promise.allSettled([application?.dispose(), display?.dispose()]);
        if (moduleUrl) URL.revokeObjectURL(moduleUrl);
        loadedScript?.remove();
    }

    async function run (event) {
        event?.preventDefault();
        const input = artifact || file.files[0];
        if (!input || (input.byteLength ?? input.size) > 16 * 1024 * 1024) {
            onStatus('Choose a compiled Wasm file of at most 16 MiB.');
            return;
        }
        // One run per viewer, so a displayed result is never confused with a second session.
        start.disabled = file.disabled = true;
        stop.disabled = false;
        onStatus('Loading compiled SDL display…');
        try {
            const pack = await loadSdlPack();
            abort.signal.throwIfAborted();
            const module = Uint8Array.from(atob(pack.module), char => char.charCodeAt(0));
            moduleUrl = URL.createObjectURL(new Blob([module], {type: 'text/javascript'}));
            const load = new Promise((resolve, reject) => {
                loadedScript = document.createElement('script');
                loadedScript.src = moduleUrl;
                loadedScript.onload = resolve;
                loadedScript.onerror = () => reject(new Error('Could not load the BBCSDL module.'));
                document.head.append(loadedScript);
            });
            const cancelled = new Promise((resolve, reject) => {
                abort.signal.addEventListener('abort', () => reject(abort.signal.reason), {once: true});
            });
            await Promise.race([load, cancelled]);
            abort.signal.throwIfAborted();
            const wasmBinary = Uint8Array.from(atob(pack.wasm), char => char.charCodeAt(0));
            display = await createSDLStream({canvas, wasmBinary,
                createModule: window.createCrispBasicSDL, mainScriptUrlOrBlob: moduleUrl, signal: abort.signal});
            abort.signal.throwIfAborted();
            application = createCompiledWasmSession({timeoutMs: 30000});
            onStatus('Running compiled Wasm…');
            const result = await application.run(artifact || new Uint8Array(await input.arrayBuffer()), {
                signal: abort.signal,
                onStdout: bytes => display.write(bytes),
                onGraphics: (operation, args, context) => display.request(operation, args, context)
            });
            await display.close();
            await application.dispose();
            stop.disabled = true;
            onFinish(`SDL finished (exit ${result.exitCode}).`);
        } catch (error) {
            await release();
            stop.disabled = true;
            if (!abort.signal.aborted) onFinish(error.message);
        }
    }

    form.addEventListener('submit', run);
    const cancel = () => {
        if (abort.signal.aborted) return;
        abort.abort();
        void release();
    };
    stop.addEventListener('click', () => {
        stop.disabled = true;
        cancel();
        onFinish('SDL stopped.');
    });
    addEventListener('pagehide', cancel, {once: true});
    if (artifact) void run();
    return cancel;
}
