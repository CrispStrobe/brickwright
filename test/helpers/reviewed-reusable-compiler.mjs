// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {workflowBeforeDraftGuard} from './reviewed-draft-guard.mjs';
import {workflowBeforeCwRepoSlugs} from './reviewed-cw-repo-slugs.mjs';
import {hddBeforeConfControl} from './reviewed-i80386-conf-control.mjs';
import {hddBeforeForwardConfControl} from './reviewed-i80386-forward-conf-control.mjs';

export const reusableCompilerNames = Object.freeze(['crispbasic', 'ack-z80-cpm', 'basic-oracle']);
const callFollowers = Object.freeze({crispbasic: 'push', 'ack-z80-cpm': 'workflow_dispatch', 'basic-oracle': 'workflow_dispatch'});

// A reusable workflow receives the caller's github.workflow. Keep each callee
// separate while retaining the exact reviewed event/ref cancellation policy.
// Project only the literal callee prefix; the older controls judge the rest.
// It is also the sealed HDD control's one raw-workflow bridge, so it first
// inverts the later reviewed draft-guard hunks of any reviewed workflow.
export const compilerWorkflowBeforeReusableGroup = (name, source) => {
    source = workflowBeforeDraftGuard(name, source);
    source = workflowBeforeCwRepoSlugs(name, source);
    if (!reusableCompilerNames.includes(name)) return source;
    const before = 'concurrency:\n  group: ${{ github.workflow }}';
    const after = `concurrency:\n  group: ${name}-` + '${{ github.workflow }}';
    assert.equal((source.match(/^concurrency:/gm) || []).length, 1,
        `${name}: one exact reviewed compiler concurrency mapping`);
    assert.equal(source.split(after).length, 2, `${name}: exact reviewed compiler group prefix`);
    return source.replace(after, before);
};

// The optional compiler wrapper adds one empty workflow_call declaration.
// This is separate from group preprocessing because the old HDD control
// removes concurrency before its ACK service and oracle-notice projections.
export const compilerWorkflowBeforeReusableCall = (name, source) => {
    if (!Object.hasOwn(callFollowers, name)) return source;
    const before = `on:\n  ${callFollowers[name]}:\n`;
    const after = `on:\n  workflow_call:\n  ${callFollowers[name]}:\n`;
    assert.equal((source.match(/^on:/gm) || []).length, 1,
        `${name}: one exact reviewed compiler trigger mapping`);
    assert.equal((source.match(/^  workflow_call:/gm) || []).length, 1,
        `${name}: one exact reviewed workflow_call declaration`);
    assert.equal(source.split(after).length, 2, `${name}: exact reviewed workflow_call prefix`);
    return source.replace(after, before);
};

// The historical HDD control needs only this import and one preprocessing
// statement. Restore that exact bridge before every older source projection;
// all original source bytes and frozen digests remain binding.
const controlPath = 'test/i80386-hdd-gui-actual.test.mjs';
const controlImport = "import {compilerWorkflowBeforeReusableGroup} from './helpers/reviewed-reusable-compiler.mjs';\n";
const beforeControl = 'const heldBeforeConcurrencyPolicy = (name, workflow) => {\n';
const controlBridge = '    workflow = compilerWorkflowBeforeReusableGroup(name, workflow);\n';
const afterControl = beforeControl + controlBridge;
export const hddBeforeReusableCompilerControl = (file, source) => {
    if (file !== controlPath) return source;
    source = hddBeforeForwardConfControl(file, source);
    source = hddBeforeConfControl(file, source);
    assert.equal(source.split(controlImport).length, 2, 'one exact reviewed compiler group import');
    assert.equal(source.split(controlBridge).length, 2, 'one exact reviewed compiler group preprocessing statement');
    assert.equal(source.split(afterControl).length, 2, 'one exact reviewed compiler group bridge');
    return source.replace(controlImport, '').replace(afterControl, beforeControl);
};
