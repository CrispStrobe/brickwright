// SPDX-License-Identifier: BSD-3-Clause
import {createCompiledWasmSession} from '../crispbasic/src/compiled-wasm-session.mjs';
import {GRAPHICS_OPERATIONS} from '../crispbasic/src/graphics-protocol.mjs';
import {createSDLStream} from '../crispbasic/src/sdl-stream.mjs';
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

export function mountCompiledSdl (application, {onReady, onStatus, onFinish, onError, workspace, advance}) {
    const abort = new AbortController();
    const start = document.createElement('button');
    start.type = 'button';
    start.textContent = 'Start';
    start.disabled = true;
    const canvas = document.createElement('canvas');
    // SDL stops drawing when the application finishes. A later canvas
    // readback (including a Controller snapshot) otherwise sees a cleared
    // WebGL drawing buffer as soon as the compositor presents the last frame.
    // Keep SDL's own context attributes and scope the override to this canvas.
    const getContext = canvas.getContext.bind(canvas);
    canvas.getContext = (type, options) => getContext(type, (type === 'webgl' || type === 'webgl2') ?
        {...options, preserveDrawingBuffer: true} : options);
    canvas.tabIndex = 0;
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
            start.hidden = true;
            // SDL measures the canvas on window resize and reallocates its
            // drawing buffer. This viewer has a fixed 640 × 512 mode. Keep
            // its last frame when the Controller toolbar appears or the pane
            // changes size. CSS scales the picture within this dedicated iframe.
            Object.assign(canvas.style, {flex: 'none', margin: 'auto',
                width: 'min(100vw, 125vh)', height: 'min(80vw, 100vh)'});
            window.addEventListener('resize', event => event.stopImmediatePropagation(),
                {capture: true, signal: abort.signal});
            canvas.focus();
            onStatus('Starting compiled application…');
            // A lesson can wait at GET while a learner reads the screen.
            // Keep the shorter default and output cap for imported files.
            const starter = Boolean(advance);
            try {
                display = await createSDLStream({...runtime, canvas, signal: abort.signal});
                if (abort.signal.aborted) return;
                canvas.focus();
                onStatus('Running compiled application.');
                // Keep one SDL stream (including its unlocked audio context)
                // through the tour. Every module has a fresh worker, time
                // budget and private workspace. Dispose it before fetching.
                let next = {application, workspace};
                let result;
                while (next && !abort.signal.aborted) {
                    const worker = createCompiledWasmSession({timeoutMs: starter ? 600000 : 30000});
                    try {
                        result = await worker.run(next.application, {
                            signal: abort.signal,
                            workspace: next.workspace,
                            maxOutputBytes: starter ? 16 * 1024 * 1024 : 1024 * 1024,
                            onStdout: bytes => display.write(bytes),
                            onGraphics: (operation, args, context) => display.request(operation, args, context)
                        });
                    } finally {
                        await worker.dispose();
                    }
                    if (!starter || abort.signal.aborted || result.exitCode !== 0 || result.stderr.length) break;
                    next = await advance(result.workspace);
                }
                if (abort.signal.aborted) return;
                // A short WASI application can return as soon as its bytes enter
                // the stream ring. An ordered POINT read waits for SDL to consume
                // the last drawing commands before signalling end-of-stream.
                if (display.bytesWritten && display.supportsOperation(GRAPHICS_OPERATIONS.POINT)) {
                    await display.request(GRAPHICS_OPERATIONS.POINT, [0, 0], {signal: abort.signal});
                }
                await display.close();
                if (!abort.signal.aborted) {
                    const detail = new TextDecoder().decode(result.stderr.subarray(0, 2048)).trim();
                    onFinish(detail || `SDL finished (exit ${result.exitCode}).`);
                }
            } catch (error) {
                if (!abort.signal.aborted) onError(error.message);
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
