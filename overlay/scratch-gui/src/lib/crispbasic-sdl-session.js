// SPDX-License-Identifier: BSD-3-Clause
export function mountCrispBasicSdl (program, title, {onStatus, onFinish, mount = window.bwMountCodeDisplay}) {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),
        value => value.toString(16).padStart(2, '0')).join('');
    const url = new URL('static/crispbasic-sdl/viewer.html', document.baseURI);
    url.hash = id;
    const channel = new BroadcastChannel(`brickwright-sdl-${id}`);
    let ready = false;
    let settled = false;
    let timeout;
    let heartbeat;
    let retained = false;
    const finish = (message, keepDisplay = false) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        clearInterval(heartbeat);
        retained = keepDisplay;
        if (!retained) channel.close();
        onFinish(message);
    };
    channel.onmessage = ({data}) => {
        if (settled) return;
        if (data?.type === 'ready' && !ready) {
            ready = true;
            clearTimeout(timeout);
            channel.postMessage(typeof program === 'string' ? {type: 'start', source: program, title} :
                {type: 'start', application: program, title});
            heartbeat = setInterval(() => channel.postMessage({type: 'ping'}), 1000);
        } else if (ready && data?.type === 'status') {
            onStatus(data.message);
        } else if (ready && ['finished', 'closed', 'error'].includes(data?.type)) {
            finish(data.message, data.type === 'finished');
        }
    };
    if (!mount) {
        channel.close();
        throw new Error('The Controller display is unavailable.');
    }
    let display;
    try {
        display = mount({url: url.href});
    } catch (error) {
        channel.close();
        throw error;
    }
    const closeDisplay = () => {
        display?.close();
        display = null;
    };
    timeout = setTimeout(() => {
        closeDisplay();
        finish('Could not connect to the SDL display.');
    }, 8000);
    return {
        dispose () {
            this.stop();
            closeDisplay();
        },
        stop () {
            if (retained) {
                retained = false;
                channel.postMessage({type: 'stop'});
                channel.close();
            } else if (!settled) {
                if (ready) channel.postMessage({type: 'stop'});
                else closeDisplay();
                finish('SDL stopped.');
            }
        }
    };
}

/**
 * A mount that opens the SDL viewer as its own top-level window. The viewer
 * document is served with COOP same-origin and COEP require-corp (vercel.json),
 * so that window is cross-origin isolated even when the app document is not,
 * and the full SDL interpreter (threads, keyboard, sound) runs there. The run
 * still talks to Code over the same-origin BroadcastChannel. Throws when the
 * browser blocks the window; the caller then falls back to the restricted
 * in-app interpreter.
 */
export function sdlWindowMount ({open = (url, name, features) => window.open(url, name, features)} = {}) {
    return ({url}) => {
        const view = open(url, '_blank', 'popup,width=1040,height=900');
        if (!view) throw new Error('The browser blocked the SDL window.');
        return {close () {
            // COOP severs this handle once the viewer loads; the session's
            // stop message closes the run in that case.
            try { view.close(); } catch { /* severed */ }
        }};
    };
}
