// SPDX-License-Identifier: BSD-3-Clause

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {circuitGalleryExample} from '../../overlay/scratch-gui/src/lib/example-bench.js';
import {crispLibExampleGallery} from '../../overlay/scratch-gui/src/lib/crisplib-example-gallery.js';
import {crispLibCircuitExamples} from '../../overlay/scratch-gui/src/lib/code-example-stage.js';

let crispLibGallery;
export async function openNativeCrispLibExample (page, entryId, device) {
    crispLibGallery ??= readFile(new URL('../../overlay/scratch-gui/native-examples/index.json', import.meta.url), 'utf8')
        .then(index => crispLibExampleGallery(JSON.parse(index).map(circuitGalleryExample).filter(Boolean),
            crispLibCircuitExamples()));
    const cards = await crispLibGallery;
    const card = cards.find(item => item.variants?.some(variant => variant.nativeByDevice?.[device]?.id === entryId));
    assert.ok(card, `Missing ${entryId} for ${device}`);
    const variant = card.variants.find(item => item.nativeByDevice[device]?.id === entryId);
    const title = await findCircuitGalleryExample(page, card.id, card.title.en);
    const artwork = page.locator(`[data-example-id=${JSON.stringify(card.id)}]:visible [data-example-artwork]`);
    await artwork.scrollIntoViewIfNeeded();
    await page.waitForFunction(id => {
        const image = document.querySelector(`[data-example-id=${JSON.stringify(id)}] [data-example-artwork]`);
        return image?.complete && image.naturalWidth > 0;
    }, card.id);
    await title.click();
    const dialog = page.getByRole('dialog', {name: `Open “${card.title.en}”?`});
    if (card.devices.length > 1) await dialog.getByLabel('Chip', {exact: true}).selectOption(device);
    else assert.equal(card.authored, device);
    await dialog.getByLabel('Language').selectOption({label: variant.label});
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
}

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
