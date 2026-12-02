// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {collectRobotGalleryModels} from '../scripts/lib/robot-gallery-scroll.mjs';

const modelIds = Array.from({length: 53}, (_, index) => `model-${index}`);
function galleryFixture(batches) {
    let index = 0;
    let scrollPending = false;
    const scrollPositions = [];
    const elements = () => batches[index].map(model => ({dataset: {model}}));
    const cards = {
        evaluateAll: async read => read(elements()),
        first: () => ({waitFor: async () => assert.ok(elements().length > 0)}),
        nth: position => ({waitFor: async options => {
            assert.deepEqual(options, {state: 'attached'});
            assert.equal(scrollPending, true);
            scrollPending = false;
            index++;
            assert.ok(elements()[position], `card ${position + 1} was not appended`);
        }})
    };
    const scroll = {
        evaluate: async move => {
            const element = {scrollTop: 0, scrollHeight: elements().length * 100};
            move(element);
            assert.equal(element.scrollTop, element.scrollHeight);
            scrollPositions.push(element.scrollTop);
            scrollPending = true;
        }
    };
    return {
        scrollPositions,
        gallery: {
            getByTestId: id => {
                if (id === 'bw-sim-example-card') return cards;
                assert.equal(id, 'bw-sim-example-scroll');
                return scroll;
            }
        }
    };
}

test('scrolling reads all three batches in order, including the short last batch', async () => {
    const {gallery, scrollPositions} = galleryFixture([modelIds.slice(0, 24), modelIds.slice(0, 48), modelIds]);
    assert.deepEqual(await collectRobotGalleryModels(gallery, modelIds.length), modelIds);
    assert.deepEqual(scrollPositions, [2400, 4800]);
});

test('filter results fitting in the first batch need no scroll', async () => {
    for (const ids of [[], modelIds.slice(0, 7)]) {
        const {gallery, scrollPositions} = galleryFixture([ids]);
        assert.deepEqual(await collectRobotGalleryModels(gallery, ids.length), ids);
        assert.deepEqual(scrollPositions, []);
    }
});

test('scrolling detects pagination that replaces earlier cards', async () => {
    const {gallery} = galleryFixture([modelIds.slice(0, 24), modelIds.slice(24)]);
    await assert.rejects(collectRobotGalleryModels(gallery, modelIds.length), /card 48 was not appended/);
});

test('scrolling detects reordered or duplicate models', async () => {
    const first = modelIds.slice(0, 24);
    const reordered = [first[1], first[0], ...modelIds.slice(2, 48)];
    const duplicate = [...modelIds.slice(0, 47), first[0]];
    await assert.rejects(collectRobotGalleryModels(galleryFixture([first, reordered]).gallery, 48),
        /preserves the mounted model order/);
    await assert.rejects(collectRobotGalleryModels(galleryFixture([first, duplicate]).gallery, 48),
        /each matching model appears once/);
});
