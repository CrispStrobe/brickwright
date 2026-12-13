// SPDX-License-Identifier: BSD-3-Clause
export function mountCrispBasicSdl (program, title, {onStatus, onFinish, electron, arcade = false, mount = window.bwMountCodeDisplay}) {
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
    const abort = new AbortController();
    let step = 0;
    let pending = false;
    const finish = (message, keepDisplay = false) => {
        if (settled) return;
        settled = true;
        abort.abort();
        clearTimeout(timeout);
        clearInterval(heartbeat);
        retained = keepDisplay;
        if (!retained) channel.close();
        onFinish(message);
    };
    const lesson = electron && program instanceof Uint8Array ? electron : null;
    const handoff = async data => {
        pending = true;
        try {
            const next = step === 0 ? await lesson.begin(program, abort.signal) :
                await lesson.advance(data.workspace, abort.signal);
            if (settled) return;
            if (step === 0) channel.postMessage({type: 'start', title, starter: true, ...next});
            else channel.postMessage({type: 'continue', step, next});
            step++;
        } catch (error) {
            if (settled) return;
            channel.postMessage({type: 'stop'});
            finish(error.message);
        } finally {
            pending = false;
        }
    };
    channel.onmessage = ({data}) => {
        if (settled) return;
        if (data?.type === 'ready' && !ready) {
            ready = true;
            clearTimeout(timeout);
            heartbeat = setInterval(() => channel.postMessage({type: 'ping'}), 1000);
            if (lesson) void handoff(data);
            else channel.postMessage(typeof program === 'string' ? {type: 'start', source: program, title, arcade} :
                {type: 'start', application: program, title, arcade});
        } else if (ready && lesson && !pending && step > 0 && data?.type === 'completed' && data.step === step) {
            void handoff(data);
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
