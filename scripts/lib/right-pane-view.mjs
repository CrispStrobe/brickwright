// SPDX-License-Identifier: BSD-3-Clause

/** Select a Stage header view in either layout. */
export async function selectRightPaneView(page, label) {
    const pane = page.locator('[data-right-pane]');
    const picker = pane.getByTestId('bw-right-pane-view');
    const button = pane.getByRole('button', {name: label, exact: true});
    await picker.or(button).first().waitFor();
    if (await picker.isVisible()) await picker.selectOption({label});
    else await button.click();
}
