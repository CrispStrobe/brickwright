/**
 * Tiered verification runner and live-vs-batch transient parity gate
 * (`PARITY-TIERS-LIVE`).
 *
 * Zero-dependency, browser- and Node-safe ESM module.
 *
 * Exports:
 *   - PARITY_TIERS
 *   - PARITY_CHECK_KINDS
 *   - escapeHtml(value)
 *   - runParityTier(tier, suites, options?)
 *   - runParityTierAsync(tier, suites, options?)
 *   - renderParityTierHtml(report)
 *   - compareLiveVsBatchFrames(liveTrace, batchTrace, options?)
 */

export const PARITY_TIERS = Object.freeze({
    QUICK: 'quick',
    PRE_RELEASE: 'pre-release',
    FULL: 'full'
});

const TIER_RANK = Object.freeze({
    [PARITY_TIERS.QUICK]: 0,
    [PARITY_TIERS.PRE_RELEASE]: 1,
    [PARITY_TIERS.FULL]: 2
});

export const PARITY_CHECK_KINDS = Object.freeze({
    SPICE_REFERENCE: 'spice-reference',
    CLOSED_FORM_DATASHEET: 'closed-form-datasheet'
});

const VALID_KINDS = new Set(Object.values(PARITY_CHECK_KINDS));

/**
 * Escape text for safe insertion into HTML text nodes and quoted attributes.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
    const str = value === null || value === undefined ? '' : String(value);
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Validate a parity tier name.
 * @param {string} tier
 */
function assertValidTier(tier) {
    if (typeof tier !== 'string' || !Object.prototype.hasOwnProperty.call(TIER_RANK, tier)) {
        throw new RangeError(
            `Invalid parity tier "${String(tier)}". Expected one of: ${Object.values(PARITY_TIERS).join(', ')}.`
        );
    }
}

/**
 * Validate a suite definition before execution.
 * @param {object} suite
 * @param {number} index
 */
function validateSuiteDef(suite, index) {
    if (!suite || typeof suite !== 'object' || Array.isArray(suite)) {
        throw new TypeError(`Suite at index ${index} must be a plain object.`);
    }
    const id = typeof suite.id === 'string' && suite.id.trim() ? suite.id.trim() : `suite-${index + 1}`;
    const name = typeof suite.name === 'string' && suite.name.trim() ? suite.name.trim() : id;
    const kind = suite.kind;
    if (typeof kind !== 'string' || !VALID_KINDS.has(kind)) {
        throw new RangeError(
            `Suite "${id}" has invalid kind "${String(kind)}". Expected one of: ${Array.from(VALID_KINDS).join(', ')}.`
        );
    }
    const suiteTier = suite.tier === undefined ? PARITY_TIERS.QUICK : suite.tier;
    assertValidTier(suiteTier);
    return { id, name, kind, tier: suiteTier };
}

/**
 * Determine whether a suite is included in the requested target tier.
 * @param {string} suiteTier
 * @param {string} targetTier
 * @param {string[] | undefined} explicitTiers
 * @returns {boolean}
 */
function isSuiteIncluded(suiteTier, targetTier, explicitTiers) {
    if (Array.isArray(explicitTiers) && explicitTiers.length > 0) {
        return explicitTiers.includes(targetTier);
    }
    return TIER_RANK[suiteTier] <= TIER_RANK[targetTier];
}

/**
 * Normalize a suite execution outcome into a deterministic report entry.
 * @param {{ id: string, name: string, kind: string, tier: string }} meta
 * @param {object} rawOutcome
 * @param {string | null} errorMessage
 */
function normalizeSuiteResult(meta, rawOutcome, errorMessage) {
    if (errorMessage) {
        return {
            id: meta.id,
            name: meta.name,
            kind: meta.kind,
            tier: meta.tier,
            passed: false,
            message: errorMessage,
            error: errorMessage,
            metrics: {}
        };
    }

    const outcome = rawOutcome && typeof rawOutcome === 'object' ? rawOutcome : { passed: Boolean(rawOutcome) };
    const passed = Boolean(outcome.passed);
    const metrics = {};
    if (outcome.metrics && typeof outcome.metrics === 'object' && !Array.isArray(outcome.metrics)) {
        for (const key of Object.keys(outcome.metrics).sort()) {
            const val = outcome.metrics[key];
            if (typeof val === 'number' || typeof val === 'string' || typeof val === 'boolean') {
                metrics[key] = val;
            }
        }
    }
    if (typeof outcome.maxAbsError === 'number' && Number.isFinite(outcome.maxAbsError)) {
        metrics.maxAbsError = outcome.maxAbsError;
    }
    if (typeof outcome.maxRelError === 'number' && Number.isFinite(outcome.maxRelError)) {
        metrics.maxRelError = outcome.maxRelError;
    }

    return {
        id: meta.id,
        name: meta.name,
        kind: meta.kind,
        tier: meta.tier,
        passed,
        message: typeof outcome.message === 'string' ? outcome.message : (passed ? 'Passed' : 'Failed'),
        error: typeof outcome.error === 'string' ? outcome.error : null,
        metrics
    };
}

/**
 * Assemble the final deterministic JSON report from normalized results.
 * @param {string} tier
 * @param {object[]} executed
 * @param {object[]} skipped
 * @param {object} options
 */
function buildParityReport(tier, executed, skipped, options) {
    const spiceReference = executed.filter((r) => r.kind === PARITY_CHECK_KINDS.SPICE_REFERENCE);
    const closedFormDatasheet = executed.filter((r) => r.kind === PARITY_CHECK_KINDS.CLOSED_FORM_DATASHEET);

    const summarize = (list) => {
        const passed = list.filter((item) => item.passed).length;
        return {
            total: list.length,
            passed,
            failed: list.length - passed
        };
    };

    const spiceSummary = summarize(spiceReference);
    const closedFormSummary = summarize(closedFormDatasheet);
    const totalPassed = spiceSummary.passed + closedFormSummary.passed;
    const totalFailed = spiceSummary.failed + closedFormSummary.failed;
    const requireNonEmpty = Boolean(options && options.requireNonEmpty);
    const overallPassed = totalFailed === 0 && (!requireNonEmpty || executed.length > 0);

    return {
        schemaVersion: '1.0.0',
        tier,
        generatedAt: options && typeof options.generatedAt === 'string' ? options.generatedAt : null,
        overallPassed,
        summary: {
            total: executed.length,
            passed: totalPassed,
            failed: totalFailed,
            skipped: skipped.length,
            byKind: {
                [PARITY_CHECK_KINDS.SPICE_REFERENCE]: spiceSummary,
                [PARITY_CHECK_KINDS.CLOSED_FORM_DATASHEET]: closedFormSummary
            }
        },
        sections: {
            spiceReference,
            closedFormDatasheet
        },
        skipped
    };
}

/**
 * Run a verification tier synchronously across suites, separating
 * `'spice-reference'` checks from `'closed-form-datasheet'` checks.
 *
 * @param {'quick' | 'pre-release' | 'full'} tier
 * @param {Array<{ id: string, name?: string, kind: 'spice-reference' | 'closed-form-datasheet', tier?: string, tiers?: string[], run?: () => object, passed?: boolean, message?: string, metrics?: object }>} suites
 * @param {{ generatedAt?: string, requireNonEmpty?: boolean }} [options]
 */
export function runParityTier(tier, suites, options = {}) {
    assertValidTier(tier);
    if (!Array.isArray(suites)) {
        throw new TypeError('suites must be an array.');
    }

    const executed = [];
    const skipped = [];

    for (let i = 0; i < suites.length; i += 1) {
        const suite = suites[i];
        const meta = validateSuiteDef(suite, i);

        if (!isSuiteIncluded(meta.tier, tier, suite.tiers)) {
            skipped.push({
                id: meta.id,
                name: meta.name,
                kind: meta.kind,
                tier: meta.tier,
                reason: `Excluded by tier "${tier}"`
            });
            continue;
        }

        if (typeof suite.run === 'function') {
            try {
                const outcome = suite.run();
                if (outcome && typeof outcome.then === 'function') {
                    throw new TypeError(
                        `Suite "${meta.id}" returned a Promise; use runParityTierAsync() for async suites.`
                    );
                }
                executed.push(normalizeSuiteResult(meta, outcome, null));
            } catch (err) {
                if (err instanceof TypeError && err.message.includes('runParityTierAsync')) {
                    throw err;
                }
                const message = err && typeof err.message === 'string' ? err.message : String(err);
                executed.push(normalizeSuiteResult(meta, null, message));
            }
        } else {
            executed.push(normalizeSuiteResult(meta, suite, null));
        }
    }

    return buildParityReport(tier, executed, skipped, options);
}

/**
 * Async variant of `runParityTier` supporting Promise-returning suite runners.
 *
 * @param {'quick' | 'pre-release' | 'full'} tier
 * @param {Array<object>} suites
 * @param {{ generatedAt?: string, requireNonEmpty?: boolean }} [options]
 */
export async function runParityTierAsync(tier, suites, options = {}) {
    assertValidTier(tier);
    if (!Array.isArray(suites)) {
        throw new TypeError('suites must be an array.');
    }

    const executed = [];
    const skipped = [];

    for (let i = 0; i < suites.length; i += 1) {
        const suite = suites[i];
        const meta = validateSuiteDef(suite, i);

        if (!isSuiteIncluded(meta.tier, tier, suite.tiers)) {
            skipped.push({
                id: meta.id,
                name: meta.name,
                kind: meta.kind,
                tier: meta.tier,
                reason: `Excluded by tier "${tier}"`
            });
            continue;
        }

        if (typeof suite.run === 'function') {
            try {
                const outcome = await suite.run();
                executed.push(normalizeSuiteResult(meta, outcome, null));
            } catch (err) {
                const message = err && typeof err.message === 'string' ? err.message : String(err);
                executed.push(normalizeSuiteResult(meta, null, message));
            }
        } else {
            executed.push(normalizeSuiteResult(meta, suite, null));
        }
    }

    return buildParityReport(tier, executed, skipped, options);
}

/**
 * Render a deterministic, XSS-safe standalone HTML summary for a parity tier report.
 *
 * @param {ReturnType<typeof runParityTier>} report
 * @returns {string}
 */
export function renderParityTierHtml(report) {
    if (!report || typeof report !== 'object') {
        throw new TypeError('report must be a valid parity tier report object.');
    }

    const tierLabel = escapeHtml(report.tier || 'unknown');
    const overallLabel = report.overallPassed ? 'PASS' : 'FAIL';
    const overallClass = report.overallPassed ? 'badge-pass' : 'badge-fail';
    const summary = report.summary || { total: 0, passed: 0, failed: 0, skipped: 0, byKind: {} };
    const spiceRows = (report.sections && Array.isArray(report.sections.spiceReference))
        ? report.sections.spiceReference
        : [];
    const closedFormRows = (report.sections && Array.isArray(report.sections.closedFormDatasheet))
        ? report.sections.closedFormDatasheet
        : [];
    const skippedRows = Array.isArray(report.skipped) ? report.skipped : [];

    const renderMetrics = (metrics) => {
        if (!metrics || typeof metrics !== 'object') return '&mdash;';
        const keys = Object.keys(metrics).sort();
        if (keys.length === 0) return '&mdash;';
        return keys
            .map((k) => `<code>${escapeHtml(k)}=${escapeHtml(metrics[k])}</code>`)
            .join(' ');
    };

    const renderSectionTable = (sectionTitle, sectionId, rows) => {
        const body = rows.length === 0
            ? '<tr><td colspan="5" class="empty">No checks executed in this section.</td></tr>'
            : rows.map((row) => {
                const statusClass = row.passed ? 'badge-pass' : 'badge-fail';
                const statusText = row.passed ? 'PASS' : 'FAIL';
                const detail = row.error ? row.error : row.message;
                return [
                    '<tr>',
                    `<td><code>${escapeHtml(row.id)}</code></td>`,
                    `<td>${escapeHtml(row.name)}</td>`,
                    `<td><span class="badge ${statusClass}">${statusText}</span></td>`,
                    `<td>${escapeHtml(detail)}</td>`,
                    `<td>${renderMetrics(row.metrics)}</td>`,
                    '</tr>'
                ].join('');
            }).join('\n');

        return [
            `<section id="${escapeHtml(sectionId)}" data-section="${escapeHtml(sectionId)}">`,
            `<h2>${escapeHtml(sectionTitle)} (${rows.length})</h2>`,
            '<table>',
            '<thead><tr><th>ID</th><th>Suite</th><th>Status</th><th>Details</th><th>Metrics</th></tr></thead>',
            `<tbody>\n${body}\n</tbody>`,
            '</table>',
            '</section>'
        ].join('\n');
    };

    const skippedHtml = skippedRows.length === 0
        ? ''
        : [
            '<section id="skipped-suites" data-section="skipped">',
            `<h2>Skipped by Tier (${skippedRows.length})</h2>`,
            '<ul>',
            ...skippedRows.map(
                (s) => `<li><code>${escapeHtml(s.id)}</code> (${escapeHtml(s.kind)}, tier=${escapeHtml(s.tier)}) &mdash; ${escapeHtml(s.reason)}</li>`
            ),
            '</ul>',
            '</section>'
        ].join('\n');

    const generatedLine = report.generatedAt
        ? `<p class="meta">Generated: ${escapeHtml(report.generatedAt)}</p>`
        : '';

    return [
        '<!DOCTYPE html>',
        '<html lang="en">',
        '<head>',
        '<meta charset="utf-8">',
        `<title>Parity Tier Report: ${tierLabel}</title>`,
        '<style>',
        'body{font-family:system-ui,-apple-system,sans-serif;margin:2rem;color:#111827;background:#ffffff;line-height:1.45;}',
        'h1,h2{margin:0 0 0.75rem 0;}',
        'section{margin-top:1.75rem;}',
        '.meta{color:#4b5563;font-size:0.9rem;}',
        '.summary{display:flex;gap:1.25rem;flex-wrap:wrap;margin:1rem 0;padding:0.75rem 1rem;background:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;}',
        '.badge{display:inline-block;padding:0.15rem 0.55rem;border-radius:4px;font-weight:600;font-size:0.8rem;}',
        '.badge-pass{background:#dcfce7;color:#166534;}',
        '.badge-fail{background:#fee2e2;color:#991b1b;}',
        'table{width:100%;border-collapse:collapse;font-size:0.9rem;}',
        'th,td{text-align:left;padding:0.5rem 0.65rem;border-bottom:1px solid #e5e7eb;vertical-align:top;}',
        'th{background:#f3f4f6;font-weight:600;}',
        '.empty{color:#6b7280;font-style:italic;}',
        'code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:0.85em;}',
        '</style>',
        '</head>',
        '<body>',
        `<header><h1>Parity Verification Report &mdash; Tier: <code>${tierLabel}</code> <span class="badge ${overallClass}">${overallLabel}</span></h1>${generatedLine}</header>`,
        `<div class="summary"><span>Total: <strong>${escapeHtml(summary.total)}</strong></span><span>Passed: <strong>${escapeHtml(summary.passed)}</strong></span><span>Failed: <strong>${escapeHtml(summary.failed)}</strong></span><span>Skipped: <strong>${escapeHtml(summary.skipped)}</strong></span></div>`,
        renderSectionTable('SPICE-Reference Parity Checks', PARITY_CHECK_KINDS.SPICE_REFERENCE, spiceRows),
        renderSectionTable('Closed-Form & Datasheet Checks', PARITY_CHECK_KINDS.CLOSED_FORM_DATASHEET, closedFormRows),
        skippedHtml,
        '</body>',
        '</html>'
    ].filter(Boolean).join('\n');
}

/**
 * Normalize a trace frame into `{ t: number, values: Record<string, number> }`.
 * Supports `{ t, values }`, `{ time, values }`, or scalar `{ t, v }`.
 * @param {object} frame
 * @param {number} index
 * @param {string} label
 */
function normalizeFrame(frame, index, label) {
    if (!frame || typeof frame !== 'object' || Array.isArray(frame)) {
        throw new TypeError(`${label}[${index}] must be an object.`);
    }
    const t = typeof frame.t === 'number' ? frame.t : frame.time;
    if (typeof t !== 'number' || !Number.isFinite(t)) {
        throw new TypeError(`${label}[${index}] must have a finite numeric timestamp "t" or "time".`);
    }
    if (frame.values && typeof frame.values === 'object' && !Array.isArray(frame.values)) {
        return { t, values: frame.values };
    }
    if (typeof frame.v === 'number') {
        return { t, values: { v: frame.v } };
    }
    throw new TypeError(`${label}[${index}] must have a "values" object or numeric "v" field.`);
}

/**
 * Ensure trace timestamps are strictly or non-strictly monotonically non-decreasing.
 * @param {Array<{ t: number, values: Record<string, number> }>} frames
 * @param {string} label
 */
function assertMonotonicTimestamps(frames, label) {
    for (let i = 1; i < frames.length; i += 1) {
        if (frames[i].t < frames[i - 1].t) {
            throw new RangeError(
                `${label} timestamps must be monotonically non-decreasing (${frames[i].t} < ${frames[i - 1].t} at index ${i}).`
            );
        }
    }
}

/**
 * Sample a normalized batch trace at timestamp `t` using exact match or linear interpolation.
 * @param {Array<{ t: number, values: Record<string, number> }>} batchFrames
 * @param {number} t
 * @param {string} signal
 * @param {boolean} allowInterpolate
 * @returns {{ ok: boolean, value?: number, reason?: string }}
 */
function sampleBatchSignal(batchFrames, t, signal, allowInterpolate) {
    const first = batchFrames[0];
    const last = batchFrames[batchFrames.length - 1];
    const eps = 1e-15;

    if (t < first.t - eps || t > last.t + eps) {
        return {
            ok: false,
            reason: `Live timestamp t=${t} is outside batch trace range [${first.t}, ${last.t}].`
        };
    }

    // Binary search for bracketing interval
    let lo = 0;
    let hi = batchFrames.length - 1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const tm = batchFrames[mid].t;
        if (Math.abs(tm - t) <= eps) {
            const val = batchFrames[mid].values[signal];
            if (typeof val !== 'number' || !Number.isFinite(val)) {
                return { ok: false, reason: `Batch trace missing finite signal "${signal}" at t=${tm}.` };
            }
            return { ok: true, value: val };
        }
        if (tm < t) lo = mid + 1;
        else hi = mid - 1;
    }

    if (!allowInterpolate) {
        return { ok: false, reason: `No exact batch timestamp matching live t=${t} (interpolation disabled).` };
    }

    const leftIdx = Math.max(0, hi);
    const rightIdx = Math.min(batchFrames.length - 1, lo);
    const f0 = batchFrames[leftIdx];
    const f1 = batchFrames[rightIdx];
    const v0 = f0.values[signal];
    const v1 = f1.values[signal];
    if (typeof v0 !== 'number' || !Number.isFinite(v0) || typeof v1 !== 'number' || !Number.isFinite(v1)) {
        return { ok: false, reason: `Batch trace missing finite signal "${signal}" around t=${t}.` };
    }
    const dt = f1.t - f0.t;
    if (dt <= 0) return { ok: true, value: v0 };
    const alpha = (t - f0.t) / dt;
    return { ok: true, value: v0 + alpha * (v1 - v0) };
}

/**
 * Verify that live-engine transient frames match batch transient results
 * within combined absolute and relative tolerances:
 *   |live - batch| <= absTol + relTol * max(|live|, |batch|)
 *
 * @param {Array<{ t?: number, time?: number, values?: Record<string, number>, v?: number }>} liveTrace
 * @param {Array<{ t?: number, time?: number, values?: Record<string, number>, v?: number }>} batchTrace
 * @param {{ absTol?: number, relTol?: number, signals?: string[], interpolate?: boolean }} [options]
 */
export function compareLiveVsBatchFrames(liveTrace, batchTrace, options = {}) {
    const absTol = options && typeof options.absTol === 'number' ? options.absTol : 1e-3;
    const relTol = options && typeof options.relTol === 'number' ? options.relTol : 1e-2;
    const allowInterpolate = options && options.interpolate !== undefined ? Boolean(options.interpolate) : true;

    if (!Number.isFinite(absTol) || absTol < 0) {
        throw new RangeError(`absTol must be a non-negative finite number (got ${absTol}).`);
    }
    if (!Number.isFinite(relTol) || relTol < 0) {
        throw new RangeError(`relTol must be a non-negative finite number (got ${relTol}).`);
    }

    if (!Array.isArray(liveTrace) || !Array.isArray(batchTrace)) {
        throw new TypeError('liveTrace and batchTrace must be arrays of transient frames.');
    }

    if (liveTrace.length === 0 || batchTrace.length === 0) {
        return {
            passed: false,
            absTol,
            relTol,
            frameCount: liveTrace.length,
            signalCount: 0,
            maxAbsError: 0,
            maxRelError: 0,
            worstPoint: null,
            firstFailure: null,
            failingTimestamp: null,
            failureCount: 0,
            perSignal: {},
            reason: 'Live or batch trace is empty.'
        };
    }

    const liveFrames = liveTrace.map((f, i) => normalizeFrame(f, i, 'liveTrace'));
    const batchFrames = batchTrace.map((f, i) => normalizeFrame(f, i, 'batchTrace'));
    assertMonotonicTimestamps(liveFrames, 'liveTrace');
    assertMonotonicTimestamps(batchFrames, 'batchTrace');

    // Determine signal set to compare
    let signalNames;
    if (options && Array.isArray(options.signals) && options.signals.length > 0) {
        signalNames = [...options.signals];
    } else {
        const keySet = new Set();
        for (const frame of liveFrames) {
            for (const k of Object.keys(frame.values)) keySet.add(k);
        }
        signalNames = Array.from(keySet).sort();
    }

    if (signalNames.length === 0) {
        return {
            passed: false,
            absTol,
            relTol,
            frameCount: liveFrames.length,
            signalCount: 0,
            maxAbsError: 0,
            maxRelError: 0,
            worstPoint: null,
            firstFailure: null,
            failingTimestamp: null,
            failureCount: 0,
            perSignal: {},
            reason: 'No signals found to compare.'
        };
    }

    let maxAbsError = 0;
    let maxRelError = 0;
    let worstRatio = -1;
    let worstPoint = null;
    let firstFailure = null;
    let failureCount = 0;

    const perSignal = {};
    for (const sig of signalNames) {
        perSignal[sig] = {
            passed: true,
            maxAbsError: 0,
            maxRelError: 0,
            firstFailure: null
        };
    }

    for (let i = 0; i < liveFrames.length; i += 1) {
        const frame = liveFrames[i];
        const t = frame.t;

        for (const sig of signalNames) {
            const liveVal = frame.values[sig];
            const sigStats = perSignal[sig];

            if (typeof liveVal !== 'number' || !Number.isFinite(liveVal)) {
                const failure = {
                    t,
                    signal: sig,
                    live: liveVal,
                    batch: null,
                    absError: Infinity,
                    relError: Infinity,
                    allowedError: absTol,
                    reason: `Live signal "${sig}" is non-finite at t=${t}.`
                };
                sigStats.passed = false;
                if (!sigStats.firstFailure) sigStats.firstFailure = failure;
                if (!firstFailure) firstFailure = failure;
                failureCount += 1;
                continue;
            }

            const sampled = sampleBatchSignal(batchFrames, t, sig, allowInterpolate);
            if (!sampled.ok) {
                const failure = {
                    t,
                    signal: sig,
                    live: liveVal,
                    batch: null,
                    absError: Infinity,
                    relError: Infinity,
                    allowedError: absTol,
                    reason: sampled.reason
                };
                sigStats.passed = false;
                if (!sigStats.firstFailure) sigStats.firstFailure = failure;
                if (!firstFailure) firstFailure = failure;
                failureCount += 1;
                continue;
            }

            const batchVal = sampled.value;
            const absError = Math.abs(liveVal - batchVal);
            const scale = Math.max(Math.abs(liveVal), Math.abs(batchVal));
            const relError = scale > 0 ? absError / scale : 0;
            const allowedError = absTol + relTol * scale;

            if (absError > maxAbsError) maxAbsError = absError;
            if (relError > maxRelError) maxRelError = relError;
            if (absError > sigStats.maxAbsError) sigStats.maxAbsError = absError;
            if (relError > sigStats.maxRelError) sigStats.maxRelError = relError;

            const ratio = allowedError > 0 ? absError / allowedError : (absError > 0 ? Infinity : 0);
            if (ratio > worstRatio) {
                worstRatio = ratio;
                worstPoint = { t, signal: sig, live: liveVal, batch: batchVal, absError, relError, allowedError };
            }

            if (absError > allowedError) {
                const failure = {
                    t,
                    signal: sig,
                    live: liveVal,
                    batch: batchVal,
                    absError,
                    relError,
                    allowedError,
                    reason: `Exceeded tolerance at t=${t} on signal "${sig}" (absError=${absError}, relError=${relError}, allowed=${allowedError}).`
                };
                sigStats.passed = false;
                if (!sigStats.firstFailure) sigStats.firstFailure = failure;
                if (!firstFailure) firstFailure = failure;
                failureCount += 1;
            }
        }
    }

    const passed = failureCount === 0;
    return {
        passed,
        absTol,
        relTol,
        frameCount: liveFrames.length,
        signalCount: signalNames.length,
        maxAbsError,
        maxRelError,
        worstPoint,
        firstFailure,
        failingTimestamp: firstFailure ? firstFailure.t : null,
        failureCount,
        perSignal,
        reason: passed ? 'ok' : firstFailure.reason
    };
}
