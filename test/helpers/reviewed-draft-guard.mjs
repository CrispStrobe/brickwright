// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

// Commit 6b54697e45 ("ci: skip draft PRs, build each PR commit once, cancel
// superseded PR runs") added, per workflow: `ready_for_review` to the
// pull_request types, a draft guard on every job (bare, or wrapping the old
// `if:` as `(<old>) && github.event.pull_request.draft != true`), and a per-PR
// concurrency group where none existed. The fixture holds those exact hunks,
// as kept by the follow-up repair. Some jobs keep their original `if:` bytes,
// because those bytes are a sealed or runtime-read contract: the i80386 HDD
// jobs that are retired, dispatch-only or a one-shot owner label (a guard
// would consume the label on a draft without an observation), the
// dispatch-only model measurement, and the official GUI consumer, which
// already skips with its draft-guarded `needs: build`.
// Their inverse restores the pre-guard bytes, so every older projection and
// digest stays binding; any other byte, or a partial/altered guard, survives
// the projection or refuses. These are inert review strings, never commands.
const raw = readFileSync(new URL('../fixtures/workflow-draft-guard-review.json', import.meta.url));
assert.equal(createHash('sha256').update(raw).digest('hex'),
    'b0ce6bc1b9ed3db0e09d15fbfbba94fbab7bf02e8e9f5131fa05a93c13f67a32');
const review = JSON.parse(raw);
assert.equal(review.schema, 'bw.workflow-draft-guard-review.v1');
assert.equal(review.commit, '6b54697e454a2837e3232da6be71c2853994b69b');

export const draftGuard = 'github.event.pull_request.draft != true';
const addedLineShapes = [
    /^    types: \[opened, synchronize, reopened, (?:labeled, )?ready_for_review\]$/,
    /^    if: github\.event\.pull_request\.draft != true$/,
    /^    if: "\$\{\{ \(.+\) && github\.event\.pull_request\.draft != true \}\}"$/,
    /^concurrency:$/,
    /^  group: \$\{\{ github\.workflow \}\}-\$\{\{ github\.event\.pull_request\.number \|\| github\.ref \}\}$/,
    /^  cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}$/,
    /^$/,
];
const lines = text => text.split('\n');
for (const [name, hunks] of Object.entries(review.workflows)) {
    assert.ok(hunks.length > 0, `${name}: reviewed hunks`);
    for (const {before, after} of hunks) {
        const old = new Set(lines(before));
        for (const line of lines(after).filter(line => !old.has(line))) {
            assert.ok(addedLineShapes.some(shape => shape.test(line)),
                `${name}: reviewed hunk adds only the draft-guard transformation: ${line}`);
        }
        assert.ok(!before.includes(draftGuard), `${name}: pre-guard side carries no draft guard`);
    }
}
export const draftGuardWorkflows = Object.freeze(Object.keys(review.workflows));

const workflowName = name => {
    const match = /^(?:\.github\/workflows\/)?([a-z0-9][a-z0-9-]*?)(?:\.yml)?$/.exec(name);
    assert.ok(match, `reviewed workflow name: ${name}`);
    return match[1];
};

// Workflows outside the reviewed commit pass through unchanged. A reviewed
// workflow that still carries any draft guard must contain every reviewed
// hunk exactly once and no other guard. One that carries none must already be
// the pre-guard text at every reviewed position (an earlier projection in the
// same chain); a removed or altered guard there refuses as partial drift.
export const workflowBeforeDraftGuard = (name, text) => {
    const hunks = review.workflows[workflowName(name)];
    if (!hunks) return text;
    if (!text.includes(draftGuard)) {
        for (const {before, after} of hunks) {
            assert.ok(!text.includes(after) && text.split(before).length === 2,
                `${name}: pre-guard bytes at every reviewed draft-guard hunk`);
        }
        return text;
    }
    let held = text;
    for (const {before, after} of hunks) {
        assert.equal(held.split(after).length, 2, `${name}: one exact reviewed draft-guard hunk`);
        held = held.replace(after, before);
    }
    assert.ok(!held.includes(draftGuard), `${name}: no unreviewed draft guard`);
    return held;
};
