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
let display, port, offset = 0, runtime, createSDLStream, failed = false;
const enable = () => {
    start.disabled = failed || !port || !runtime;
    if (failed || !start.disabled) port?.postMessage({type: 'status', value: failed ? 'failed' : 'ready'});
};

addEventListener('message', event => {
    if (port || event.source !== parent || event.origin !== location.origin ||
        event.data?.type !== 'brickwright-firmware-vdu' || event.ports.length !== 1) return;
    [port] = event.ports;
    enable();
}, {signal: abort.signal});

const fail = () => {
    if (abort.signal.aborted) return;
    failed = true;
    enable();
    display?.dispose().catch(() => {});
};
void Promise.all([
    import('../crispbasic/src/sdl-stream.mjs'),
    import('./display-runtime.mjs').then(module => module.loadDisplayRuntime())
]).then(([module, value]) => {
    if (abort.signal.aborted) return;
    createSDLStream = module.createSDLStream;
    runtime = value;
    enable();
}).catch(fail);

const read = () => {
    if (!abort.signal.aborted) port.postMessage({type: 'read', offset});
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
        if (abort.signal.aborted) return;
        port.onmessage = async ({data}) => {
            try {
                const {bytes, overflow} = data;
                if (bytes.length) {
                    await display.write(bytes);
                    offset += bytes.length;
                }
                if (abort.signal.aborted) return;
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
    port?.close();
    display?.dispose().catch(() => {});
}, {once: true});
