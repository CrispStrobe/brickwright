// SPDX-License-Identifier: BSD-3-Clause
// Execute the shipped Python programs in the actual admitted Skulpt interpreter
// and production worker program. Only the browser message transport is adapted
// to Node worker_threads; this is not an assembled-browser qualification.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import test from 'node:test';
import {Worker} from 'node:worker_threads';
import {createPythonWorkerSource} from '../overlay/scratch-gui/src/lib/code-execution-workers.js';
import {createAcademyAttempt, gradeAcademyOutput} from '../overlay/scratch-gui/src/lib/academy-assessment.mjs';

const root = path.resolve(import.meta.dirname, '..');
const guiRoot = process.env.BW_INTEGRATED_ROOT || path.join(root, 'packages/scratch-gui');
const guiRequire = createRequire(path.join(guiRoot, 'package.json'));
const pack = JSON.parse(readFileSync(path.join(root, 'overlay/scratch-gui/src/lib/academy/pack.json'), 'utf8'));
const runtimeVersion = guiRequire('skulpt/package.json').version;
const workerSource = createPythonWorkerSource({
    core: readFileSync(guiRequire.resolve('skulpt/dist/skulpt.min.js'), 'utf8'),
    stdlib: readFileSync(guiRequire.resolve('skulpt/dist/skulpt-stdlib.js'), 'utf8')
});
const roles = new Map(pack.codeAssets.map(asset => [asset.id, []]));
const addRole = (assetId, role) => {
    assert(roles.has(assetId), `unresolved execution fixture ${assetId}`);
    roles.get(assetId).push(role);
};
for (const lesson of pack.lessons) {
    for (const activity of lesson.activities) {
        if (activity.kind === 'prediction') {
            const expected = activity.choices.find(choice => choice.id === activity.correctChoiceId).stdout;
            addRole(activity.exampleRef, {kind: 'prediction', expected, lesson, activity});
        } else if (activity.kind === 'workedExample') {
            const asset = pack.codeAssets.find(item => item.id === activity.exampleRef);
            const prediction = lesson.activities.find(item => item.kind === 'prediction' &&
                item.exampleRef === activity.exampleRef);
            const expected = asset.expectedStdout ?? prediction?.choices.find(choice =>
                choice.id === prediction.correctChoiceId)?.stdout;
            assert.equal(typeof expected, 'string', `${activity.id}: worked example needs an output oracle`);
            addRole(activity.exampleRef, {kind: 'example', expected, lesson, activity});
        } else if (activity.kind === 'code') {
            for (const assetId of [activity.solutionRef, ...activity.alternateSolutionRefs]) {
                addRole(assetId, {kind: 'assessment', status: 'pass', lesson, activity});
            }
            for (const assetId of activity.negativeControlRefs) {
                addRole(assetId, {kind: 'assessment', status: 'fail', lesson, activity});
            }
        }
    }
}
// The original two output-free starters predate per-asset output declarations.
// Keep their sealed source records unchanged while still executing both.
const originalStarterOutputs = new Map([
    ['python.intro.code.empty-starter', ''],
    ['python.intro.code.assignment.independent.starter', '']
]);

async function executePython (code) {
    const thread = new Worker(`const {parentPort} = require('node:worker_threads');
        globalThis.self = globalThis;
        globalThis.postMessage = data => parentPort.postMessage(data);
        parentPort.on('message', data => self.onmessage({data}));
        ${workerSource}
        parentPort.postMessage({type: 'fixture-ready'});`, {eval: true, execArgv: []});
    try {
        return await new Promise((resolve, reject) => {
            let output = '';
            let settled = false;
            const timer = setTimeout(() => finish(new Error('Academy Python fixture exceeded 10 seconds')), 10000);
            const finish = (error, result) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                if (error) reject(error);
                else resolve(result);
            };
            thread.on('error', error => finish(error));
            thread.on('exit', code => {
                if (!settled) finish(new Error(`Academy Python worker exited before completion: ${code}`));
            });
            thread.on('message', message => {
                if (message.type === 'fixture-ready') {
                    thread.postMessage({type: 'run', runId: 'academy-content', code, maxOutputChars: 65536});
                    return;
                }
                if (message.runId !== 'academy-content') {
                    finish(new Error('Academy Python worker returned an unrelated run'));
                } else if (message.type === 'out') output += message.text;
                else if (message.type === 'done') finish(null, {status: 'completed', output});
                else finish(new Error(`Unexpected stdout-only Python result: ${message.type}: ${message.text || ''}`));
            });
        });
    } finally {
        await thread.terminate();
    }
}

test('the curriculum executes with its admitted interpreter version', () => {
    assert.equal(runtimeVersion, pack.runtime.version);
    assert.equal(runtimeVersion, '1.2.0');
});

for (const asset of pack.codeAssets) {
    test(`actual Python: ${asset.id}`, {timeout: 15000}, async () => {
        const assetRoles = roles.get(asset.id);
        const declaredOutput = asset.expectedStdout ?? originalStarterOutputs.get(asset.id);
        assert(assetRoles.length || typeof declaredOutput === 'string',
            `${asset.id}: every supplied program needs an executable output contract`);
        const execution = await executePython(asset.source);
        if (typeof declaredOutput === 'string') assert.equal(execution.output, declaredOutput, asset.id);
        for (const role of assetRoles) {
            if (role.kind === 'assessment') {
                const attempt = createAcademyAttempt({pack, lesson: role.lesson, activity: role.activity,
                    locale: 'en', source: asset.source, sourceRevision: 1, requestId: asset.id});
                assert.equal(gradeAcademyOutput(attempt, execution, attempt).status, role.status,
                    `${asset.id}: ${role.activity.id} must ${role.status}`);
            } else assert.equal(execution.output, role.expected, `${asset.id}: ${role.activity.id}`);
        }
    });
}
