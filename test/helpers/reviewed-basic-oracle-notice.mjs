import {hddBeforeAckServiceProfilesControl} from './reviewed-ack-service-workflows.mjs';
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {compilerWorkflowBeforeReusableCall} from './reviewed-reusable-compiler.mjs';

// The CrispBASIC integration corrected this documentation in ae2364ce.
// It changed no YAML setting. Reverse only its exact comment block while
// retaining the original oracle workflow digest for every executable byte.
const before = "# BBCSDL is zlib-licensed and is NOT bundled or linked into the browser app; it\n# exists only so a real reference can run in CI/dev. Pinned to an immutable\n# commit inside build-bbcsdl-reference.sh (fetch-pinning classes it sha-const).\n";
const after = "# This workflow's BBCSDL console executable is a separate CI/dev reference\n# and is not shipped. CrispBASIC separately packages a restricted WASM build of\n# the zlib-licensed BBCSDL core; its own source locks, host restrictions and\n# distribution notices live in packages/crisp-basic. The console reference here\n# stays pinned in build-bbcsdl-reference.sh (fetch-pinning class sha-const).\n";
export const basicOracleBeforeCrispBasicNotice = (name, workflow) => {
    if (name !== 'basic-oracle') return workflow;
    workflow = compilerWorkflowBeforeReusableCall(name, workflow);
    assert.equal(workflow.split(after).length, 2, 'one exact reviewed CrispBASIC oracle notice');
    assert.equal(workflow.split(before).length, 1, 'no duplicate predecessor oracle notice');
    // b41c49ee added an entry point for the opt-in qualification workflow.
    const priorTrigger = 'on:\n  workflow_dispatch:\n  push:\n';
    const reviewedTrigger = 'on:\n  workflow_call:\n  workflow_dispatch:\n  push:\n';
    assert.equal(workflow.split(reviewedTrigger).length, 2, 'one exact reviewed BASIC oracle workflow trigger');
    return workflow.replace(after, before).replace(reviewedTrigger, priorTrigger);
};

// The HDD control is itself sealed historical source. Reverse the exact new
// import and call before its existing repository/fixture/concurrency reviews;
// unrelated source bytes and every historical hash remain unchanged.
const controlImport = "import {basicOracleBeforeCrispBasicNotice} from './helpers/reviewed-basic-oracle-notice.mjs';\n";
const beforeCall = "createHash('sha256').update(heldBeforeConcurrencyPolicy(name,workflow).replace(block,'  push:\\n'))";
const afterCall = "createHash('sha256').update(basicOracleBeforeCrispBasicNotice(name, heldBeforeConcurrencyPolicy(name,workflow)).replace(block,'  push:\\n'))";
export const hddBeforeCrispBasicNoticeControl = (file, text) => {
    if (file !== 'test/i80386-hdd-gui-actual.test.mjs') return text;
    text = hddBeforeAckServiceProfilesControl(file, text);
    assert.equal(text.split(controlImport).length, 2, 'one exact reviewed oracle notice import');
    assert.equal(text.split(afterCall).length, 2, 'one exact reviewed oracle notice projection call');
    return text.replace(controlImport, '').replace(afterCall, beforeCall);
};
