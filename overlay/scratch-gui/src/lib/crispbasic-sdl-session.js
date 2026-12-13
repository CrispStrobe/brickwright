// SPDX-License-Identifier: BSD-3-Clause
export function mountCrispBasicSdl (program, title, {onStatus, onFinish, electron, arcade = false,
    mount = globalThis.window?.bwMountCodeDisplay}) {
    if (!mount) throw new Error('The Controller display is unavailable.');
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),
        value => value.toString(16).padStart(2, '0')).join('');
    const url = new URL('static/crispbasic-sdl/viewer.html', document.baseURI);
    url.hash = id;
    const channel = new BroadcastChannel(`brickwright-sdl-${id}`);
    let ready = false;
    let settled = false;
    let timeout;
    let heartbeat;
    let display;
    let retained = false;
    const abort = new AbortController();
    let step = 0;
    let pending = false;
    const closeDisplay = () => {
        const previous = display;
        display = null;
        previous?.close();
    };
    const closeChannel = () => {
        channel.onmessage = null;
        channel.onmessageerror = null;
        channel.close();
    };
    const finish = (message, keepDisplay = false) => {
        if (settled) return;
        settled = true;
        abort.abort();
        clearTimeout(timeout);
        clearInterval(heartbeat);
        retained = keepDisplay;
        if (!retained) closeChannel();
        onFinish(message);
    };
    const disconnected = () => {
        if (settled) return;
        closeDisplay();
        finish('Could not communicate with the SDL display.');
    };
    const send = data => {
        try {
            channel.postMessage(data);
            return true;
        } catch {
            return false;
        }
    };
    const deliver = data => {
        if (!send(data)) disconnected();
    };
    const lesson = electron && program instanceof Uint8Array ? electron : null;
    const handoff = async data => {
        pending = true;
        try {
            const next = step === 0 ? await lesson.begin(program, abort.signal) :
                await lesson.advance(data.workspace, abort.signal);
            if (settled) return;
            if (step === 0) deliver({type: 'start', title, starter: true, ...next});
            else deliver({type: 'continue', step, next});
            step++;
        } catch (error) {
            if (settled) return;
            if (!send({type: 'stop'})) closeDisplay();
            finish(error.message);
        } finally {
            pending = false;
        }
    };
    channel.onmessageerror = disconnected;
    channel.onmessage = ({data}) => {
        if (settled) return;
        if (data?.type === 'ready' && !ready) {
            ready = true;
            clearTimeout(timeout);
            heartbeat = setInterval(() => { if (!settled) deliver({type: 'ping'}); }, 1000);
            if (lesson) void handoff(data);
            else deliver(typeof program === 'string' ? {type: 'start', source: program, title, arcade} :
                {type: 'start', application: program, title, arcade});
        } else if (ready && lesson && !pending && step > 0 && data?.type === 'completed' && data.step === step) {
            void handoff(data);
        } else if (ready && data?.type === 'status') {
            onStatus?.(data.message);
        } else if (ready && ['finished', 'closed', 'error'].includes(data?.type)) {
            finish(data.message, data.type === 'finished');
        }
    };
    timeout = setTimeout(() => {
        if (settled || ready) return;
        closeDisplay();
        finish('Could not connect to the SDL display.');
    }, 8000);
    try {
        display = mount({url: url.href});
        if (!display) throw new Error('The Controller display is unavailable.');
        if (settled && !retained) closeDisplay();
    } catch (error) {
        clearTimeout(timeout);
        clearInterval(heartbeat);
        abort.abort();
        closeChannel();
        throw error;
    }
    const stop = () => {
        if (retained) {
            retained = false;
            if (!send({type: 'stop'})) closeDisplay();
            closeChannel();
        } else if (!settled) {
            if (!ready || !send({type: 'stop'})) closeDisplay();
            finish('SDL stopped.');
        }
    };
    return {
        stop,
        dispose () {
            try {
                stop();
            } finally {
                closeDisplay();
            }
        }
    };
}
