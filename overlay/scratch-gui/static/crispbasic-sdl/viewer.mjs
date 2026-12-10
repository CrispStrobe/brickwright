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
    let compiled;
    let active = true;
    let received = false;
    let lastStatus;
    let step = 0;
    let resume;
    const advance = workspace => new Promise(resolve => {
        resume = resolve;
        channel.postMessage({type: 'completed', step: ++step, workspace});
    });
    const shutdown = (type, message) => {
        const wasActive = active;
        active = false;
        clearInterval(timer);
        // Keep the channel open with the final frame so Code can dispose it on replacement.
        if (type !== 'finished') {
            compiled?.dispose();
            resume?.(null);
            resume = null;
            frame?.contentWindow?.crispbasicSDL?.stop();
            frame?.remove();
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
        if (data?.type === 'continue' && resume && data.step === step) {
            resume(data.next);
            resume = null;
            return;
        }
        if (data?.type !== 'start' || received || typeof data.title !== 'string' ||
            (typeof data.source !== 'string' && !(data.application instanceof Uint8Array))) return;
        received = true;
        if (!crossOriginIsolated || typeof SharedArrayBuffer !== 'function') {
            shutdown('error', 'SDL needs a cross-origin isolated viewer. Serve this page with the documented SDL headers.');
            return;
        }
        try {
            if (data.application instanceof Uint8Array) {
                const {mountCompiledSdl} = await import('./compiled-viewer.mjs');
                if (!active) return;
                compiled = mountCompiledSdl(data.application, {
                    workspace: data.starter === true ? data.workspace : undefined,
                    advance: data.starter === true ? advance : null,
                    onReady: () => {
                        status.hidden = true;
                        report('status', 'Press Start in Controller Widgets.');
                    },
                    onStatus: message => report('status', message),
                    onFinish: message => shutdown('finished', message),
                    onError: message => shutdown('error', message)
                });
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
