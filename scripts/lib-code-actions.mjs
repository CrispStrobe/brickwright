/**
 * Open the Code tab's `⋯` actions menu, for the browser probes that drive the
 * controls inside it.
 *
 * WHY THIS EXISTS
 * ---------------
 * The UI consolidation in 31c5a815 moved Open / Save / MakeCode share+export /
 * "Load example" / the hardware catalog out of the tab row and into a single
 * `<details data-testid="bw-code-actions">` menu. A closed `<details>` keeps its
 * children in the DOM but not on screen, so every probe that reached one of
 * those controls directly kept RESOLVING the locator and then timing out on
 * actionability — `verify-example-selector`'s `selectOption('sky_skim')` sat for
 * 30 s against an element Playwright had already found. "In the DOM" and
 * "reachable" stopped being the same thing, and only the second one is the
 * claim these gates make.
 *
 * So this is the click the user now makes, and nothing more: the journey still
 * has to reach the real control and use it. It is idempotent — a probe may call
 * it before every interaction without toggling the menu shut again — and it
 * WAITS for the menu to report open rather than assuming the click landed.
 *
 * A build with no menu at all (the controls inline, as before 31c5a815) returns
 * false rather than throwing, so a probe pointed at an older deploy fails on its
 * own assertion about the control instead of on this helper.
 */
export async function openCodeActions (page, {timeout = 30000} = {}) {
    const menu = page.locator('[data-testid="bw-code-actions"]');
    try {
        // The Code importer is asynchronous: after selecting the tab the menu
        // may not exist yet. Locator.waitFor observes it being attached;
        // count() was a one-shot read that raced the lazy chunk.
        await menu.waitFor({state: 'attached', timeout});
    } catch (error) {
        if (await menu.count() === 0) return false;
        throw error;
    }
    const trigger = page.getByTestId('bw-code-actions-trigger');
    if (await trigger.count()) {
        if (await trigger.getAttribute('aria-expanded') === 'true') return true;
        await trigger.click({timeout});
        await page.getByTestId('bw-code-actions-menu').waitFor({state: 'visible', timeout});
        return true;
    }
    // Retain old-deploy diagnostics without changing what their controls do.
    if (await menu.evaluate(el => el.open)) return true;
    await menu.locator('summary').click({timeout});
    await page.waitForFunction(
        () => !!document.querySelector('[data-testid="bw-code-actions"]')?.open,
        null, {timeout});
    return true;
}

/** Open the SPIKE Arena from the Code actions menu. */
export async function openSpikeArena (page) {
    await openCodeActions(page);
    await page.getByTestId('bw-code-actions-menu').getByTestId('bw-open-spike-arena-menu').click();
}

export async function openCodeDebugger (page) {
    await openCodeActions(page);
    await page.getByTestId('bw-code-actions-menu').getByTestId('bw-open-circuit-debugger-menu').click();
}

export async function closeCodeActions (page, {timeout = 30000} = {}) {
    const trigger = page.getByTestId('bw-code-actions-trigger');
    if (await trigger.count()) {
        if (await trigger.getAttribute('aria-expanded') === 'true') await trigger.click({timeout});
        return;
    }
    const menu = page.getByTestId('bw-code-actions');
    if (await menu.count() && await menu.evaluate(el => el.open)) await menu.locator('summary').click({timeout});
}

/** Select a visible Code language or find it in the + menu. */
export async function selectCodeLanguage (page, label) {
    const ackBasic = label === 'ACK BAS' || label === 'ACK BASIC';
    const name = ackBasic ? '📺 BAS' : label;
    const row = page.getByTestId('bw-lang-row');
    await row.waitFor();
    const tab = row.getByRole('button', {name, exact: true});
    if (await tab.isVisible()) {
        await tab.click();
    } else {
        const menu = page.getByTestId('bw-lang-more-menu');
        if (!(await menu.isVisible())) await row.getByTestId('bw-lang-more').click();
        await menu.getByRole('menuitem', {name, exact: true}).click();
    }
    if (ackBasic) {
        const profile = page.getByTestId('bw-basic-profile');
        if (await profile.inputValue() !== 'ack-basic') await profile.selectOption('ack-basic');
    }
}

/** Open Code help the same way a user opens the unread status counter. */
export async function openCodeInfo (page) {
    const button = page.getByTestId('bw-code-info');
    const panel = page.getByTestId('bw-code-info-popover');
    if (!(await panel.isVisible())) await button.click();
    await panel.waitFor();
    return panel;
}

/** Read the latest Arcade import notice and close Code help to resume editing. */
export async function waitForArcadeImport (page, message, options) {
    const panel = await openCodeInfo(page);
    const notice = panel.getByTestId('bw-code-status').filter({hasText: message});
    await notice.waitFor(options);
    const text = await notice.innerText();
    await panel.getByRole('button', {name: 'Close Code help', exact: true}).click();
    return text;
}

// Busy progress does not replace historical notices. Require the live operation
// status and the visible current notice in the same wait, with one deadline.
const codeInfoForOperation = (page, status) => page.locator(
    `body:has([data-testid="bw-code-editor"][data-code-operation-status=${JSON.stringify(status)}])`
).getByTestId('bw-code-info-popover');

/** Read the current completion notice through the visible Code help controls. */
export async function waitForBlocksLoaded (page, options) {
    const panel = await openCodeInfo(page);
    await codeInfoForOperation(page, 'Blocks loaded.').getByTestId('bw-code-status')
        .filter({hasText: /^Blocks loaded\.$/}).waitFor(options);
    await panel.getByRole('button', {name: 'Close Code help', exact: true}).click();
}

/** Observe a completed From blocks read without accepting an older success. */
export async function waitForProjectRead (page, options) {
    const status = 'Read the current project into all languages. Edit any of them, then “To blocks”.';
    const panel = await openCodeInfo(page);
    await codeInfoForOperation(page, status).getByTestId('bw-code-status')
        .filter({hasText: /^Read the current project into all languages\. Edit any of them, then “To blocks”\.$/}).waitFor(options);
    await panel.getByRole('button', {name: 'Close Code help', exact: true}).click();
}

/** Dismiss the inspected report while retaining the other visible notice rows.
 * The latest-report test ID moves to an older report after dismissal, so keep
 * the selected DOM node's identity across the public click and rendered update.
 */
export async function dismissConversionReport (page, panel) {
    const snapshot = await panel.evaluateHandle(report => {
        const notice = report.closest('[data-code-notice]');
        if (!notice) throw new Error('The inspected report has no notice row');
        const history = notice.parentElement;
        const retained = Array.from(history.children)
            .filter(node => node !== notice && node.hasAttribute('data-code-notice'))
            .map(node => ({node, text: node.textContent}));
        return {report, notice, history, retained,
            successor: retained.map(({node}) => node.querySelector('details')).find(Boolean) || null};
    });
    try {
        await page.getByTestId('bw-dismiss-conversion-report').click();
        await page.waitForFunction(({report}) => !report.isConnected, snapshot);
        return await snapshot.evaluate(({report, notice, history, retained, successor}) => ({
            selectedReportCount: Number(report.isConnected),
            selectedNoticeCount: Number(notice.isConnected),
            historyConnected: history.isConnected,
            remainingNoticeCount: Array.from(history.children)
                .filter(node => node.isConnected && node.hasAttribute('data-code-notice')).length,
            expectedNoticeCount: retained.length,
            retainedNoticesPreserved: retained.every(({node, text}) => node.isConnected && node.textContent === text),
            successorIsCurrent: (history.isConnected ? history.querySelector('[data-testid="bw-conversion-report"]') : null) === successor
        }));
    } finally {
        await snapshot.dispose();
    }
}

/**
 * Press "To blocks". On a narrow Code pane (for example with the right pane
 * open) the action row moves into the "More Code controls" menu; use the
 * visible toolbar button when there is one, else the same action in the menu.
 */
export async function clickToBlocks (page, {timeout = 30000} = {}) {
    const name = /To blocks|Zu Blöcken/i;
    const inline = page.getByTestId('bw-code-action-row').getByRole('button', {name}).first();
    if (await inline.isVisible().catch(() => false)) {
        await inline.click({timeout});
        return;
    }
    await openCodeActions(page, {timeout});
    await page.getByTestId('bw-code-actions-menu').getByRole('button', {name}).first().click({timeout});
}
