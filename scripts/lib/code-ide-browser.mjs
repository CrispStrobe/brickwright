// SPDX-License-Identifier: BSD-3-Clause
// Code top-bar helpers for the browser verifiers. A narrow bar moves Find,
// Replace and Go to line into the ⋯ menu; the Debugger opens from that menu.

const openActions = async page => {
    const menu = page.getByTestId('bw-code-actions-menu');
    if (!await menu.isVisible().catch(() => false)) await page.getByTestId('bw-code-actions-trigger').click();
};

/** Run an editor command (find, replace, goto) from the bar, or from ⋯ when the bar has no room. */
export async function codeEditorCommand (page, id) {
    const button = page.getByTestId(`bw-code-ide-${id}`);
    if (await button.isVisible().catch(() => false)) return button.click();
    await openActions(page);
    return page.getByTestId(`bw-code-ide-${id}-menu`).click();
}

/** Whether the editor command is offered and enabled, wherever it is shown. */
export async function codeEditorCommandEnabled (page, id) {
    const button = page.getByTestId(`bw-code-ide-${id}`);
    if (await button.isVisible().catch(() => false)) return button.isEnabled();
    await openActions(page);
    const item = page.getByTestId(`bw-code-ide-${id}-menu`);
    const enabled = await item.isEnabled();
    await page.keyboard.press('Escape');
    return enabled;
}

/** Open the Debugger in the right pane from the ⋯ menu. */
export async function openCodeDebugger (page) {
    await openActions(page);
    await page.getByTestId('bw-open-circuit-debugger-menu').click();
}
