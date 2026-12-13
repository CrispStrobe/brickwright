// SPDX-License-Identifier: BSD-3-Clause
import {vduLatin1} from './crispbasic-runner.js';
import {createCowgolControllerCanvas} from './cowgol-controller-canvas.js';

const createWorker = () => new Worker(new URL('static/crispbasic-sdl/wasi-display-worker.mjs', document.baseURI),
    {type: 'module', name: 'Brickwright Wasm application'});

const invalidOutput = 'The Wasm application worker returned invalid output.';
const outputBytes = bytes => {
    if (!(bytes instanceof Uint8Array)) throw new Error(invalidOutput);
    return bytes;
};

export function mountCompiledWasiDisplay (application, {vdu, cowgol, onFinish, onStatus,
    mount = globalThis.window?.bwMountCodeDisplay, launch = createWorker}) {
    const display = mount?.({vdu, console: !vdu, output: ''});
    if (!display) throw new Error('The Controller display is unavailable.');
    let worker, timer, drawing;
    const stdout = new TextDecoder();
    const stderr = new TextDecoder();
    let active = true;
    let disposed = false;
    let output = '';
    let errors = '';
    const append = (text, diagnostic = false) => {
        if (!text) return;
        if (diagnostic) errors += text;
        else {
            output += text;
            display.update({output});
        }
    };
    const finish = (message, completed = false) => {
        if (!active) return;
        active = false;
        clearTimeout(timer);
        if (worker) {
            worker.onmessage = null;
            worker.onerror = null;
            worker.onmessageerror = null;
            worker.terminate();
        }
        try {
            if (!vdu) append(stdout.decode());
            append(stderr.decode(), vdu);
        } catch (error) {
            message = error.message;
            completed = false;
        }
        const diagnostics = errors.trim();
        onFinish(completed && diagnostics ? diagnostics : [message, diagnostics].filter(Boolean).join('\n'));
    };
    queueMicrotask(() => {
        if (!active) return;
        try {
            worker = launch();
            worker.onmessage = ({data}) => {
                if (!active) return;
                try {
                    switch (data?.type) {
                    case 'start':
                        onStatus?.('Running compiled application.');
                        break;
                    case 'stdout': {
                        const bytes = outputBytes(data.bytes);
                        append(vdu ? vduLatin1(bytes) : stdout.decode(bytes, {stream: true}));
                        break;
                    }
                    case 'stderr':
                        append(stderr.decode(outputBytes(data.bytes), {stream: true}), vdu);
                        break;
                    case 'draw':
                        if (!cowgol || !Array.isArray(data.args)) throw new Error(invalidOutput);
                        if (!drawing) {
                            drawing = createCowgolControllerCanvas();
                            display.update({canvas: drawing.canvas});
                        }
                        drawing.draw(data.operation, data.args);
                        break;
                    case 'done':
                        if (!Number.isInteger(data.exitCode)) throw new Error(invalidOutput);
                        drawing?.draw('present', []);
                        finish(`Wasm application finished (exit ${data.exitCode}).`, true);
                        break;
                    case 'error':
                        finish(typeof data.message === 'string' && data.message ? data.message : 'The Wasm application failed.');
                        break;
                    default:
                        throw new Error(invalidOutput);
                    }
                } catch (error) {
                    finish(error.message);
                }
            };
            worker.onerror = event => {
                event.preventDefault();
                finish(event.message || 'The Wasm application worker failed.');
            };
            worker.onmessageerror = () => finish('Could not read the Wasm application worker output.');
            timer = setTimeout(() => finish('Wasm application exceeded 30 seconds.'), 30000);
            worker.postMessage(cowgol ? {application} : application);
        } catch (error) {
            finish(error.message);
        }
    });

    const stop = () => finish('Wasm application stopped.');
    return {
        stop,
        dispose () {
            if (disposed) return;
            disposed = true;
            try {
                stop();
            } finally {
                display.close();
            }
        }
    };
}
