// SPDX-License-Identifier: BSD-3-Clause
const start = document.querySelector('button');
const status = document.querySelector('[role=status]');
const canvas = document.querySelector('canvas');
const abort = new AbortController();
const german = /^de/i.test(navigator.language);
if (german) {
    document.documentElement.lang = 'de';
    start.textContent = 'Grafik starten';
    canvas.setAttribute('aria-label', 'Firmware-Grafikbildschirm');
}
let display, port, offset = 0, runtime, createSDLStream, failed = false, awaitingChunk = false;
const active = () => !failed && !abort.signal.aborted;
const dispose = () => {
    const current = display;
    display = null;
    current?.dispose().catch(() => {});
};
const enable = () => {
    start.disabled = !active() || !port || !runtime;
    if (abort.signal.aborted || !port || (start.disabled && !failed)) return;
    try {
        port.postMessage({type: 'status', value: failed ? 'failed' : 'ready'});
    } catch {
        fail();
    }
};
const fail = () => {
    if (!active()) return;
    failed = true;
    awaitingChunk = false;
    enable();
    dispose();
};

addEventListener('message', event => {
    if (port || event.source !== parent || event.origin !== location.origin ||
        event.data?.type !== 'brickwright-firmware-vdu' || event.ports.length !== 1) return;
    [port] = event.ports;
    port.onmessageerror = fail;
    enable();
}, {signal: abort.signal});

void Promise.all([
    import('../crispbasic/src/sdl-stream.mjs'),
    import('./display-runtime.mjs').then(module => module.loadDisplayRuntime())
]).then(([module, value]) => {
    if (!active()) return;
    createSDLStream = module.createSDLStream;
    runtime = value;
    enable();
}).catch(fail);

const read = () => {
    if (!active()) return;
    awaitingChunk = true;
    port.postMessage({type: 'read', offset});
};
start.onclick = async () => {
    if (start.disabled || start.hidden) return;
    start.hidden = true;
    const getContext = canvas.getContext.bind(canvas);
    canvas.getContext = (type, options) => getContext(type, /^webgl2?$/.test(type) ?
        {...options, preserveDrawingBuffer: true} : options);
    // Keep the SDL frame intact as Controller is resized around this iframe.
    addEventListener('resize', event => event.stopImmediatePropagation(), {capture: true, signal: abort.signal});
    try {
        display = await createSDLStream({...runtime, canvas, signal: abort.signal});
        if (!active()) {
            dispose();
            return;
        }
        port.onmessage = async ({data}) => {
            if (!active() || !awaitingChunk) return;
            awaitingChunk = false;
            try {
                const {bytes, overflow} = data;
                if (!(bytes instanceof Uint8Array) || typeof overflow !== 'boolean') {
                    fail();
                    return;
                }
                if (bytes.length) {
                    await display.write(bytes);
                    offset += bytes.length;
                }
                if (!active()) return;
                if (overflow) {
                    status.textContent = german ? 'Grafikaufzeichnung ist voll.' : 'The graphics capture is full.';
                    await display.close();
                } else read();
            } catch {
                fail();
            }
        };
        read();
    } catch {
        fail();
    }
};
addEventListener('pagehide', () => {
    abort.abort();
    if (port) {
        port.onmessage = null;
        port.onmessageerror = null;
        port.close();
    }
    dispose();
}, {once: true});
