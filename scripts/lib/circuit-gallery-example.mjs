// SPDX-License-Identifier: BSD-3-Clause

/** Find an exact example in the Circuit gallery, including compact toolbars. */
export async function findCircuitGalleryExample(page, id, title) {
    await page.getByRole('tab', {name: 'Circuit', exact: true}).click();
    const examples = page.locator('[data-testid="bw-circuit-panel-examples"]:visible').first();
    const more = page.getByRole('button', {name: 'More circuit controls', exact: true}).first();
    await examples.or(more).first().waitFor();
    if (!await examples.isVisible()) await more.click();
    await examples.click();
    await page.getByPlaceholder(/^Search \d+ examples/).first().fill(title);
    return page.locator(`[data-example-id=${JSON.stringify(id)}]:visible`).getByText(title, {exact: true});
}
