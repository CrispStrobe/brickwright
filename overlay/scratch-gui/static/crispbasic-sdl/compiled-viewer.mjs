// SPDX-License-Identifier: BSD-3-Clause
import {createCompiledWasmSession} from '../crispbasic/src/compiled-wasm-session.mjs';
import {GRAPHICS_OPERATIONS} from '../crispbasic/src/graphics-protocol.mjs';
import {createSDLStream} from '../crispbasic/src/sdl-stream.mjs';
import {mountArcadeControls} from './arcade-controller.mjs';
import {loadDisplayRuntime} from './display-runtime.mjs';

export function mountCompiledSdl (application, {onReady, onStatus, onFinish, onError, workspace, advance, arcade = false}) {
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
    let display, writeKey;
    let inputStatus = 'starting';
    const controls = arcade && mountArcadeControls(document, () => ({
        status: inputStatus,
        async writeInput (text) {
            // Use the renderer's BBC key queue, also read by compiled GET
            // and INKEY. The compiled worker's stdin is a different channel.
            while (!abort.signal.aborted && inputStatus === 'running' && !writeKey(text.charCodeAt(0))) {
                await new Promise(resolve => setTimeout(resolve, 5));
            }
        }
    }));
    if (arcade) canvas.classList.add('arcade-display');
    const endInput = () => {
        inputStatus = 'ended';
        if (controls) controls.dispose();
    };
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
            if (!arcade) Object.assign(canvas.style, {flex: 'none', margin: 'auto',
                width: 'min(100vw, 125vh)', height: 'min(80vw, 100vh)'});
            window.addEventListener('resize', event => event.stopImmediatePropagation(),
                {capture: true, signal: abort.signal});
            canvas.focus();
            onStatus('Starting compiled application…');
            // A lesson can wait at GET while a learner reads the screen.
            // Keep the shorter default and output cap for imported files.
            const starter = Boolean(advance);
            try {
                const createModule = arcade ? async options => {
                    const module = await runtime.createModule(options);
                    if (typeof module._crisp_sdl_write_key === 'function') writeKey = module._crisp_sdl_write_key.bind(module);
                    return module;
                } : runtime.createModule;
                display = await createSDLStream({...runtime, createModule, canvas, signal: abort.signal});
                if (abort.signal.aborted) return;
                if (arcade) {
                    if (!writeKey) throw new Error('The SDL runtime does not support Arcade buttons.');
                    inputStatus = 'running';
                    controls.setEnabled(true);
                }
                canvas.focus();
                onStatus('Running compiled application.');
                // Keep one SDL stream (including its unlocked audio context)
                // through the tour. Every module has a fresh worker, time
                // budget and private workspace. Dispose it before fetching.
                let next = {application, workspace};
                let result;
                while (next && !abort.signal.aborted) {
                    const worker = createCompiledWasmSession({timeoutMs: starter || arcade ? 600000 : 30000});
                    try {
                        result = await worker.run(next.application, {
                            signal: abort.signal,
                            workspace: next.workspace,
                            maxOutputBytes: starter || arcade ? 16 * 1024 * 1024 : 1024 * 1024,
                            onStdout: bytes => display.write(bytes),
                            onGraphics: (operation, args, context) => display.request(operation, args, context)
                        });
                    } finally {
                        await worker.dispose();
                    }
                    if (!starter || abort.signal.aborted || result.exitCode !== 0 || result.stderr.length) break;
                    next = await advance(result.workspace);
                }
                endInput();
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
            endInput();
            display?.dispose().catch(() => {});
            start.remove();
            canvas.remove();
        }
    };
}
