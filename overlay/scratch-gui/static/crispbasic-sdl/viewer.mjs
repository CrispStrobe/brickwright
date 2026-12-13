// SPDX-License-Identifier: BSD-3-Clause
import {makeStandaloneSdl} from './program.mjs';
import {mountArcadeControls} from './arcade-controller.mjs';

const status = document.querySelector('[role="status"]');
const COMPACT_STYLE = '<style>body{margin:0!important;padding:0!important;max-width:none!important;display:flex;' +
    'flex-direction:column;height:100vh;overflow:hidden}h1,body>p,details,.controls label{display:none!important}' +
    '.controls{margin:0!important;padding:3px 6px;gap:6px!important;background:#111827;flex:none}' +
    '.controls button{padding:2px 10px!important;font-size:12px!important;border-radius:4px!important}' +
    '#status{font-size:12px!important}canvas{flex:1;min-height:0;width:100%;height:auto!important;' +
    'max-width:100%!important;object-fit:contain;border:0!important}</style>';
const token = location.hash.slice(1);
if (/^[0-9a-f]{32}$/.test(token)) startSession(token);
else status.textContent = 'Open this display from the Brickwright Code tab.';

function startSession (id) {
    const channel = new BroadcastChannel(`brickwright-sdl-${id}`);
    const report = (type, message) => channel.postMessage({type, message});
    let lastPing = Date.now();
    let frame;
    let compiled;
    let controls;
    let active = true;
    let received = false;
    let lastStatus;
    let step = 0;
    let resume;
    const currentRuntime = () => {
        try {
            return frame?.contentWindow?.crispbasicSDL;
        } catch {
            // The frame can navigate or become inaccessible after its load event.
            return null;
        }
    };
    const advance = workspace => new Promise(resolve => {
        resume = resolve;
        channel.postMessage({type: 'completed', step: ++step, workspace});
    });
    const shutdown = (type, message) => {
        const wasActive = active;
        active = false;
        clearInterval(timer);
        controls?.dispose();
        // Keep the channel open with the final frame so Code can dispose it on replacement.
        if (type !== 'finished') {
            compiled?.dispose();
            resume?.(null);
            resume = null;
            currentRuntime()?.stop?.();
            frame?.remove();
            status.hidden = false;
            status.textContent = message;
        }
        if (wasActive) report(type, message);
        if (type !== 'finished') channel.close();
    };
    const timer = setInterval(() => {
        const api = currentRuntime();
        controls?.setEnabled(api?.status === 'running');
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
                    arcade: data.arcade === true && data.starter !== true,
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
            // Inside the Controller screen face the page is chrome-light: the
            // canvas dominates, the explanations and notices stay in the
            // downloadable page.
            const arcade = data.arcade === true;
            const arcadeStyle = arcade ? '<style>canvas{image-rendering:pixelated;aspect-ratio:4/3}</style>' : '';
            frame.srcdoc = page.replace('</head>', `${COMPACT_STYLE}${arcadeStyle}</head>`);
            frame.onload = () => {
                if (!active) return;
                status.hidden = true;
                report('status', 'Press Start in Controller Widgets.');
            };
            document.body.append(frame);
            if (arcade) controls = mountArcadeControls(document, currentRuntime);
        } catch (error) {
            shutdown('error', error.message);
        }
    };
    report('ready');
}
