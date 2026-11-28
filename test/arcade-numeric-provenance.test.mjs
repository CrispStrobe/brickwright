// SPDX-License-Identifier: BSD-3-Clause
// Execute the actual pre-browser provenance assertions. These synthetic files
// test receipt admission only; they are not an official-build or browser proof.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '..');
const verifier = readFileSync(path.join(root, 'scripts/verify-arcade-numeric-authoring-gui.mjs'), 'utf8');
const begin = verifier.indexOf('assert.equal(receipt.sourceSha, source,');
const end = verifier.indexOf('\nconst out = ', begin);
assert.ok(begin >= 0 && end > begin, 'extract the complete shipping receipt validation before Chromium');
const validate = new Function('assert', 'readFile', 'path', 'root', 'receipt', 'source', 'pins', 'digest', 'process',
    `return (async () => {${verifier.slice(begin, end)}})();`);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const repository = 'CrispStrobe/brickwright';
const runId = '46200423934';
const runUrl = `https://github.com/${repository}/actions/runs/${runId}`;

async function fixture(t) {
    const directory = await mkdtemp(path.join(root, '.arcade-provenance-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const sdkRoot = path.join(directory, 'packages/scratch-gui/static/makecode/arcade');
    await mkdir(sdkRoot, {recursive: true});
    const targetCommit = '2d7d59b5226e8a1a1e05e8042dd9f5248ed68fea';
    const target = JSON.stringify({versions: {target: '4.2.1', pxt: '13.2.1',
        commits: `https://github.com/microsoft/pxt-arcade/commits/${targetCommit}`}});
    const worker = 'synthetic pinned SDK worker bytes';
    const archive = path.join(directory, 'official-build-fixture.zip');
    const archiveBytes = 'synthetic admitted archive bytes';
    await writeFile(path.join(sdkRoot, 'target.json'), target);
    await writeFile(path.join(sdkRoot, 'pxtworker.js'), worker);
    await writeFile(archive, archiveBytes);
    const source = 'a'.repeat(40), pins = {'sb3-creator': 'b'.repeat(40), 'arrays-values': 'c'.repeat(40)};
    const receipt = {sourceSha: source, producerSha: pins['sb3-creator'], arraysValuesSha: pins['arrays-values'],
        sdk: {version: '4.2.1', pxtVersion: '13.2.1', targetCommit,
            targetSha256: digest(target), workerSha256: digest(worker)},
        build: {conclusion: 'success', checkoutSha: source, runId, jobId: '141153154795', artifactId: '15286281413',
            runUrl, archiveSha256: digest(archiveBytes)}, assets: {'gui.js': digest('gui')}, assetBytes: {'gui.js': 3}};
    const check = value => validate(assert, readFile, path, directory, value, source, pins, digest,
        {env: {BW_GUI_BUILD_ARCHIVE: archive}});
    return {receipt, check};
}

test('the official numeric GUI verifier admits the exact current repository run URL', async t => {
    const {receipt, check} = await fixture(t);
    await check(receipt);
});

test('the official verifier rejects former, foreign and lookalike repository run URLs', async t => {
    const {receipt, check} = await fixture(t);
    for (const url of [
        `https://github.com/CrispStrobe/brickwright-lite/actions/runs/${runId}`,
        `https://github.com/another-owner/brickwright/actions/runs/${runId}`,
        `https://github.com/CrispStrobe/another-repository/actions/runs/${runId}`,
        `https://example.invalid/CrispStrobe/brickwright/actions/runs/${runId}`,
        `${runUrl}?repository=another`, `${runUrl}/extra`
    ]) {
        await assert.rejects(check({...receipt, build: {...receipt.build, runUrl: url}}),
            error => error.code === 'ERR_ASSERTION' && error.actual === url && error.expected === runUrl, url);
    }
});

test('the run URL remains bound to the exact numeric receipt run ID', async t => {
    const {receipt, check} = await fixture(t);
    const changedRun = '46200423935';
    await assert.rejects(check({...receipt, build: {...receipt.build, runId: changedRun}}),
        error => error.code === 'ERR_ASSERTION' && error.actual === runUrl &&
            error.expected === `https://github.com/${repository}/actions/runs/${changedRun}`);
    for (const key of ['runId', 'jobId', 'artifactId']) {
        await assert.rejects(check({...receipt, build: {...receipt.build, [key]: 'not-an-id'}}),
            error => error.code === 'ERR_ASSERTION' && error.actual === 'not-an-id', key);
    }
});

test('source, producer, SDK and archive identities remain mandatory beside the repository check', async t => {
    const {receipt, check} = await fixture(t);
    const bad = '0'.repeat(64);
    for (const changed of [
        {...receipt, sourceSha: bad}, {...receipt, producerSha: bad}, {...receipt, arraysValuesSha: bad},
        {...receipt, build: {...receipt.build, checkoutSha: bad}},
        {...receipt, sdk: {...receipt.sdk, targetSha256: bad}},
        {...receipt, sdk: {...receipt.sdk, workerSha256: bad}},
        {...receipt, build: {...receipt.build, archiveSha256: bad}}
    ]) {
        await assert.rejects(check(changed), error => error.code === 'ERR_ASSERTION' &&
            (error.actual === bad || error.expected === bad));
    }
    await assert.rejects(check({...receipt, build: {...receipt.build, conclusion: 'failure'}}),
        error => error.code === 'ERR_ASSERTION' && error.actual === 'failure' && error.expected === 'success');
    await assert.rejects(check({...receipt, assets: {}}), /inventory the actual extracted build assets/);
    await assert.rejects(check({...receipt, assetBytes: {}}), /inventory original extracted asset length/);
});
