// SPDX-License-Identifier: BSD-3-Clause
import {vduLatin1} from './crispbasic-runner.js';

const loadRuntime = () => import(/* webpackIgnore: true */
    new URL('static/crispbasic/browser.mjs', document.baseURI).href);

export function mountCompiledWasiDisplay (application, {vdu, onFinish,
    mount = window.bwMountCodeDisplay, load = loadRuntime}) {
    const display = mount?.({vdu, console: !vdu, output: ''});
    if (!display) throw new Error('The Controller display is unavailable.');
    const abort = new AbortController();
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
        onFinish(message);
    };
    void Promise.resolve().then(load).then(async ({createCompiledWasmSession}) => {
        if (abort.signal.aborted) return;
        const worker = createCompiledWasmSession({timeoutMs: 30000});
        try {
            const result = await worker.run(application, {
                signal: abort.signal,
                maxOutputBytes: 1024 * 1024,
                onStdout: bytes => append(vdu ? vduLatin1(bytes) : stdout.decode(bytes, {stream: true})),
                onStderr: bytes => append(stderr.decode(bytes, {stream: true}), vdu)
            });
            if (!vdu) append(stdout.decode());
            append(stderr.decode(), vdu);
            finish(errors.trim() || `Wasm application finished (exit ${result.exitCode}).`);
        } finally {
            await worker.dispose();
        }
    }).catch(error => finish(error.message));

    return {
        stop () {
            abort.abort();
            finish('Wasm application stopped.');
        },
        dispose () {
            this.stop();
            display.close();
        }
    };
}
