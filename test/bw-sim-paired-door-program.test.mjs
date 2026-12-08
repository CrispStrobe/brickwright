// SPDX-License-Identifier: BSD-3-Clause
// Each real VM/Jolt case runs outside this parent event loop under a180s kill deadline.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runBoundedPhysicsChild} from './helpers/bounded-physics-child.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
for(const coldMs of [0,1000])test(`actual repaired Door authored programme cold${coldMs}`,{timeout:181000},async t=>{
    // The extra second belongs only to parent receipt sealing/reaping. The
    // physics child deadline remains exactly180000ms, independently enforced.
    // The launcher opens its logs exclusively ('wx') so a receipt can never
    // mix runs; clear this case's own output from an earlier run first, or a
    // second local run fails with EEXIST before the programme even starts.
    const logDir=path.join(ROOT,'test-results/paired-door',`launcher-cold${coldMs}`);
    const evidenceDir=path.join(ROOT,'test-results/paired-door',`cold${coldMs}`);
    rmSync(logDir,{recursive:true,force:true});rmSync(evidenceDir,{recursive:true,force:true});
    const receipt=await runBoundedPhysicsChild({cwd:ROOT,timeoutMs:180000,signal:t.signal,
        args:['--import',path.join(ROOT,'scripts/lib/register-gui-scope.mjs'),
            path.join(ROOT,'test/helpers/paired-door-program-child.mjs'),String(coldMs),fileURLToPath(import.meta.url)],
        logDir,evidenceDir});
    // The final argv is the actual consumer test identity used by the unchanged
    // GUI-scope hook; the child helper is not relabeled as an unrelated test.
    assert.equal(receipt.reason,null,'no deadline/abort/output-cap failure');
    assert.equal(receipt.spawnError,null);assert.equal(receipt.signal,null);assert.equal(receipt.code,0,'actual child programme outcome');
});
