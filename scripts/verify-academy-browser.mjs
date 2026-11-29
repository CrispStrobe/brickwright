#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Christian Ströbele (CrispStrobe)
// Actual assembled-app proof. All edits and actions use rendered controls.
// CodeMirror, workers and storage are observed only; no runtime or worker is replaced.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
import {openCodeActions, closeCodeActions} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {shareOfBudget} from './lib/gate-budget.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The ordinary PR build has no long-lived browser-shard HTTP server. Reuse
// the existing confined build server and run the identical journey as a child,
// preserving its verdict and closing the server on success or failure.
const runBuiltAppProof = async () => {
    const {serveBuild} = await import('./verify-logikus-browser.mjs');
    const {server, url: servedURL} = await serveBuild(path.join(root, 'packages/scratch-gui/build'));
    try {
        const output = process.argv[3] || 'test-results/academy-browser';
        const child = spawn(process.execPath,
            [...process.execArgv, fileURLToPath(import.meta.url), servedURL, output],
            {cwd: root, env: process.env, stdio: 'inherit'});
        return await new Promise((resolve, reject) => {
            child.once('error', reject);
            child.once('exit', (code, signal) => {
                if (signal) reject(new Error(`Academy browser proof terminated by ${signal}`));
                else resolve(code ?? 1);
            });
        });
    } finally {
        await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
    }
};

if (process.argv[2] === '--built-app') {
    process.exitCode = await runBuiltAppProof();
} else {
    const url = process.argv[2];
    assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
    const out = path.resolve(process.argv[3] || 'test-results/browser-proof/lightartwork/academy');
    await fs.mkdir(out, {recursive: true});
    const manifestBytes = await fs.readFile(path.join(root, 'curriculum/python-intro/trial.json'));
    const manifest = JSON.parse(manifestBytes);
    const assets = new Map(await Promise.all(manifest.codeAssets.map(async asset =>
        [asset.id, await fs.readFile(path.join(root, 'curriculum', asset.path), 'utf8')])));
    const sha = text => createHash('sha256').update(text).digest('hex');
    const storageKey = 'bw-academy-progress:v1:python.intro.trial';
    const priorSource = '# Prior Code document must survive Academy: Ω\nprint("prior-work")\n';
    const recoveredSource = 'width = 5\nheight = 3\narea = width * height\nwidth = 8\n' +
        'print(area)\nprint(width)\n# Academy recovery marker: Ω\n';
    const finalLessonId = 'python.intro.variables.assignment';
    const finalActivityId = finalLessonId + '.independent';
    const report = {
        schema: 'bw.academy-browser-proof.v1', status: 'running', startedAt: new Date().toISOString(), url,
        scope: 'Rendered desktop Chromium app, actual CodeMirror and Skulpt worker, EN/DE lesson UI, ' +
            'local reload, source/progress downloads and reviewed recovery imports. ' +
            'No native, offline, sandbox-security or learning-outcome qualification.',
        manifestSha256: sha(manifestBytes), checks: [], workers: [], runtimeResponses: [], downloads: [],
        confirmations: [], errors: [], screenshots: [], fixtures: [],
        environment: {node: process.version, platform: process.platform,
            playwright: createRequire(import.meta.url)('playwright/package.json').version}
    };
    const launchOptions = {headless: true, args: ['--enable-automation'],
        executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined};
    if (process.env.BW_CHROMIUM_RUNTIME_ROOT) {
        const runtime = path.resolve(process.env.BW_CHROMIUM_RUNTIME_ROOT);
        const requireChromium = createRequire(path.join(runtime, 'package.json'));
        const imported = requireChromium('@sparticuz/chromium');
        const distribution = imported.default || imported;
        const excluded = argument => /disable-web-security|SharedArrayBuffer|sharedarraybuffer|allow-running-insecure-content|disable-site-isolation-trials/.test(argument) ||
            (argument.startsWith('--disable-features=') && argument.slice('--disable-features='.length).split(',')
                .some(feature => ['IsolateOrigins', 'site-per-process'].includes(feature)));
        launchOptions.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || await distribution.executablePath();
        launchOptions.args = [...new Set([...distribution.args.filter(argument => !excluded(argument)), '--enable-automation'])];
        report.environment.chromiumDistribution = {package: '@sparticuz/chromium',
            version: JSON.parse(await fs.readFile(path.join(runtime, 'node_modules/@sparticuz/chromium/package.json'), 'utf8')).version,
            excludedArgs: distribution.args.filter(excluded)};
    }
    report.environment.suppliedBrowserArgs = launchOptions.args;
    report.environment.browserExecutable = launchOptions.executablePath || 'Playwright-managed Chromium';
    const browser = await chromium.launch(launchOptions);
    report.environment.browser = browser.version();
    const browserSession = await browser.newBrowserCDPSession();
    report.environment.browserCommandLine = (await browserSession.send('Browser.getBrowserCommandLine')).arguments;
    await browserSession.detach();
    const page = await browser.newPage({viewport: {width: 1700, height: 1100}, locale: 'en-US',
        acceptDownloads: true, serviceWorkers: 'block'});
    page.setDefaultTimeout(shareOfBudget(1 / 8, 60000));
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('worker', worker => {
        const record = {url: worker.url(), createdAt: new Date().toISOString()};
        report.workers.push(record);
        worker.on('close', () => { record.closedAt = new Date().toISOString(); });
    });
    page.on('response', response => {
        if (/skulpt/i.test(response.url())) report.runtimeResponses.push({url: response.url(), status: response.status()});
    });
    let expectedResetConfirmation = null;
    page.on('dialog', async dialog => {
        report.confirmations.push({type: dialog.type(), message: dialog.message()});
        if (dialog.type() === 'beforeunload' || (dialog.type() === 'confirm' &&
            (/Academy/.test(dialog.message()) || dialog.message() === expectedResetConfirmation))) {
            if (dialog.message() === expectedResetConfirmation) expectedResetConfirmation = null;
            await dialog.accept();
        } else {
            report.errors.push(`Unexpected dialog: ${dialog.type()}: ${dialog.message()}`);
            await dialog.dismiss();
        }
    });
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        localStorage.setItem('bw:compact-chrome', '0');
    });

    const panel = page.getByTestId('bw-academy-panel');
    const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
    const editorText = () => editor.evaluate(element => element.cmTile.root.view.state.doc.toString());
    const editorReadOnly = () => editor.evaluate(element => element.cmTile.root.view.state.readOnly);
    const waitSource = expected => page.waitForFunction(source =>
        document.querySelector('[data-testid="bw-code-editor"] .cm-content')?.cmTile?.root?.view?.state.doc.toString() === source,
    expected);
    const replaceSource = async source => { await typeIntoEditor(page, source); await waitSource(source); };
    const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
    const waitSaved = () => page.locator('[data-testid="bw-academy-save"][data-save-status="saved"]').waitFor();
    const waitResult = status => page.locator(`[data-testid="bw-academy-result"][data-academy-status="${status}"]`).waitFor();
    const noCurrentPass = () => page.waitForFunction(() =>
        document.querySelector('[data-testid="bw-academy-result"]')?.getAttribute('data-academy-status') !== 'pass');
    const waitOutput = expected => page.waitForFunction(output =>
        document.querySelector('[data-testid="bw-code-output"]')?.textContent === output, expected);
    const legacySnapshot = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage)
        .filter(key => key.startsWith('bw-lesson-progress:')).sort().map(key => [key, localStorage.getItem(key)])));
    const openLessons = async locale => {
        await page.getByTestId('bw-settings-menu-trigger').click();
        await page.getByText(locale === 'de' ? 'Lektionen…' : 'Lessons…', {exact: true}).click();
        await page.getByTestId('bw-lessons-library').waitFor();
    };
    const openAcademy = async locale => {
        await openLessons(locale);
        await page.getByTestId('bw-academy-entry').click();
        await panel.waitFor();
        await editor.waitFor({state: 'visible'});
    };
    const selectActivity = async (lessonId, activityId) => {
        if (await panel.getAttribute('data-academy-lesson') !== lessonId) {
            await page.getByTestId('bw-academy-lesson').selectOption(lessonId);
        }
        if (await panel.getAttribute('data-academy-activity') !== activityId) {
            await page.getByTestId('bw-academy-activity').selectOption(activityId);
        }
        await page.locator(`[data-testid="bw-academy-panel"][data-academy-lesson="${lessonId}"]` +
            `[data-academy-activity="${activityId}"]`).waitFor();
    };
    const checkCode = async (status, expectedOutput, assetId) => {
        const workersBefore = report.workers.length;
        await page.getByTestId('bw-academy-check').click();
        await waitResult(status);
        if (expectedOutput !== undefined) await waitOutput(expectedOutput);
        assert(report.workers.length > workersBefore, 'the rendered check started an actual execution worker');
        await waitSaved();
        if (assetId) report.fixtures.push({assetId, kind: 'stdout', expectedStatus: status,
            observed: await page.getByTestId('bw-code-output').textContent(), sourceSha256: sha(await editorText()),
            workerIndexes: report.workers.slice(workersBefore).map(worker => report.workers.indexOf(worker))});
    };
    const screenshot = async name => {
        await page.screenshot({path: path.join(out, name), fullPage: true});
        report.screenshots.push(name);
    };
    const step = async (name, run) => {
        const check = {name, status: 'running'};
        report.checks.push(check);
        const start = performance.now();
        try {
            Object.assign(check, await run(), {status: 'passed', elapsedMs: Math.round(performance.now() - start)});
            console.log(`PASS ${name}`);
        } catch (error) {
            Object.assign(check, {status: 'failed', error: error.stack || String(error)});
            throw error;
        }
    };
    const download = async (testId, filename) => {
        const pending = page.waitForEvent('download');
        await page.getByTestId(testId).click();
        const item = await pending;
        const file = path.join(out, filename);
        await item.saveAs(file);
        assert.equal(await item.failure(), null);
        const bytes = await fs.readFile(file);
        report.downloads.push({filename, suggestedFilename: item.suggestedFilename(), bytes: bytes.length, sha256: sha(bytes)});
        return bytes.toString('utf8');
    };

    const chooseRecovery = async (text, name = 'progress-recovery.json') => {
        const chooser = page.waitForEvent('filechooser');
        await page.getByTestId('bw-academy-import-recovery').click();
        await (await chooser).setFiles({name, mimeType: 'application/json', buffer: Buffer.from(text, 'utf8')});
    };
    // Preview may acknowledge the unchanged local draft with a newer storage
    // revision. All learner content and evidence must still remain unchanged.
    const recordContent = record => {
        const content = {...record};
        delete content.revision;
        return content;
    };
    const resetForRecovery = async locale => {
        assert.equal(await panel.getAttribute('data-academy-activity'), finalActivityId);
        expectedResetConfirmation = locale === 'de' ?
            'Entwurf, Hinweise und Prüfungen dieser Aktivität zurücksetzen? Andere Aktivitäten bleiben erhalten.' :
            'Reset this activity’s draft, hints and recorded checks? Other activities will be kept.';
        await panel.getByRole('button', {name: locale === 'de' ?
            'Diese Aktivität zurücksetzen' : 'Reset this activity', exact: true}).click();
        const activity = manifest.lessons.find(lesson => lesson.id === finalLessonId)
            .activities.find(item => item.id === finalActivityId);
        await waitSource(assets.get(activity.starterRef));
        await waitSaved();
        assert.equal(expectedResetConfirmation, null, 'Reset used the exact expected native confirmation');
        const reset = await stored();
        assert.deepEqual(reset.attempts[finalActivityId] || [], [], 'Reset really removed this activity history');
        assert.equal(Boolean(reset.assistance[finalActivityId]?.solutionRevealed), false);
    };

    let legacyBefore;
    let legacyIds;
    let recoveryBackupText;
    try {
        await step('actual app opens with an independent Python document and legacy catalogue', async () => {
            const response = await page.goto(url, {waitUntil: 'domcontentloaded'});
            assert(response?.ok(), 'the served app entry document loads');
            report.entryDocumentSha256 = sha(await response.body());
            report.environment.pageCapabilities = await page.evaluate(() => ({crossOriginIsolated,
                sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined'}));
            await page.getByRole('tab', {name: 'Code', exact: true}).click();
            await page.getByRole('button', {name: '🐍 Py', exact: true}).click();
            await replaceSource(priorSource);
            legacyBefore = await legacySnapshot();
            await openLessons('en');
            legacyIds = await page.getByTestId('bw-lessons-library').locator('button[data-lesson-id]')
                .evaluateAll(nodes => nodes.map(node => node.getAttribute('data-lesson-id')));
            assert(legacyIds.length > 0, 'existing guided lessons are still listed');
            await page.getByTestId('bw-academy-entry').click();
            await panel.waitFor();
            assert(report.confirmations.some(item => item.type === 'confirm' && /Academy/.test(item.message)),
                'replacing the prior Code document required a visible confirmation');
            return {legacyLessons: legacyIds.length};
        });

        for (const lesson of manifest.lessons) {
            const prediction = lesson.activities.find(item => item.kind === 'prediction');
            const modify = lesson.activities.find(item => item.id.endsWith('.modify'));
            const independent = lesson.activities.find(item => item.id.endsWith('.independent'));
            await step(`${lesson.id}: prediction precedes real execution and remains separate evidence`, async () => {
                await selectActivity(lesson.id, prediction.id);
                await waitSource(assets.get(prediction.exampleRef));
                assert.equal(await editorReadOnly(), true, 'the actual CodeMirror state is read-only for prediction');
                assert.equal(await page.getByTestId('bw-academy-run').isDisabled(), true);
                await openCodeActions(page);
                assert.equal(await page.getByTestId('bw-code-run-menu').isDisabled(), true,
                    'the ordinary Code toolbar cannot bypass prediction-first');
                await closeCodeActions(page);
                if (lesson === manifest.lessons[0]) {
                    const wrong = prediction.choices.find(choice => choice.id !== prediction.correctChoiceId);
                    await panel.locator(`input[type="radio"][value="${wrong.id}"]`).check();
                    await page.getByTestId('bw-academy-predict').click();
                    await waitResult('fail');
                }
                await panel.locator(`input[type="radio"][value="${prediction.correctChoiceId}"]`).check();
                await page.getByTestId('bw-academy-predict').click();
                await waitResult('pass');
                await waitSaved();
                const count = (await stored()).attempts[prediction.id].length;
                const workersBefore = report.workers.length;
                await page.getByTestId('bw-academy-run').click();
                await waitOutput(prediction.choices.find(choice => choice.id === prediction.correctChoiceId).stdout);
                assert(report.workers.length > workersBefore, 'Run uses the real Python worker');
                report.fixtures.push({assetId: prediction.exampleRef, kind: 'prediction-output', expectedStatus: 'pass',
                    observed: await page.getByTestId('bw-code-output').textContent(), sourceSha256: sha(await editorText()),
                    workerIndexes: report.workers.slice(workersBefore).map(worker => report.workers.indexOf(worker))});
                const evidence = (await stored()).attempts[prediction.id];
                assert.equal(evidence.length, count, 'Run does not fabricate another assessment');
                assert(evidence.every(attempt => attempt.kind === 'prediction'));
            });
            await step(`${lesson.id}: modification reference and alternate pass while the wrong control fails`, async () => {
                await selectActivity(lesson.id, modify.id);
                await waitSource(assets.get(modify.starterRef));
                assert.equal(await editorReadOnly(), false, 'the actual CodeMirror state permits code-task edits');
                await replaceSource(assets.get(modify.negativeControlRefs[0]));
                await checkCode('fail', undefined, modify.negativeControlRefs[0]);
                await replaceSource(assets.get(modify.solutionRef));
                await checkCode('pass', modify.assessment.expected, modify.solutionRef);
                await replaceSource(assets.get(modify.alternateSolutionRefs[0]));
                await checkCode('pass', modify.assessment.expected, modify.alternateSolutionRefs[0]);
            });
            await step(`${lesson.id}: independent reference and alternate pass while the wrong control fails`, async () => {
                await selectActivity(lesson.id, independent.id);
                await replaceSource(assets.get(independent.negativeControlRefs[0]));
                await checkCode('fail', undefined, independent.negativeControlRefs[0]);
                await replaceSource(assets.get(independent.solutionRef));
                await checkCode('pass', independent.assessment.expected, independent.solutionRef);
                await replaceSource(assets.get(independent.alternateSolutionRefs[0]));
                await checkCode('pass', independent.assessment.expected, independent.alternateSolutionRefs[0]);
            });
        }
        assert.equal(report.fixtures.length, 21, 'all three prediction programs and 18 code controls ran in actual workers');
        assert.equal(new Set(report.fixtures.map(fixture => fixture.assetId)).size, 21);

        await step('editing and reverting a passed source requires a fresh check', async () => {
            const before = await editorText();
            await replaceSource('print("changed output")\n');
            await noCurrentPass();
            await replaceSource(before);
            await noCurrentPass();
            await checkCode('pass', '15\n8\n');
            const evidence = (await stored()).attempts[finalActivityId];
            assert(evidence.at(-1).attempt.sourceRevision > evidence.at(-2).attempt.sourceRevision,
                'returning to identical bytes still records the later source revision');
        });

        await step('hint and solution use remain visible without replacing the learner source', async () => {
            const before = await editorText();
            await page.getByTestId('bw-academy-hint').click();
            await page.getByTestId('bw-academy-solution').click();
            await page.getByTestId('bw-academy-revealed-solution').waitFor();
            assert.equal(await editorText(), before, 'revealing a solution does not overwrite the draft');
            await replaceSource(recoveredSource);
            await checkCode('pass', '15\n8\n');
            const attempt = (await stored()).attempts[finalActivityId].at(-1);
            assert(attempt.attempt.assistance.solutionRevealed);
            assert(attempt.attempt.assistance.hintIds.length > 0);
            assert.equal(await page.getByTestId('bw-academy-result-assistance').getAttribute('data-assisted'), 'true');
            await screenshot('english-assisted-output.png');
        });

        await step('source and progress downloads preserve the actual draft and source obligations', async () => {
            const source = await download('bw-academy-export', 'assignment-with-notices.py');
            assert(source.includes(recoveredSource), 'download contains the exact current draft');
            for (const notice of ['BSD 3-Clause License', 'Christian Ströbele', 'Redistribution and use in source and binary forms',
                'Neither the name of the copyright holder', 'POSSIBILITY OF SUCH DAMAGE.']) assert(source.includes(notice), notice);
            const recoveryText = await download('bw-academy-recovery', 'progress-recovery.json');
            const recovery = JSON.parse(recoveryText);
            recoveryBackupText = recoveryText;
            assert.equal(recovery.packId, manifest.id);
            assert.equal(recovery.schemaVersion, 1);
            assert.equal(recovery.drafts[finalActivityId].source, recoveredSource);
            assert(recovery.assistance[finalActivityId].solutionRevealed);
            assert(recoveryText.includes('BSD 3-Clause License'), 'recovery carries notices even when an edited draft removed them');
            const sources = page.getByTestId('bw-academy-sources');
            await sources.locator(':scope > summary').click();
            assert.match(await sources.innerText(), /BSD-3-Clause/);
            assert.match(await sources.innerText(), /CC-BY-4\.0/);
        });

        await step('recovery preview can be cancelled and the downloaded backup restores unverified history', async () => {
            assert.equal(typeof recoveryBackupText, 'string');
            const changedSource = recoveredSource + '# Keep this edit until a restore is confirmed.\n';
            await replaceSource(changedSource);
            await waitSaved();
            const before = await stored();
            const workersBefore = report.workers.length;
            await chooseRecovery(recoveryBackupText);
            const preview = page.getByTestId('bw-academy-recovery-preview');
            await preview.waitFor();
            assert.match(await preview.innerText(), /Review recovery before restoring/);
            await page.getByTestId('bw-academy-recovery-conflicts').waitFor();
            assert.equal(await page.getByTestId('bw-academy-recovery-apply').innerText(),
                'Restore and replace listed drafts');
            await screenshot('recovery-preview-en.png');
            assert.equal(await editorText(), changedSource, 'preview does not replace the current draft');
            assert.deepEqual(recordContent(await stored()), recordContent(before), 'preview preserves learner data');
            await page.getByTestId('bw-academy-recovery-cancel').click();
            await preview.waitFor({state: 'hidden'});
            assert.equal(await editorText(), changedSource, 'Cancel preserves the edited source');
            assert.deepEqual(recordContent(await stored()), recordContent(before), 'Cancel preserves learner data');

            // Remove evidence through the real scoped Reset before importing.
            // This proves the imported-history path without forging an attempt.
            await resetForRecovery('en');
            await chooseRecovery(recoveryBackupText);
            await preview.waitFor();
            await page.getByTestId('bw-academy-recovery-apply').click();
            await preview.waitFor({state: 'hidden'});
            await waitSource(recoveredSource);
            await waitSaved();
            await noCurrentPass();
            assert.equal(await page.getByTestId('bw-academy-result').count(), 0, 'restoring creates no current result');
            const restored = await stored();
            const imported = restored.attempts[finalActivityId];
            assert(imported.length > 0);
            assert(imported.every(attempt => attempt.kind === 'imported' && attempt.status === 'unverified'));
            assert.deepEqual(imported.map(attempt => attempt.reportedEvidence),
                JSON.parse(recoveryBackupText).attempts[finalActivityId], 'the real archived checks remain intact');
            assert(restored.assistance[finalActivityId].solutionRevealed);
            assert(restored.assistance[finalActivityId].hintIds.length > 0);
            await page.getByTestId('bw-academy-revealed-solution').waitFor();
            assert.match(await page.getByTestId('bw-academy-imported-history').innerText(), /unverified/);
            assert.equal(report.workers.length, workersBefore, 'preview, Cancel, Reset and restore execute no code');
            await checkCode('pass', '15\n8\n');
            const fresh = (await stored()).attempts[finalActivityId].at(-1);
            assert.equal(fresh.kind, 'stdout');
            assert.equal(fresh.status, 'pass');
            assert(fresh.attempt.assistance.solutionRevealed, 'a fresh check keeps the restored assistance visible');
            return {backupSha256: sha(recoveryBackupText), importedChecks: imported.length};
        });

        await step('malformed and wrong-pack recovery files preserve the current draft and checked result', async () => {
            const before = await stored();
            const sourceBefore = await editorText();
            const workersBefore = report.workers.length;
            const wrongPack = {...JSON.parse(recoveryBackupText), packId: manifest.id + '.different-pack'};
            for (const rejected of [
                {text: '{', message: /This file does not contain a supported Academy recovery record/},
                {text: JSON.stringify(wrongPack), message: /This recovery file belongs to a different version of the trial/}
            ]) {
                await chooseRecovery(rejected.text);
                await panel.getByRole('status').filter({hasText: rejected.message}).waitFor();
                assert.equal(await page.getByTestId('bw-academy-recovery-preview').count(), 0);
                assert.equal(await editorText(), sourceBefore);
                assert.deepEqual(await stored(), before, 'a refused file changes neither drafts nor evidence');
                assert.equal(await page.getByTestId('bw-academy-result').getAttribute('data-academy-status'), 'pass',
                    'the existing current result survives a refused file');
            }
            assert.equal(report.workers.length, workersBefore, 'refused files execute no code');
        });

        await step('closing restores the prior Code document and reopening resumes the last lesson', async () => {
            await page.getByTestId('bw-academy-close').click();
            await panel.waitFor({state: 'hidden'});
            await waitSource(priorSource);
            await openAcademy('en');
            assert.equal(await panel.getAttribute('data-academy-lesson'), finalLessonId);
            assert.equal(await panel.getAttribute('data-academy-activity'), finalActivityId);
            await waitSource(recoveredSource);
            await noCurrentPass();
            await waitSaved();
        });

        await step('actual page reload recovers source, selection and assistance from local progress', async () => {
            const before = await stored();
            assert.equal(before.drafts[finalActivityId].source, recoveredSource);
            await page.reload({waitUntil: 'domcontentloaded'});
            await page.getByRole('tab', {name: 'Code', exact: true}).click();
            await waitSource(priorSource);
            await openAcademy('en');
            assert.equal(await panel.getAttribute('data-academy-lesson'), finalLessonId);
            assert.equal(await panel.getAttribute('data-academy-activity'), finalActivityId);
            await waitSource(recoveredSource);
            await page.getByTestId('bw-academy-revealed-solution').waitFor();
            await noCurrentPass();
            await checkCode('pass', '15\n8\n');
            assert((await stored()).attempts[finalActivityId].length > before.attempts[finalActivityId].length);
        });

        await step('switching the actual app to German preserves source and invalidates prior locale feedback', async () => {
            await page.getByTestId('bw-settings-menu-trigger').click();
            await page.getByText('Preferences', {exact: true}).click();
            await page.getByText('Language', {exact: true}).locator('..').locator('select').selectOption('de');
            await page.getByRole('tab', {name: 'Skripte', exact: true}).click();
            await panel.waitFor({state: 'visible'});
            assert.equal(await panel.getAttribute('data-academy-lesson'), finalLessonId,
                'changing app locale retains the active canonical lesson');
            assert.equal(await panel.getAttribute('data-academy-activity'), finalActivityId,
                'changing app locale retains the active canonical activity');
            await waitSource(recoveredSource);
            await noCurrentPass();
            assert.equal(await page.getByTestId('bw-academy-check').innerText(), 'Ausgabe prüfen');
        });
        await step('German recovery controls restore the same downloaded backup after reload and locale remount', async () => {
            assert((await stored()).attempts[finalActivityId].some(attempt =>
                attempt.kind === 'imported' && attempt.status === 'unverified'),
            'imported history survives the actual page reload and locale remount');
            assert.match(await page.getByTestId('bw-academy-imported-history').innerText(), /nicht erneut geprüft/);
            const workersBefore = report.workers.length;
            await resetForRecovery('de');
            await chooseRecovery(recoveryBackupText);
            const preview = page.getByTestId('bw-academy-recovery-preview');
            await preview.waitFor();
            assert.match(await preview.innerText(), /Sicherung vor dem Wiederherstellen prüfen/);
            assert.equal(await page.getByTestId('bw-academy-recovery-cancel').innerText(), 'Abbrechen');
            assert.equal(await page.getByTestId('bw-academy-recovery-apply').innerText(),
                'Wiederherstellen und aufgeführte Entwürfe ersetzen');
            await screenshot('recovery-preview-de.png');
            await page.getByTestId('bw-academy-recovery-apply').click();
            await preview.waitFor({state: 'hidden'});
            await waitSource(recoveredSource);
            await waitSaved();
            await noCurrentPass();
            assert.equal(await page.getByTestId('bw-academy-result').count(), 0);
            const restored = await stored();
            assert.equal(restored.drafts[finalActivityId].locale, 'de');
            assert(restored.assistance[finalActivityId].solutionRevealed);
            assert(restored.attempts[finalActivityId].every(attempt => attempt.kind === 'imported' &&
                attempt.status === 'unverified' && attempt.reportedEvidence.attempt.locale === 'en'),
            'the English archive keeps its historical locale instead of claiming a German check');
            assert.match(await page.getByTestId('bw-academy-imported-history').innerText(), /nicht erneut geprüft/);
            assert.equal(report.workers.length, workersBefore, 'restoring across locales executes no code');
            await checkCode('pass', '15\n8\n');
            assert.equal((await stored()).attempts[finalActivityId].at(-1).attempt.locale, 'de');
            return {backupSha256: sha(recoveryBackupText), restoredLocale: 'de'};
        });
        for (const lesson of manifest.lessons) {
            await step(`${lesson.id}: German prompt and feedback accompany actual Python execution`, async () => {
                const task = lesson.activities.find(item => item.id.endsWith('.modify'));
                await selectActivity(lesson.id, task.id);
                assert((await page.getByTestId('bw-academy-lesson').locator('option:checked').innerText()).includes(lesson.title.de));
                assert((await panel.innerText()).includes(task.prompt.de));
                await replaceSource(assets.get(task.alternateSolutionRefs[0]));
                await checkCode('pass', task.assessment.expected);
                assert.match(await page.getByTestId('bw-academy-result').innerText(), /Die Ausgabe stimmt überein/);
                assert.equal((await stored()).attempts[task.id].at(-1).attempt.locale, 'de');
            });
        }
        await screenshot('german-assignment-output.png');

        await step('Stop cancels a real busy worker and a subsequent check starts cleanly', async () => {
            await replaceSource('print("academy-stop-ready")\nwhile True:\n    pass\n');
            const workersBefore = report.workers.length;
            await page.getByTestId('bw-academy-check').click();
            await page.getByTestId('bw-academy-stop').waitFor();
            await waitOutput('academy-stop-ready\n');
            await page.getByTestId('bw-academy-stop').click();
            await waitResult('cancelled');
            assert(report.workers.length > workersBefore, 'the cancelled check used a real worker');
            const task = manifest.lessons.at(-1).activities.find(item => item.id.endsWith('.modify'));
            await replaceSource(assets.get(task.solutionRef));
            await checkCode('pass', task.assessment.expected);
        });

        await step('the optional 0BSD source reference runs through the editor without awarding lesson credit', async () => {
            const sources = page.getByTestId('bw-academy-sources');
            if (!(await sources.evaluate(element => element.open))) await sources.locator(':scope > summary').click();
            const reference = sources.locator('[data-academy-reference]').first();
            await reference.locator(':scope > summary').click();
            const referenceSource = await reference.getByTestId('bw-academy-reference-code').textContent();
            assert.match(referenceSource, /SPDX-License-Identifier: 0BSD/);
            assert.match(referenceSource, /Source: https:\/\/github\.com\/python\/cpython\/blob\/[a-f0-9]{40}\//);
            const attempts = (await stored()).attempts;
            await page.getByTestId('bw-academy-close').click();
            await panel.waitFor({state: 'hidden'});
            await waitSource(priorSource);
            await replaceSource(referenceSource);
            const workersBefore = report.workers.length;
            const inline = page.getByTestId('bw-code-run');
            if (await inline.isVisible()) await inline.click();
            else {
                await openCodeActions(page);
                await page.getByTestId('bw-code-run-menu').click();
                await closeCodeActions(page);
            }
            await waitOutput('900\n');
            assert(report.workers.length > workersBefore, 'the optional source used the real ordinary Code worker');
            assert.deepEqual((await stored()).attempts, attempts, 'ordinary reference execution grants no Academy evidence');
            report.optionalReference = {sourceSha256: sha(referenceSource), observed: '900\n',
                workerIndexes: report.workers.slice(workersBefore).map(worker => report.workers.indexOf(worker))};
            await replaceSource(priorSource);
        });

        await step('legacy guided lessons and prior Code work remain available after the trial', async () => {
            await waitSource(priorSource);
            assert.deepEqual(await legacySnapshot(), legacyBefore, 'Academy did not migrate or alter legacy lesson progress');
            await openLessons('de');
            const cards = page.getByTestId('bw-lessons-library').locator('button[data-lesson-id]');
            assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-lesson-id'))), legacyIds);
            await cards.first().click();
            await page.getByTestId('bw-guided-lesson').waitFor();
            await page.getByRole('button', {name: 'Lektionen schließen', exact: true}).click();
            await waitSource(priorSource);
            assert.deepEqual(report.errors, []);
            assert(report.runtimeResponses.some(response => response.status === 200), 'the app loaded actual Skulpt runtime assets');
        });
        report.status = 'passed';
    } catch (error) {
        report.status = 'failed';
        report.failure = error.stack || String(error);
        console.error(report.failure);
        await screenshot('failure.png').catch(() => {});
        report.failureView = await page.evaluate(() => ({
            url: location.href,
            selectedTabs: [...document.querySelectorAll('[role="tab"][aria-selected="true"]')]
                .map(tab => tab.textContent),
            academyPanels: document.querySelectorAll('[data-testid="bw-academy-panel"]').length,
            academy: document.querySelector('[data-testid="bw-academy-panel"]')?.textContent || null,
            output: document.querySelector('[data-testid="bw-code-output"]')?.textContent || null,
            source: document.querySelector('[data-testid="bw-code-editor"] .cm-content')?.cmTile?.root?.view?.state.doc.toString() || null
        })).catch(() => null);
    } finally {
        await browser.close();
        report.finishedAt = new Date().toISOString();
        await fs.writeFile(path.join(out, 'result.json'), JSON.stringify(report, null, 2) + '\n');
        console.log(`${report.status.toUpperCase()} ${report.checks.filter(check => check.status === 'passed').length}/${report.checks.length} Academy checks; ${out}`);
        process.exitCode = report.status === 'passed' ? 0 : 1;
    }
}
