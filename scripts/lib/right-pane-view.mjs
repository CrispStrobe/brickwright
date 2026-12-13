// SPDX-License-Identifier: BSD-3-Clause

/** Open the optional right pane through its visible toggle before pressing Go. */
export async function clickGreenFlag(page) {
    const flag = page.getByTitle('Go', {exact: true});
    if (!(await flag.isVisible())) {
        const closedPane = page.locator('[data-right-pane-toggle][aria-pressed="false"]');
        if (await closedPane.isVisible()) await closedPane.click();
    }
    await flag.click();
}

/** Select a Stage header view in either layout. */
export async function selectRightPaneView(page, label, {timeout} = {}) {
    const deadline = timeout === undefined ? null : Date.now() + timeout;
    const remaining = () => {
        if (deadline === null) return {};
        const ms = deadline - Date.now();
        if (ms <= 0) throw new Error(`The ${label} view did not open within ${timeout} ms`);
        return {timeout: ms};
    };
    const pane = page.locator('[data-right-pane]');
    const picker = pane.getByTestId('bw-right-pane-view');
    const button = pane.getByRole('button', {name: label, exact: true});
    await picker.or(button).first().waitFor(remaining());
    if (await picker.isVisible()) await picker.selectOption({label}, remaining());
    else await button.click(remaining());
}

/** A firmware boot can move the right pane to Controller on the first UART
 * byte, before Playwright ever observes the running debugger. Follow that
 * transition but require the actual debugger phase in both layouts. */
export async function waitForFirmwareDebugger (page, {timeout = 30000} = {}) {
    const phase = page.locator('[data-debug-panel]:visible:is([data-debug-phase="running"],[data-debug-phase="error"])');
    const controller = page.locator('[data-bw-stage-dock="controller"]:visible');
    await phase.or(controller).first().waitFor({timeout});
    await selectRightPaneView(page, 'Debugger', {timeout});
    await phase.waitFor({timeout});
}

const CONTROLLER_SERIAL = '[data-bw-stage-dock="controller"] [data-testid="bw-serial-console"]';

/**
 * Machine serial output lives in the Controller view's terminal. Open that
 * view, wait until `predicate(text, arg)` holds (default: always), read the
 * transcript, then reopen `returnTo` (null keeps Controller).
 */
export async function readControllerSerial (page, {predicate = null, arg, timeout = 30000, returnTo = 'Debugger'} = {}) {
    await selectRightPaneView(page, 'Controller', {timeout});
    await page.locator('[data-bw-stage-dock="controller"]').first().waitFor({state: 'visible', timeout});
    if (predicate) {
        const text = `document.querySelector(${JSON.stringify(CONTROLLER_SERIAL)})?.textContent || ''`;
        await page.waitForFunction(`(${predicate})(${text}, ${JSON.stringify(arg ?? null)})`, null, {timeout});
    }
    const box = page.locator(CONTROLLER_SERIAL).first();
    const text = await box.count() ? (await box.textContent()) || '' : '';
    if (returnTo) {
        await selectRightPaneView(page, returnTo, {timeout});
        // The switch really happened: the Controller view is no longer shown.
        await page.locator('[data-bw-stage-dock="controller"]').first().waitFor({state: 'hidden', timeout});
    }
    return text;
}

/** Follow either Controller layout until a guest prints the expected text. */
export async function waitForControllerOutput (page, text, {timeout = 180000} = {}) {
    const output = page.locator('[data-testid="bw-serial-console"]:visible').filter({hasText: text});
    const open = page.getByRole('button', {name: 'Controller terminal', exact: true}).filter({visible: true});
    const surface = page.locator('[data-bw-stage-dock="controller"] ' +
        'select[aria-label="Controller surface"]:has(option:checked:not([value="widgets"])):visible');
    const deadline = Date.now() + timeout;
    const remaining = () => {
        const ms = deadline - Date.now();
        if (ms <= 0) throw new Error(`The Controller terminal did not show "${text}" within ${timeout} ms`);
        return {timeout: ms};
    };

    let pending = [open, surface];
    while (pending.length) {
        const available = pending.reduce((choices, control) => choices.or(control), output);
        await available.first().waitFor(remaining());
        if (await output.first().isVisible()) return;
        for (const control of pending) {
            if (!(await control.first().isVisible())) continue;
            if (control === open) await open.first().click(remaining());
            else await surface.first().selectOption('widgets', remaining());
            pending = pending.filter(option => option !== control);
            break;
        }
    }
    await output.first().waitFor(remaining());
}
