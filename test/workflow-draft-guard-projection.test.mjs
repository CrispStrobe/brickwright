// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draftGuard, draftGuardWorkflows, workflowBeforeDraftGuard} from './helpers/reviewed-draft-guard.mjs';

const read = name => readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8');

test('every reviewed workflow carries exactly its reviewed draft-guard hunks', () => {
    assert.equal(draftGuardWorkflows.length, 32, 'the 32 workflows of 6b54697e45');
    for (const name of draftGuardWorkflows) {
        const current = read(name);
        assert.ok(current.includes(draftGuard), `${name}: draft PRs are skipped`);
        const held = workflowBeforeDraftGuard(name, current);
        assert.notEqual(held, current, name);
        assert.ok(!held.includes(draftGuard), `${name}: no guard survives the inverse`);
        assert.equal(workflowBeforeDraftGuard(`.github/workflows/${name}.yml`, current), held, `${name}: path form`);
        assert.equal(workflowBeforeDraftGuard(name, held), held, `${name}: pre-guard text passes unchanged`);
        assert.equal(workflowBeforeDraftGuard(name, current + '# unrelated drift\n'), held + '# unrelated drift\n',
            `${name}: unrelated bytes survive for the older seals to judge`);
    }
    assert.equal(workflowBeforeDraftGuard('unreviewed-workflow', read('build')), read('build'));
});

test('a removed, altered, duplicated or partial draft guard refuses', () => {
    for (const name of draftGuardWorkflows) {
        const current = read(name);
        const first = current.indexOf(draftGuard);
        const mutations = [
            current.slice(0, first) + 'github.event.pull_request.draft == true' + current.slice(first + draftGuard.length),
            current + `    if: ${draftGuard}\n`,
        ];
        const bare = current.match(/^    if: github\.event\.pull_request\.draft != true\n/m);
        if (bare) mutations.push(current.replace(bare[0], ''));
        const wrapped = current.match(/^    if: "\$\{\{ \((.+)\) && github\.event\.pull_request\.draft != true \}\}"\n/m);
        if (wrapped) mutations.push(current.replace(wrapped[0], `    if: "\${{ (${wrapped[1]} || true) && ${draftGuard} }}"\n`));
        const types = /^    types: \[opened, synchronize, reopened, (?:labeled, )?ready_for_review\]\n/m;
        if (types.test(current) && !/^    types: .*ready_for_review/m.test(workflowBeforeDraftGuard(name, current))) {
            mutations.push(current.replace(types, ''));
        }
        for (const changed of mutations) {
            assert.notEqual(changed, current, name);
            assert.throws(() => workflowBeforeDraftGuard(name, changed), /draft-guard hunk|unreviewed draft guard/, name);
        }
    }
});
