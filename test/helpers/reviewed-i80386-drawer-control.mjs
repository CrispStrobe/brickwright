// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

const before = String.raw`    const toggle=between(drawer,'toggle () {','\n\n    /**');`;
const after = String.raw`    const toggle=drawer.match(/^    (toggle \(\) \{[^\r\n]*\})$/m)?.[1];
    assert.ok(toggle,'the drawer toggle method exists');`;

// Restore only the reviewed extraction edit before checking older source seals.
export const hddBeforeDrawerControl = source => {
    assert.equal(source.split(after).length, 2, 'one exact reviewed drawer toggle extraction');
    assert.equal(source.includes(before), false, 'no duplicate historical drawer toggle extraction');
    return source.replace(after, before);
};
