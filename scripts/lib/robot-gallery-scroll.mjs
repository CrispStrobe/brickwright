// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

const BATCH_SIZE = 24;

/** Read the filtered gallery by scrolling its results region, keeping every earlier batch. */
export async function collectRobotGalleryModels(gallery, totalModels) {
    const cards = gallery.getByTestId('bw-sim-example-card');
    const scroll = gallery.getByTestId('bw-sim-example-scroll');
    const readModels = () => cards.evaluateAll(elements => elements.map(card => card.dataset.model));
    if (totalModels) await cards.first().waitFor({state: 'attached'});
    let models = await readModels();
    while (models.length < totalModels) {
        const previous = models;
        const expected = Math.min(previous.length + BATCH_SIZE, totalModels);
        await scroll.evaluate(element => { element.scrollTop = element.scrollHeight; });
        await cards.nth(expected - 1).waitFor({state: 'attached'});
        models = await readModels();
        assert.equal(models.length, expected, 'scrolling appends one batch');
        assert.deepEqual(models.slice(0, previous.length), previous, 'scrolling preserves the mounted model order');
    }
    assert.equal(models.length, totalModels, 'all matching models are mounted');
    assert.equal(new Set(models).size, totalModels, 'each matching model appears once');
    return models;
}
