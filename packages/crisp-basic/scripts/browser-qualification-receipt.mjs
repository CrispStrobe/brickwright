// SPDX-License-Identifier: BSD-3-Clause
// Keep assertion and cleanup outcomes in the same qualification record.
export async function runRecordedBrowserCase(record, run, {signal} = {}) {
    const callbacks = [], failures = [];
    record.status = 'running';
    try { await run({after: callback => callbacks.push(callback)}); }
    catch (failure) { record.error = String(failure); failures.push(failure); }
    record.cleanupErrors = [];
    for (const [index, callback] of callbacks.entries()) {
        try { await callback(); }
        catch (failure) {
            record.cleanupErrors.push({index, error: String(failure)});
            failures.push(failure);
        }
    }
    if (signal?.aborted) {
        const failure = new Error('Browser qualification case was aborted', {cause: signal.reason});
        record.error = String(failure);
        failures.push(failure);
    }
    record.status = failures.length ? 'failed' : 'passed';
    if (failures.length) throw new AggregateError(failures, failures.map(String).join('\n'));
}

export async function finalizeBrowserReceipt(report, {cleanups, inspectInputs, writeReceipt, expectedTests}) {
    report.passed = false;
    report.sourceInputsUnchanged = false;
    report.runtimeUnchanged = false;
    report.cleanupErrors = [];
    for (const [stage, cleanup] of cleanups) {
        try { await cleanup(); }
        catch (failure) { report.cleanupErrors.push({stage, error: String(failure)}); }
    }
    try { Object.assign(report, await inspectInputs()); }
    catch (failure) { report.inputError = String(failure); }
    report.expectedTests = expectedTests;
    report.completedAt = new Date().toISOString();
    report.passed = !report.inputError && report.cleanupErrors.length === 0 &&
        report.sourceInputsUnchanged && report.runtimeUnchanged && report.tests.length === expectedTests &&
        report.tests.every(record => record.status === 'passed');
    // Even a browser/server cleanup failure must replace a previous receipt.
    await writeReceipt(report);
    if (!report.passed) {
        const detail = [
            report.inputError,
            ...report.cleanupErrors.map(({stage, error}) => `${stage} cleanup failed: ${error}`)
        ].filter(Boolean).join('\n');
        throw new Error(detail || 'Browser qualification failed; failed receipt saved');
    }
}
