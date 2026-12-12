// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

// Use the real compact gallery in the packaged IDE. The focused React
// fixture runs the same selection transaction without the Scratch shell.
export async function chooseLesson (page, value, {full = false, profile, edition} = {}) {
    assert.equal(await page.getByTestId('bw-crispbasic-electron').count(), 0);
    const [language, id] = value.replace(/^wasm-/, '').split('-');
    const fixture = await page.getByTestId('bw-crispbasic-source').count();
    if (fixture) return page.evaluate(({language, id}) => {
        const owner = window.crispBasicEditor;
        const example = owner.state.codeExampleLibrary.examplesForCode.find(row =>
            row.resource.id === id && row.profile === owner.selectedBasicProfile().id && row.sourceLocale === language);
        if (!example) throw new Error('Missing compatible gallery variant: ' + id);
        return owner.chooseCodeExample(example, example.machine, undefined, true);
    }, {language, id});
    profile ||= await page.getByTestId('bw-basic-profile').inputValue();
    edition ||= value.startsWith('wasm-') ? 'wasm' : profile === 'bbc' ? 'z80' :
        profile.startsWith('pico-') ? 'pico' : 'full';
    const key = ['electron', id, profile, edition, language].join('-');
    await page.getByTestId('bw-code-examples-trigger').click();
    if (full) {
        await page.getByTestId('bw-open-full-example-library').click();
        await page.getByTestId('bw-catalog-machine-filter').selectOption('');
        await page.getByTestId('bw-catalog-language-filter').selectOption('basic');
    }
    await page.getByTestId('bw-catalog-search').fill('electron ' + id);
    const card = page.locator('[data-group-id="electron-' + id + '"]');
    await card.getByTestId('bw-catalog-item').click();
    await card.locator('[data-variant-id="' + key + '"]').click();
    await page.getByTestId('bw-catalog-panel').waitFor({state: 'hidden'});
    assert.equal(await page.getByTestId('bw-basic-profile').inputValue(), profile);
}
