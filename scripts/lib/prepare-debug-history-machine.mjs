// SPDX-License-Identifier: BSD-3-Clause
import {selectRightPaneView} from './right-pane-view.mjs';

// One original 30 s setup budget: device selection must finish applying before
// a real ROM reaches the debugger. DOM change dispatch is not that acknowledgement.
export async function prepareHistoryMachine (page) {
    const deadline = Date.now() + 30000;
    const remaining = () => {
        const ms = deadline - Date.now();
        if (ms <= 0) throw new Error('debug history machine setup exceeded 30000 ms');
        return ms;
    };
    await page.evaluate(() => {
        const state = {applied: false, events: []};
        state.listener = event => {
            if (event.detail?.key !== 'bw-device-id') return;
            if (state.events.length < 8) state.events.push(String(event.detail.value).slice(0, 64));
            state.applied = event.detail.value === 'z80';
        };
        window.__bwDebugHistorySetup = state;
        window.addEventListener('bw-settings-change', state.listener);
    });
    try {
        await page.getByTestId('bw-device-select').selectOption('z80', {timeout: remaining()});
        await page.waitForFunction(() => window.__bwDebugHistorySetup?.applied === true,
            null, {timeout: remaining()});
        const circuit = page.getByRole('tab', {name: /Circuit/});
        await circuit.click({timeout: remaining()});
        // The debugger panel mounts in response to media; it cannot be a
        // prerequisite for delivering that media. Wait for the selected tab,
        // then use that committed state immediately to deliver the ROM.
        await circuit.and(page.locator('[aria-selected="true"]')).waitFor({state: 'visible', timeout: remaining()});
        await selectRightPaneView(page, 'Debugger', {timeout: remaining()});
        remaining();
        await page.evaluate(() => {
            if (!window.__bwDebugHistorySetup?.applied) throw new Error('Z80 applied-device acknowledgement missing');
            const detail = {rom: Uint8Array.of(0x3e, 0, 0x32, 0, 0x80, 0x3c, 0xc3, 2, 0),
                target: 'z80', slotId: 'rom'};
            window.__bwPendingMedia = {type: 'asm', detail};
            window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        });
        // Once running, the Z80 focuses its serial terminal in Controller (async);
        // wait for that hand-off, then return to Debugger as a user would.
        await page.locator('[data-right-pane] [data-testid="bw-serial-console"]')
            .waitFor({state: 'visible', timeout: remaining()});
        await selectRightPaneView(page, 'Debugger', {timeout: remaining()});
        // Debugger replaced the Controller view the machine had focused.
        await page.locator('[data-bw-stage-dock="controller"]').first().waitFor({state: 'hidden', timeout: remaining()});
        const panel = page.locator('[data-debug-panel]:visible').first();
        await panel.locator('[data-debug-record]:not([disabled])').waitFor({state: 'attached', timeout: remaining()});
        return await page.evaluate(() => ({deviceApplied: window.__bwDebugHistorySetup.applied,
            events: window.__bwDebugHistorySetup.events}));
    } finally {
        // Preserve the original setup error if its page has already closed.
        await page.evaluate(() => {
            const state = window.__bwDebugHistorySetup;
            if (state) window.removeEventListener('bw-settings-change', state.listener);
            delete window.__bwDebugHistorySetup;
        }).catch(() => {});
    }
}
