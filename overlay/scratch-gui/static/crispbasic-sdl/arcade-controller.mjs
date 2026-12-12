// SPDX-License-Identifier: BSD-3-Clause
const directions = [
    ['Up', '▲', 139],
    ['Left', '◀', 136],
    ['Down', '▼', 138],
    ['Right', '▶', 137]
];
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
    let pending = false;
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
            button.addEventListener('click', async () => {
                const runtime = getRuntime();
                if (button.disabled || pending || runtime?.status !== 'running') return;
                pending = true;
                try {
                    await runtime.writeInput(String.fromCharCode(byte));
                } catch {
                    // The SDL page reports a failure or cancellation through its status.
                } finally {
                    pending = false;
                }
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
        setEnabled (enabled) {
            for (const button of buttons) button.disabled = !enabled;
        },
        dispose () {
            listeners.abort();
            group.remove();
        }
    };
}
