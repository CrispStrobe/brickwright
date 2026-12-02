// SPDX-License-Identifier: BSD-3-Clause
import {createCompiledWasmSession, createSDLStream} from '../crispbasic/browser.mjs';
import {loadSdlPack} from './program.mjs';

async function loadDisplayRuntime () {
    const {wasm, receipt} = await loadSdlPack();
    const scriptURL = new URL(receipt.module, import.meta.url).href;
    const {sha256} = receipt.files.find(file => file.path === receipt.module);
    const script = document.createElement('script');
    script.src = scriptURL;
    script.integrity = 'sha256-' + btoa(String.fromCharCode(...sha256.match(/../g).map(byte => parseInt(byte, 16))));
    await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = () => reject(new Error('Could not load the verified SDL runtime.'));
        document.head.append(script);
    });
    return {
        createModule: globalThis.createCrispBasicSDL,
        mainScriptUrlOrBlob: scriptURL,
        wasmBinary: Uint8Array.from(atob(wasm), char => char.charCodeAt(0))
    };
}

export function mountCompiledSdl (application, {onReady, onStatus, onFinish, onError}) {
    const abort = new AbortController();
    const start = document.createElement('button');
    start.type = 'button';
    start.textContent = 'Start';
    start.disabled = true;
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 512;
    canvas.setAttribute('aria-label', 'Compiled CrispBASIC display');
    document.body.append(start, canvas);
    let display;
    void loadDisplayRuntime().then(runtime => {
        if (abort.signal.aborted) return;
        start.disabled = false;
        onReady();
        start.onclick = async () => {
            start.disabled = true;
            onStatus('Starting compiled application…');
            const worker = createCompiledWasmSession({timeoutMs: 30000});
            try {
                display = await createSDLStream({...runtime, canvas, signal: abort.signal});
                onStatus('Running compiled application.');
                const result = await worker.run(application, {
                    signal: abort.signal,
                    onStdout: bytes => display.write(bytes),
                    onGraphics: (operation, args, context) => display.request(operation, args, context)
                });
                await display.close();
                if (!abort.signal.aborted) onFinish(`SDL finished (exit ${result.exitCode}).`);
            } catch (error) {
                if (!abort.signal.aborted) onError(error.message);
            } finally {
                await worker.dispose();
            }
        };
    }).catch(error => {
        if (!abort.signal.aborted) onError(error.message);
    });
    return {
        dispose () {
            abort.abort();
            display?.dispose().catch(() => {});
            start.remove();
            canvas.remove();
        }
    };
}
