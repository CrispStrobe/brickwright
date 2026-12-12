// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {selectCodeMachine} from '../scripts/lib-code-actions.mjs';

function pickerFixture ({selected, available}) {
    const changes = [];
    const option = {async dispose () { changes.push('dispose'); }};
    const select = {
        async inputValue () { return selected; },
        locator (selector) {
            assert.equal(selector, 'option[value="cpc6128"]:enabled');
            return {first: () => ({
                count: async () => Number(available),
                elementHandle: async () => { assert.equal(available, true); return option; }
            })};
        },
        async selectOption (choice) {
            if (choice === '__all_machines__') {
                available = true;
                changes.push('allow other machines');
                return;
            }
            assert.equal(choice, option, 'select the enabled option even when a disabled option has the same value');
            selected = 'cpc6128';
            changes.push('select CPC');
        }
    };
    return {
        changes,
        page: {
            getByTestId: () => select,
            evaluate: async () => ({capture: false, id: 0}),
            async waitForFunction (_predicate, value) { assert.equal(value, selected); }
        }
    };
}

test('reselecting the current Code machine skips the disabled duplicate option', async () => {
    const {page, changes} = pickerFixture({selected: 'cpc6128', available: true});
    await selectCodeMachine(page, 'cpc6128', {allowOtherMachines: true});
    assert.deepEqual(changes, []);
});

test('the browser can enable an incompatible machine and select its live option', async () => {
    const {page, changes} = pickerFixture({selected: 'c64', available: false});
    await selectCodeMachine(page, 'cpc6128', {allowOtherMachines: true});
    assert.deepEqual(changes, ['allow other machines', 'select CPC', 'dispose']);
});
