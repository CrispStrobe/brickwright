// SPDX-License-Identifier: BSD-3-Clause
const directions = [
    ['Up', '▲', 139],
    ['Left', '◀', 136],
    ['Down', '▼', 138],
    ['Right', '▶', 137]
];
const MAX_PENDING_KEYS = 32;
const actions = [
    ['A', 'A', 32, 'Space'],
    ['B', 'B', 122, 'Z']
];

export function mountArcadeControls (document, getRuntime) {
    const group = document.createElement('div');
    group.className = 'arcade-controls';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Arcade controls');
    const listeners = new AbortController();
    let enabled = false;
    let activeRun = null;
    const getRun = () => {
        if (!enabled) return null;
        const runtime = getRuntime();
        if (runtime !== activeRun?.runtime) {
            if (activeRun) activeRun.keys.length = 0;
            activeRun = runtime ? {runtime, keys: [], writing: false} : null;
        }
        if (!activeRun || runtime.status === 'running') return activeRun;
        activeRun.keys.length = 0;
        return null;
    };
    const deliver = async run => {
        if (run.writing) return;
        run.writing = true;
        try {
            while (run.keys.length && getRun() === run) {
                await run.runtime.writeInput(run.keys.shift());
            }
        } catch {
            // The SDL page reports a failure or cancellation through its status.
            run.keys.length = 0;
        } finally {
            run.writing = false;
        }
    };
    const buttons = [];
    const appendButtons = (className, entries) => {
        const cluster = document.createElement('div');
        cluster.className = className;
        for (const [label, caption, byte, key] of entries) {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = caption;
            button.setAttribute('aria-label', label);
            button.title = key ? label + ' (' + key + ')' : label;
            button.disabled = true;
            button.addEventListener('click', () => {
                if (button.disabled) return;
                const run = getRun();
                if (!run || run.keys.length >= MAX_PENDING_KEYS) return;
                run.keys.push(String.fromCharCode(byte));
                void deliver(run);
            }, {signal: listeners.signal});
            buttons.push(button);
            cluster.append(button);
        }
        group.append(cluster);
    };
    appendButtons('arcade-directions', directions);
    appendButtons('arcade-actions', actions);
    document.body.append(group);
    return {
        setEnabled (running) {
            if (listeners.signal.aborted) return;
            enabled = running;
            if (!enabled && activeRun) activeRun.keys.length = 0;
            for (const button of buttons) button.disabled = !enabled;
        },
        dispose () {
            if (listeners.signal.aborted) return;
            enabled = false;
            if (activeRun) activeRun.keys.length = 0;
            activeRun = null;
            listeners.abort();
            group.remove();
        }
    };
}
