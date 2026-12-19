// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

// Commit e02da007c40f8abd2e111b7026dae9c21840d1e4 (#2872) renamed the GitHub
// repository slugs from CrispStrobe/bw-* to CrispStrobe/cw-*.
// Reverse only the exact reviewed repo-slug hunks before older workflow and
// HDD source seals run; any unrelated byte survives and remains rejected.
const targetPerfBefore = '          gh release download labwired-wasm-fa992f35 --repo CrispStrobe/bw-board \\\n';
const targetPerfAfter = '          gh release download labwired-wasm-fa992f35 --repo CrispStrobe/cw-board \\\n';

export const workflowBeforeCwRepoSlugs = (name, source) => {
    if (name !== 'target-performance') return source;
    assert.equal(source.split(targetPerfAfter).length, 2, 'one exact reviewed target-performance cw-board repo slug');
    assert.equal(source.includes(targetPerfBefore), false, 'no duplicate historical target-performance bw-board repo slug');
    return source.replace(targetPerfAfter, targetPerfBefore);
};

const hddFile = 'test/i80386-hdd-gui-actual.test.mjs';
const hddBefore = [
    "const assertGuiCuiSelection = (consumer, selected, dependency='bw-circuit-ui') => {",
    '    assert.match(consumer,/^[0-9a-f]{40}$/);',
    "    assert.deepEqual(selected,[...Array(4).fill('github:CrispStrobe/'+dependency+'#'+consumer),",
    "        ...Array(2).fill('git+ssh://git@github.com/CrispStrobe/'+dependency+'.git#'+consumer),consumer]);",
    '};',
].join('\n');
const hddAfter = [
    "const assertGuiCuiSelection = (consumer, selected, dependency='bw-circuit-ui') => {",
    "    const repo=dependency.replace(/^bw-/,'cw-');",
    '    assert.match(consumer,/^[0-9a-f]{40}$/);',
    "    assert.deepEqual(selected,[...Array(4).fill('github:CrispStrobe/'+repo+'#'+consumer),",
    "        ...Array(2).fill('git+ssh://git@github.com/CrispStrobe/'+repo+'.git#'+consumer),consumer]);",
    '};',
].join('\n');

export const hddBeforeCwRepoSlugsControl = (file, source) => {
    if (file !== hddFile) return source;
    assert.equal(source.split(hddAfter).length, 2, 'one exact reviewed cw-* repo-slug selection control');
    assert.equal(source.includes(hddBefore), false, 'no duplicate historical bw-* repo-slug selection control');
    return source.replace(hddAfter, hddBefore);
};
