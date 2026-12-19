import test from 'node:test';
import assert from 'node:assert/strict';

import {
    PROVENANCE_STATUS,
    PROVENANCE_STATUS_VALUES,
    CATALOG_MODEL_PROVENANCE,
    getProvenanceBadge,
    getCatalogModelProvenance,
    listCatalogModelProvenance,
    validateModelProvenance,
    compareCandidateModels
} from '../scripts/lib/model-provenance.mjs';

import {
    PARITY_TIERS,
    PARITY_CHECK_KINDS,
    escapeHtml,
    runParityTier,
    runParityTierAsync,
    renderParityTierHtml,
    compareLiveVsBatchFrames
} from '../scripts/lib/parity-tiers.mjs';

// ============================================================================
// MODEL-PROVENANCE-CMP tests
// ============================================================================

test('CATALOG_MODEL_PROVENANCE includes required representative parts and validates cleanly', () => {
    const requiredParts = [
        '2N2222',
        '2N3904',
        '1N4148',
        'IRF540N',
        'BS170',
        'LM358',
        'TL072',
        'MCP23017',
        'SHT3x'
    ];

    for (const partId of requiredParts) {
        const entry = CATALOG_MODEL_PROVENANCE[partId];
        assert.ok(entry, `Expected ${partId} in CATALOG_MODEL_PROVENANCE`);
        const validation = validateModelProvenance(entry);
        assert.equal(validation.ok, true, `Expected ${partId} to validate: ${validation.errors.join('; ')}`);
        assert.equal(validation.normalized.partId, partId);
        assert.ok(PROVENANCE_STATUS_VALUES.includes(entry.status));
    }

    // Case-insensitive lookup and filtering
    assert.equal(getCatalogModelProvenance('irf540n')?.partId, 'IRF540N');
    assert.equal(getCatalogModelProvenance('unknown-part'), null);

    const opamps = listCatalogModelProvenance({ category: 'opamp' });
    assert.deepEqual(opamps.map((p) => p.partId).sort(), ['LM358', 'TL072']);

    const corrected = listCatalogModelProvenance({ status: PROVENANCE_STATUS.DATASHEET_CORRECTED });
    assert.ok(corrected.length >= 2);
    for (const entry of corrected) {
        assert.ok(entry.corrections.length > 0);
    }

    // Badges
    assert.equal(getProvenanceBadge(PROVENANCE_STATUS.VERIFIED).tone, 'success');
    assert.equal(getProvenanceBadge(PROVENANCE_STATUS.DATASHEET_CORRECTED).tone, 'info');
    assert.equal(getProvenanceBadge(PROVENANCE_STATUS.UNVERIFIED).tone, 'warning');
    assert.equal(getProvenanceBadge('bogus').tone, 'neutral');
});

test('validateModelProvenance enforces status, datasheet, correction, and spec rules', () => {
    // Non-object rejected
    assert.equal(validateModelProvenance(null).ok, false);
    assert.equal(validateModelProvenance([]).ok, false);

    // Unverified entry is valid with warnings when datasheet/manufacturer omitted
    const unverified = validateModelProvenance({
        partId: 'CUSTOM-1',
        category: 'bjt',
        status: PROVENANCE_STATUS.UNVERIFIED,
        specs: { beta: 120, vceMaxV: 30 }
    });
    assert.equal(unverified.ok, true);
    assert.ok(unverified.warnings.length >= 1);

    // Verified without datasheetRef or manufacturer fails
    const missingRef = validateModelProvenance({
        partId: 'BAD-VERIFIED',
        category: 'diode',
        status: PROVENANCE_STATUS.VERIFIED,
        specs: { vfV: 0.7 }
    });
    assert.equal(missingRef.ok, false);
    assert.ok(missingRef.errors.some((e) => e.includes('manufacturer')));
    assert.ok(missingRef.errors.some((e) => e.includes('datasheetRef')));

    // Datasheet-corrected without corrections fails
    const missingCorrections = validateModelProvenance({
        partId: 'BAD-CORRECTED',
        category: 'mosfet',
        manufacturer: 'Acme Semi',
        status: PROVENANCE_STATUS.DATASHEET_CORRECTED,
        datasheetRef: 'DS-100',
        specs: { rdsOnOhm: 0.05 }
    });
    assert.equal(missingCorrections.ok, false);
    assert.ok(missingCorrections.errors.some((e) => e.includes('corrections')));

    // Invalid spec values (negative/NaN/zero for positive-only) fail
    const badSpecs = validateModelProvenance({
        partId: 'BAD-SPECS',
        category: 'opamp',
        status: PROVENANCE_STATUS.UNVERIFIED,
        specs: { gbwHz: -100, slewRateVus: 0, rdsOnOhm: -1, vfV: Number.NaN }
    });
    assert.equal(badSpecs.ok, false);
    assert.equal(badSpecs.errors.length, 4);
});

test('compareCandidateModels compares 2 BJTs and 2 op-amps with overlaid curves', () => {
    // 2 BJTs
    const bjtCmp = compareCandidateModels(['2N2222', '2N3904'], { sweep: { steps: 13 } });
    assert.equal(bjtCmp.candidateCount, 2);
    assert.equal(bjtCmp.curveMeta.kind, 'iv-bjt');
    assert.equal(bjtCmp.curves.length, 2);
    assert.equal(bjtCmp.curves[0].points.length, 13);
    assert.equal(bjtCmp.curves[1].points.length, 13);

    // 2N3904 has higher beta (180 vs 150), so at Vce=12V its Ic should exceed 2N2222
    const ic2222 = bjtCmp.curves[0].points.at(-1).y;
    const ic3904 = bjtCmp.curves[1].points.at(-1).y;
    assert.ok(ic3904 > ic2222, `Expected 2N3904 Ic (${ic3904}) > 2N2222 Ic (${ic2222})`);

    const betaRow = bjtCmp.specTable.find((r) => r.key === 'beta');
    assert.ok(betaRow);
    assert.equal(betaRow.min, 150);
    assert.equal(betaRow.max, 180);
    assert.equal(betaRow.delta, 30);

    // 2 Op-Amps (log-frequency open-loop gain comparison)
    const opampCmp = compareCandidateModels(['LM358', 'TL072']);
    assert.equal(opampCmp.curveMeta.kind, 'transfer-opamp');
    assert.equal(opampCmp.curveMeta.scale, 'log');
    assert.equal(opampCmp.curves.length, 2);

    // At high frequency (1 MHz+), TL072 (3 MHz GBW) has higher gain than LM358 (1 MHz GBW)
    const lm358End = opampCmp.curves[0].points.at(-1).y;
    const tl072End = opampCmp.curves[1].points.at(-1).y;
    assert.ok(tl072End > lm358End, `Expected TL072 gain (${tl072End} dB) > LM358 (${lm358End} dB)`);

    const srRow = opampCmp.specTable.find((r) => r.key === 'slewRateVus');
    assert.ok(srRow);
    assert.equal(srRow.min, 0.3);
    assert.equal(srRow.max, 13);
});

test('compareCandidateModels supports 3 candidates, MOSFETs, diodes, and rejects invalid counts', () => {
    // 3-candidate BJT comparison with inline custom model
    const customBjt = {
        partId: 'BC547B',
        name: 'BC547B High-Gain NPN BJT',
        category: 'bjt',
        manufacturer: 'ON Semiconductor',
        status: PROVENANCE_STATUS.VERIFIED,
        datasheetRef: { documentId: 'BC547-D', revision: 'Rev. 6' },
        specs: { beta: 290, vceMaxV: 45, idMaxA: 0.1, vfV: 0.66, gbwHz: 300e6 }
    };
    const threeWay = compareCandidateModels(['2N2222', '2N3904', customBjt], { sweep: { steps: 11 } });
    assert.equal(threeWay.candidateCount, 3);
    assert.equal(threeWay.curves.length, 3);
    assert.equal(threeWay.curves[2].partId, 'BC547B');
    assert.ok(threeWay.curves[2].points.at(-1).y > threeWay.curves[1].points.at(-1).y);

    // MOSFET transfer comparison (IRF540N vs BS170)
    const mosCmp = compareCandidateModels(['IRF540N', 'BS170']);
    assert.equal(mosCmp.curveMeta.kind, 'iv-mosfet');
    // At Vgs = 0V, both Id = 0; at Vgs = 10V, IRF540N carries far more current than BS170
    assert.equal(mosCmp.curves[0].points[0].y, 0);
    assert.equal(mosCmp.curves[1].points[0].y, 0);
    assert.ok(mosCmp.curves[0].points.at(-1).y > mosCmp.curves[1].points.at(-1).y);

    // Diode comparison (1N4148 vs inline Schottky)
    const schottky = {
        partId: '1N5819',
        category: 'diode',
        status: PROVENANCE_STATUS.UNVERIFIED,
        specs: { vfV: 0.35, idMaxA: 1.0, vceMaxV: 40 }
    };
    const diodeCmp = compareCandidateModels(['1N4148', schottky], { sweep: { xMin: 0, xMax: 0.8, steps: 9 } });
    assert.equal(diodeCmp.curveMeta.kind, 'iv-diode');
    // At V=0.4V (index 4), Schottky conducts significantly more than 1N4148
    assert.ok(diodeCmp.curves[1].points[4].y > diodeCmp.curves[0].points[4].y);

    // Invalid counts and unknown parts throw
    assert.throws(() => compareCandidateModels(['2N2222']), RangeError);
    assert.throws(() => compareCandidateModels(['2N2222', '2N3904', 'IRF540N', 'BS170']), RangeError);
    assert.throws(() => compareCandidateModels(['2N2222', 'NON_EXISTENT']), Error);
    assert.throws(() => compareCandidateModels(['2N2222', '2N3904'], { sweep: { xMin: 5, xMax: 2 } }), RangeError);
});

// ============================================================================
// PARITY-TIERS-LIVE tests
// ============================================================================

test('runParityTier separates spice-reference and closed-form-datasheet checks across tiers deterministically', () => {
    const suites = [
        {
            id: 'rc-step-spice',
            name: 'RC Step Transient vs SPICE',
            kind: PARITY_CHECK_KINDS.SPICE_REFERENCE,
            tier: PARITY_TIERS.QUICK,
            run: () => ({ passed: true, maxAbsError: 1.2e-4, maxRelError: 3e-4, message: 'Within 0.03%' })
        },
        {
            id: 'diode-vf-datasheet',
            name: '1N4148 Vf Closed-Form Check',
            kind: PARITY_CHECK_KINDS.CLOSED_FORM_DATASHEET,
            tier: PARITY_TIERS.QUICK,
            run: () => ({ passed: true, metrics: { vfMeasuredV: 0.718, vfSpecV: 0.72 } })
        },
        {
            id: 'rlc-ringing-spice',
            name: 'RLC Underdamped Ringing vs SPICE',
            kind: PARITY_CHECK_KINDS.SPICE_REFERENCE,
            tier: PARITY_TIERS.PRE_RELEASE,
            run: () => ({ passed: true, maxAbsError: 4.5e-4 })
        },
        {
            id: 'mosfet-rdson-datasheet',
            name: 'IRF540N Rds(on) Thermal Sweep',
            kind: PARITY_CHECK_KINDS.CLOSED_FORM_DATASHEET,
            tier: PARITY_TIERS.FULL,
            run: () => ({ passed: false, message: 'Exceeded 5% datasheet band at 125C' })
        }
    ];

    // Quick tier runs only quick suites
    const quick1 = runParityTier(PARITY_TIERS.QUICK, suites, { generatedAt: '2026-12-19T07:00:00Z' });
    const quick2 = runParityTier(PARITY_TIERS.QUICK, suites, { generatedAt: '2026-12-19T07:00:00Z' });
    assert.equal(JSON.stringify(quick1), JSON.stringify(quick2), 'Report JSON must be deterministic');
    assert.equal(quick1.overallPassed, true);
    assert.equal(quick1.summary.total, 2);
    assert.equal(quick1.summary.skipped, 2);
    assert.equal(quick1.sections.spiceReference.length, 1);
    assert.equal(quick1.sections.closedFormDatasheet.length, 1);
    assert.equal(quick1.summary.byKind[PARITY_CHECK_KINDS.SPICE_REFERENCE].passed, 1);
    assert.equal(quick1.summary.byKind[PARITY_CHECK_KINDS.CLOSED_FORM_DATASHEET].passed, 1);

    // Pre-release tier runs quick + pre-release (3 suites)
    const pre = runParityTier(PARITY_TIERS.PRE_RELEASE, suites);
    assert.equal(pre.overallPassed, true);
    assert.equal(pre.summary.total, 3);
    assert.equal(pre.summary.skipped, 1);
    assert.equal(pre.sections.spiceReference.length, 2);
    assert.equal(pre.sections.closedFormDatasheet.length, 1);

    // Full tier runs all 4 suites and reflects the failing full-tier suite
    const full = runParityTier(PARITY_TIERS.FULL, suites);
    assert.equal(full.overallPassed, false);
    assert.equal(full.summary.total, 4);
    assert.equal(full.summary.passed, 3);
    assert.equal(full.summary.failed, 1);
    assert.equal(full.summary.skipped, 0);
    assert.equal(full.summary.byKind[PARITY_CHECK_KINDS.CLOSED_FORM_DATASHEET].failed, 1);

    // Invalid tier / kind throw
    assert.throws(() => runParityTier('nightly', suites), RangeError);
    assert.throws(
        () => runParityTier(PARITY_TIERS.QUICK, [{ id: 'x', kind: 'invalid-kind', passed: true }]),
        RangeError
    );
});

test('runParityTier catches thrown suite errors and runParityTierAsync supports async suites', async () => {
    const syncReport = runParityTier(PARITY_TIERS.QUICK, [
        {
            id: 'boom',
            name: 'Exploding Suite',
            kind: PARITY_CHECK_KINDS.SPICE_REFERENCE,
            run: () => {
                throw new Error('Solver matrix singular');
            }
        }
    ]);
    assert.equal(syncReport.overallPassed, false);
    assert.equal(syncReport.sections.spiceReference[0].passed, false);
    assert.match(syncReport.sections.spiceReference[0].error, /Solver matrix singular/);

    // Sync runner rejects Promise-returning suite with helpful error
    assert.throws(
        () => runParityTier(PARITY_TIERS.QUICK, [
            { id: 'async-one', kind: PARITY_CHECK_KINDS.SPICE_REFERENCE, run: async () => ({ passed: true }) }
        ]),
        /runParityTierAsync/
    );

    const asyncReport = await runParityTierAsync(PARITY_TIERS.QUICK, [
        { id: 'async-one', kind: PARITY_CHECK_KINDS.SPICE_REFERENCE, run: async () => ({ passed: true }) }
    ]);
    assert.equal(asyncReport.overallPassed, true);
    assert.equal(asyncReport.summary.passed, 1);
});

test('renderParityTierHtml renders separated sections and neutralizes XSS payloads', () => {
    const xssPayload = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
    const report = runParityTier(
        PARITY_TIERS.FULL,
        [
            {
                id: 'spice-<id>',
                name: `SPICE Suite ${xssPayload}`,
                kind: PARITY_CHECK_KINDS.SPICE_REFERENCE,
                tier: PARITY_TIERS.QUICK,
                run: () => ({
                    passed: false,
                    message: `" onmouseover="alert(2) ${xssPayload}`,
                    metrics: { note: xssPayload }
                })
            },
            {
                id: 'closed-form-1',
                name: 'Op-Amp GBW Check',
                kind: PARITY_CHECK_KINDS.CLOSED_FORM_DATASHEET,
                tier: PARITY_TIERS.QUICK,
                run: () => ({ passed: true, message: 'OK' })
            }
        ],
        { generatedAt: '2026-12-19T07:30:00Z' }
    );

    const html = renderParityTierHtml(report);
    assert.ok(html.startsWith('<!DOCTYPE html>'));
    assert.ok(html.includes('SPICE-Reference Parity Checks'));
    assert.ok(html.includes('Closed-Form &amp; Datasheet Checks'));
    assert.ok(html.includes('badge-fail'));
    assert.ok(html.includes('badge-pass'));

    // Raw dangerous tags/attributes must never appear unescaped
    assert.equal(html.includes('<script>'), false);
    assert.equal(html.includes('<img src=x'), false);
    assert.equal(html.includes('" onmouseover="'), false);
    // Escaped versions are preserved in output
    assert.ok(html.includes(escapeHtml(xssPayload)));
});

test('compareLiveVsBatchFrames passes matching and interpolated RC traces and catches divergence with exact timestamp', () => {
    // Reference RC charging curve: V(t) = 5 * (1 - exp(-t / tau)), tau = 1ms
    const tau = 1e-3;
    const rcVoltage = (t) => 5 * (1 - Math.exp(-t / tau));

    // Batch trace on fine adaptive-like grid (0..5ms every 0.1ms)
    const batchTrace = [];
    for (let i = 0; i <= 50; i += 1) {
        const t = i * 0.1e-3;
        batchTrace.push({ t, values: { vout: rcVoltage(t), icap: (5 - rcVoltage(t)) / 1000 } });
    }

    // Live trace on coarser timestamps (including mid-interval timestamps to exercise interpolation)
    const livePassTrace = [0, 0.5e-3, 1.125e-3, 2.0e-3, 3.375e-3, 5.0e-3].map((t) => ({
        t,
        values: {
            vout: rcVoltage(t) + 0.002, // 2 mV offset
            icap: (5 - rcVoltage(t)) / 1000
        }
    }));

    const passGate = compareLiveVsBatchFrames(livePassTrace, batchTrace, { absTol: 0.01, relTol: 0.01 });
    assert.equal(passGate.passed, true);
    assert.equal(passGate.failingTimestamp, null);
    assert.equal(passGate.firstFailure, null);
    assert.equal(passGate.frameCount, livePassTrace.length);
    assert.equal(passGate.signalCount, 2);
    assert.ok(passGate.maxAbsError < 0.01);

    // Inject a live-solver divergence at t = 2.0ms
    const liveFailTrace = livePassTrace.map((frame) => (
        frame.t === 2.0e-3
            ? { t: frame.t, values: { ...frame.values, vout: frame.values.vout + 0.45 } }
            : frame
    ));

    const failGate = compareLiveVsBatchFrames(liveFailTrace, batchTrace, { absTol: 0.01, relTol: 0.01 });
    assert.equal(failGate.passed, false);
    assert.equal(failGate.failingTimestamp, 2.0e-3);
    assert.equal(failGate.firstFailure.signal, 'vout');
    assert.ok(failGate.maxAbsError >= 0.44);
    assert.ok(failGate.maxRelError > 0.09);
    assert.equal(failGate.perSignal.vout.passed, false);
    assert.equal(failGate.perSignal.icap.passed, true);
    assert.match(failGate.reason, /Exceeded tolerance/);
});

test('compareLiveVsBatchFrames handles scalar shorthand, empty traces, non-finite values, and invalid inputs', () => {
    // Scalar { t, v } shorthand
    const scalarPass = compareLiveVsBatchFrames(
        [{ t: 0, v: 0 }, { t: 1, v: 2.5 }, { t: 2, v: 5.0 }],
        [{ t: 0, v: 0 }, { t: 1, v: 2.501 }, { t: 2, v: 4.999 }],
        { absTol: 0.005, relTol: 0.001 }
    );
    assert.equal(scalarPass.passed, true);

    // Non-finite live sample fails at that timestamp
    const nanFail = compareLiveVsBatchFrames(
        [{ t: 0, v: 0 }, { t: 1, v: Number.NaN }],
        [{ t: 0, v: 0 }, { t: 1, v: 1.0 }],
        { absTol: 0.01, relTol: 0.01 }
    );
    assert.equal(nanFail.passed, false);
    assert.equal(nanFail.failingTimestamp, 1);

    // Empty trace fails cleanly
    const emptyRes = compareLiveVsBatchFrames([], [{ t: 0, v: 0 }]);
    assert.equal(emptyRes.passed, false);

    // Out-of-range live timestamp fails at that timestamp
    const oobRes = compareLiveVsBatchFrames(
        [{ t: 0, v: 0 }, { t: 3, v: 5 }],
        [{ t: 0, v: 0 }, { t: 2, v: 5 }]
    );
    assert.equal(oobRes.passed, false);
    assert.equal(oobRes.failingTimestamp, 3);

    // Non-monotonic timestamps throw RangeError
    assert.throws(
        () => compareLiveVsBatchFrames([{ t: 2, v: 0 }, { t: 1, v: 0 }], [{ t: 0, v: 0 }, { t: 2, v: 0 }]),
        RangeError
    );
});
