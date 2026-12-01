// SPDX-License-Identifier: BSD-3-Clause
import {makeStandaloneSdl} from './program.mjs';

const status = document.querySelector('[role="status"]');
const token = location.hash.slice(1);
if (/^[0-9a-f]{32}$/.test(token)) startSession(token);
else status.textContent = 'Open this display from the Brickwright Code tab.';

function startSession (id) {
    const channel = new BroadcastChannel(`brickwright-sdl-${id}`);
    const report = (type, message) => channel.postMessage({type, message});
    let lastPing = Date.now();
    let frame;
    let closeCompiled;
    let active = true;
    let received = false;
    let lastStatus;
    const shutdown = (type, message) => {
        const wasActive = active;
        active = false;
        clearInterval(timer);
        // Keep the channel open with the final frame so Code can dispose it on replacement.
        if (type !== 'finished') {
            frame?.contentWindow?.crispbasicSDL?.stop();
            closeCompiled?.();
            frame?.remove();
            document.querySelector('canvas')?.remove();
            status.hidden = false;
            status.textContent = message;
        }
        if (wasActive) report(type, message);
        if (type !== 'finished') channel.close();
    };
    const timer = setInterval(() => {
        const api = frame?.contentWindow?.crispbasicSDL;
        if (Date.now() - lastPing > 10000) {
            shutdown('closed', 'Brickwright disconnected.');
        } else if (api && api.status !== lastStatus) {
            lastStatus = api.status;
            if (api.status === 'completed' || api.status === 'cancelled') shutdown('finished',
                api.status === 'completed' ? `SDL finished (exit ${api.exitCode}).` : 'SDL stopped.');
            else if (api.status === 'failed') shutdown('error', api.errors.join('\n') || 'SDL execution failed.');
            else report('status', api.status);
        }
    }, 250);
    addEventListener('pagehide', () => shutdown('closed', 'SDL display closed.'), {once: true});
    channel.onmessage = async ({data}) => {
        if (data?.type === 'stop') {
            shutdown('closed', 'SDL stopped.');
            return;
        }
        if (!active) return;
        if (data?.type === 'ping') lastPing = Date.now();
        if (data?.type !== 'start' || received || typeof data.title !== 'string' ||
            (!data.compiled && typeof data.source !== 'string')) return;
        received = true;
        if (!crossOriginIsolated || typeof SharedArrayBuffer !== 'function') {
            shutdown('error', 'SDL needs a cross-origin isolated viewer. Serve this page with the documented SDL headers.');
            return;
        }
        try {
            if (data.compiled) {
                const {mountCompiledDisplay} = await import('./compiled-display.mjs');
                if (!active) return;
                closeCompiled = mountCompiledDisplay({
                    artifact: data.artifact instanceof Uint8Array ? data.artifact : null,
                    onStatus: message => {
                        status.textContent = message;
                        report('status', message);
                    },
                    onFinish: message => {
                        status.textContent = message;
                        shutdown('finished', message);
                    }
                });
                if (!data.artifact) status.textContent = 'Choose a compiled CrispBASIC Wasm application.';
                return;
            }
            const page = await makeStandaloneSdl(data.source, data.title);
            if (!active) return;
            frame = document.createElement('iframe');
            frame.title = 'CrispBASIC SDL display';
            frame.srcdoc = page;
            frame.onload = () => {
                if (!active) return;
                status.hidden = true;
                report('status', 'Press Start in Controller Widgets.');
            };
            document.body.append(frame);
        } catch (error) {
            shutdown('error', error.message);
        }
    };
    report('ready');
}
