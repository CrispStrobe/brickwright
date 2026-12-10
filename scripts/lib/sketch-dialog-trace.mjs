// SPDX-License-Identifier: BSD-3-Clause
/**
 * The CAD sketch dialog (brickwright-cad packages/editor/src/sketch-panel.ts)
 * can stay open after a press without saying why: Create returns early while a
 * drag, solve or kernel check is pending, and on CI (Linux) a Close tap after a
 * touch drag has left the dialog open while the same journey passes on macOS
 * (run 48424758265, verify-cad-outline-constraints-browser.mjs). Until that is
 * reproduced, a gate that waits for the dialog to close records what the
 * dialog received and fails with that record instead of a bare timeout.
 */

/** Start recording input, close/showModal calls and status text on the dialog. */
export async function traceSketchDialog (dialog) {
    await dialog.evaluate(node => {
        if (node.__bwTrace) return;
        const started = performance.now();
        const trace = node.__bwTrace = [];
        const log = entry => {
            trace.push(`${Math.round(performance.now() - started)}ms ${entry}`);
            if (trace.length > 200) trace.shift();
        };
        const label = target => target?.getAttribute?.('aria-label') || target?.className?.baseVal ||
            target?.className || target?.tagName || String(target);
        const root = node.getRootNode();
        for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'lostpointercapture',
            'touchstart', 'touchend', 'touchcancel', 'click', 'contextmenu']) {
            root.addEventListener(type, event => log(`${type} ${label(event.target)}` +
                `${event.pointerId === undefined ? '' : ` #${event.pointerId}`}` +
                `${event.defaultPrevented ? ' prevented' : ''}`), true);
        }
        node.addEventListener('close', () => log('dialog close'));
        const showModal = node.showModal.bind(node);
        node.showModal = () => { log('dialog showModal'); showModal(); };
        // A disabled button gets no click: record when any button in the dialog toggles.
        new MutationObserver(records => {
            for (const record of records) {
                const target = record.target;
                if (target.tagName !== 'BUTTON') continue;
                log(`${target.disabled ? 'disabled' : 'enabled'} ${label(target)} ${JSON.stringify(target.textContent.trim().slice(0, 40))}`);
            }
        }).observe(node, {subtree: true, attributes: true, attributeFilter: ['disabled']});
        let status = null;
        new MutationObserver(() => {
            const text = node.querySelector('[aria-label="Sketch status"]')?.textContent ?? null;
            if (text !== status) log(`status ${JSON.stringify(status = text)}`);
        }).observe(node, {subtree: true, childList: true, characterData: true});
    });
}

/** Wait for the dialog to close; if it does not, fail with the recorded trace. */
export async function sketchDialogClosed (dialog, press) {
    await dialog.waitFor({state: 'hidden'}).catch(async error => {
        const details = await dialog.evaluate(node => ({
            status: node.querySelector('[aria-label="Sketch status"]')?.textContent ?? null,
            trace: node.__bwTrace || []
        })).catch(() => ({status: null, trace: []}));
        throw new Error(`The sketch dialog stayed open after ${press}: status ${JSON.stringify(details.status)}\n` +
            `dialog trace (oldest first):\n  ${details.trace.join('\n  ') || '(not traced)'}`, {cause: error});
    });
}
