// SPDX-License-Identifier: BSD-3-Clause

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
