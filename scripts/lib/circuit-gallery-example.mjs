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

/** Use the visible mode control in either Circuit toolbar layout. */
export async function setCircuitGalleryMode(page, mode, clickOptions) {
    const build = mode === 'build';
    const radio = page.getByRole('radio', {name: build ? 'Build mode' : 'Sim mode', exact: true})
        .filter({visible: true}).first();
    const more = page.getByRole('button', {name: 'More circuit controls', exact: true})
        .filter({visible: true}).first();
    await radio.or(more).first().waitFor();
    if (await radio.isVisible()) {
        await radio.click(clickOptions);
        return;
    }
    await more.click();
    await page.getByRole('menuitemradio', {name: build ? 'Build mode' : 'Simulate', exact: true})
        .click(clickOptions);
}

export async function verifyCircuitGalleryMotorPhases(page, pins) {
    await page.evaluate(([enable, input1, input2]) => {
        const board = window.__board;
        const phases = [[1, 1, 0, 1], [0, 0, 0, 0], [1, 0, 1, -1], [1, 0, 0, 0], [0, 0, 0, 0]];
        window.__bwGalleryMotorPhase = 0;
        // A CPU batch can complete a phase between two browser animation frames.
        const observe = ({type}) => {
            if (type !== 'pin' && type !== 'time') return;
            const [en, a, b, direction] = phases[window.__bwGalleryMotorPhase];
            if (board.readPin(enable) !== en || board.readPin(input1) !== a || board.readPin(input2) !== b)
                return;
            if (direction && !(board.getDeviceState('motor')?.velocity * direction > 1)) return;
            if (++window.__bwGalleryMotorPhase === phases.length) board.offChange(observe);
        };
        board.onChange(observe);
    }, pins);
    await setCircuitGalleryMode(page, 'sim');
    await page.waitForFunction(() => window.__bwGalleryMotorPhase === 5, undefined, {timeout: 180000});
}
