// SPDX-License-Identifier: BSD-3-Clause
import {vduLatin1} from './crispbasic-runner.js';

const createWorker = () => new Worker(new URL('static/crispbasic-sdl/wasi-display-worker.mjs', document.baseURI),
    {type: 'module', name: 'Brickwright Wasm application'});

export function mountCompiledWasiDisplay (application, {vdu, onFinish, onStatus,
    mount = window.bwMountCodeDisplay, launch = createWorker}) {
    const display = mount?.({vdu, console: !vdu, output: ''});
    if (!display) throw new Error('The Controller display is unavailable.');
    let worker, timer;
    const stdout = new TextDecoder();
    const stderr = new TextDecoder();
    let active = true;
    let output = '';
    let errors = '';
    const append = (text, diagnostic = false) => {
        if (!active || !text) return;
        if (diagnostic) errors += text;
        else {
            output += text;
            display.update({output});
        }
    };
    const finish = message => {
        if (!active) return;
        active = false;
        clearTimeout(timer);
        worker?.terminate();
        onFinish(message);
    };
    queueMicrotask(() => {
        if (!active) return;
        try {
            worker = launch();
            worker.onmessage = ({data}) => {
                if (!active) return;
                switch (data.type) {
                case 'start':
                    onStatus?.('Running compiled application.');
                    break;
                case 'stdout':
                    append(vdu ? vduLatin1(data.bytes) : stdout.decode(data.bytes, {stream: true}));
                    break;
                case 'stderr':
                    append(stderr.decode(data.bytes, {stream: true}), vdu);
                    break;
                case 'done':
                    if (!vdu) append(stdout.decode());
                    append(stderr.decode(), vdu);
                    finish(errors.trim() || `Wasm application finished (exit ${data.exitCode}).`);
                    break;
                case 'error':
                    finish(data.message);
                    break;
                }
            };
            worker.onerror = event => {
                event.preventDefault();
                finish(event.message || 'The Wasm application worker failed.');
            };
            worker.onmessageerror = () => finish('Could not read the Wasm application worker output.');
            timer = setTimeout(() => finish('Wasm application exceeded 30 seconds.'), 30000);
            worker.postMessage(application);
        } catch (error) {
            finish(error.message);
        }
    });

    return {
        stop () {
            finish('Wasm application stopped.');
        },
        dispose () {
            this.stop();
            display.close();
        }
    };
}
