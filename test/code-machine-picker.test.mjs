import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

import {isMachinePickerBackdrop} from '../overlay/scratch-gui/src/components/tw-pseudocode/machine-picker-view.js';
import {editorOverflowStyles} from '../overlay/scratch-gui/src/components/tw-pseudocode/editor-overflow-styles.js';
import {balancedFrom} from './helpers/js-scope.mjs';

const importer = readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', import.meta.url), 'utf8');
// The renderer's body: the parenthesised JSX after its (menu, compact) parameter list.
const languageRenderer = source => {
    const signature = 'const renderLanguages = (menu, compact = false) => (';
    const at = source.indexOf(signature);
    assert.ok(at >= 0 && source.indexOf(signature, at + 1) === -1, 'one language renderer');
    return balancedFrom(source, at + signature.length - 1, '(', ')', signature);
};
const assertPlainLanguageNames = source => {
    const languages = languageRenderer(source);
    assert.doesNotMatch(languages, /<Icon|>＋ \{label\}/);
    assert.match(languages, /onClick=\{open\}>\{LANG_LABEL\[language\] \|\| label\}/);
};

test('the Mac machine picker closes only when a click lands outside its dialog bounds', () => {
    const dialog = {getBoundingClientRect: () => ({left: 15, right: 200, top: 25, bottom: 350})};
    const backdrop = (clientX, clientY, target = dialog) =>
        isMachinePickerBackdrop({target, currentTarget: dialog, clientX, clientY});
    assert.equal(backdrop(20, 40), false);
    assert.equal(backdrop(15, 350), false);
    for (const [x, y] of [[2, 40], [201, 40], [200, 23], [200, 351]]) assert.equal(backdrop(x, y), true);
    assert.equal(backdrop(0, 0, {}), false);
});

test('the Code overflow machine picker lays out its icon and label as one row', () => {
    assert.match(editorOverflowStyles,
        /\[data-code-machine-select\] \{\s*display: flex !important;\s*flex-wrap: nowrap;/);
    assert.match(editorOverflowStyles, /\[data-code-machine-select\] > :is\(select, button\) \{\s*flex: 1;\s*min-width: 0;/);
});

test('the language overflow lists plain names for both active and optional languages', () => {
    assertPlainLanguageNames(importer);
});

for (const [name, anchor, decoration] of [
    ['an active language icon', 'style={languageTabStyle(active)}>', '<Icon name="language" />'],
    ['an optional language icon', 'onClick={open}>', '<Icon name="language" />'],
    ['an optional language plus prefix', 'onClick={open}>', '＋ {label}']
]) test(`the language-name guard rejects ${name} inside the actual renderer`, () => {
    const languages = languageRenderer(importer);
    assert.equal(languages.split(anchor).length, 2, 'the mutation targets exactly one language choice');
    const altered = languages.replace(anchor, anchor + decoration);
    assert.throws(() => assertPlainLanguageNames(importer.replace(languages, altered)),
        {code: 'ERR_ASSERTION', operator: 'doesNotMatch'});
});
