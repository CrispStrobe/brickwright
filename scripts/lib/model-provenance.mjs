/**
 * Component model provenance registry, validator, and side-by-side candidate
 * comparator (`MODEL-PROVENANCE-CMP`).
 *
 * Zero-dependency, browser- and Node-safe ESM module.
 *
 * Exports:
 *   - PROVENANCE_STATUS
 *   - PROVENANCE_STATUS_VALUES
 *   - SPEC_METADATA
 *   - CATALOG_MODEL_PROVENANCE
 *   - getProvenanceBadge(status)
 *   - getCatalogModelProvenance(partId)
 *   - listCatalogModelProvenance(filter?)
 *   - validateModelProvenance(entry)
 *   - compareCandidateModels(models, options?)
 */

export const PROVENANCE_STATUS = Object.freeze({
    VERIFIED: 'verified',
    DATASHEET_CORRECTED: 'datasheet-corrected',
    UNVERIFIED: 'unverified'
});

export const PROVENANCE_STATUS_VALUES = Object.freeze(Object.values(PROVENANCE_STATUS));

const VALID_STATUS_SET = new Set(PROVENANCE_STATUS_VALUES);

const PROVENANCE_BADGES = Object.freeze({
    [PROVENANCE_STATUS.VERIFIED]: Object.freeze({
        status: PROVENANCE_STATUS.VERIFIED,
        label: 'Verified',
        tone: 'success',
        description: 'Model parameters verified directly against manufacturer datasheet.'
    }),
    [PROVENANCE_STATUS.DATASHEET_CORRECTED]: Object.freeze({
        status: PROVENANCE_STATUS.DATASHEET_CORRECTED,
        label: 'Datasheet-corrected',
        tone: 'info',
        description: 'Baseline model adjusted to match key manufacturer datasheet specifications.'
    }),
    [PROVENANCE_STATUS.UNVERIFIED]: Object.freeze({
        status: PROVENANCE_STATUS.UNVERIFIED,
        label: 'Unverified',
        tone: 'warning',
        description: 'Behavioral or nominal model not yet cross-checked against a datasheet.'
    })
});

export const SPEC_METADATA = Object.freeze({
    gbwHz: Object.freeze({ key: 'gbwHz', label: 'Gain-Bandwidth Product', unit: 'Hz', positiveOnly: true }),
    slewRateVus: Object.freeze({ key: 'slewRateVus', label: 'Slew Rate', unit: 'V/us', positiveOnly: true }),
    rdsOnOhm: Object.freeze({ key: 'rdsOnOhm', label: 'On-Resistance Rds(on)', unit: 'ohm', nonNegative: true }),
    vthV: Object.freeze({ key: 'vthV', label: 'Threshold Voltage Vth', unit: 'V', finiteOnly: true }),
    vfV: Object.freeze({ key: 'vfV', label: 'Forward Voltage Vf', unit: 'V', nonNegative: true }),
    beta: Object.freeze({ key: 'beta', label: 'DC Current Gain hFE', unit: 'A/A', positiveOnly: true }),
    vceMaxV: Object.freeze({ key: 'vceMaxV', label: 'Max Voltage Rating', unit: 'V', positiveOnly: true }),
    idMaxA: Object.freeze({ key: 'idMaxA', label: 'Max Current Rating', unit: 'A', positiveOnly: true })
});

const KNOWN_SPEC_KEYS = Object.freeze(Object.keys(SPEC_METADATA));

const VALID_CATEGORIES = new Set([
    'bjt',
    'mosfet',
    'diode',
    'opamp',
    'digital-ic',
    'sensor',
    'passive',
    'other'
]);

/**
 * Deep-freeze plain objects and arrays so catalog entries cannot be mutated.
 * @template T
 * @param {T} value
 * @returns {T}
 */
function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
        Object.freeze(value);
        for (const prop of Object.values(value)) {
            deepFreeze(prop);
        }
    }
    return value;
}

/**
 * Representative datasheet provenance catalog for common lab components.
 */
export const CATALOG_MODEL_PROVENANCE = deepFreeze({
    '2N2222': {
        partId: '2N2222',
        name: '2N2222 NPN General-Purpose BJT',
        category: 'bjt',
        manufacturer: 'ON Semiconductor',
        status: PROVENANCE_STATUS.VERIFIED,
        datasheetRef: {
            documentId: 'P2N2222A-D',
            revision: 'Rev. 3',
            date: '2013-07'
        },
        specs: {
            beta: 150,
            vceMaxV: 40,
            idMaxA: 0.8,
            vfV: 0.7,
            gbwHz: 300e6
        },
        corrections: []
    },
    '2N3904': {
        partId: '2N3904',
        name: '2N3904 NPN Small-Signal BJT',
        category: 'bjt',
        manufacturer: 'ON Semiconductor',
        status: PROVENANCE_STATUS.VERIFIED,
        datasheetRef: {
            documentId: '2N3903-D',
            revision: 'Rev. 8',
            date: '2012-12'
        },
        specs: {
            beta: 180,
            vceMaxV: 40,
            idMaxA: 0.2,
            vfV: 0.68,
            gbwHz: 300e6
        },
        corrections: []
    },
    '1N4148': {
        partId: '1N4148',
        name: '1N4148 High-Speed Switching Diode',
        category: 'diode',
        manufacturer: 'Vishay',
        status: PROVENANCE_STATUS.VERIFIED,
        datasheetRef: {
            documentId: '81857',
            revision: 'Rev. 1.4',
            date: '2022-03'
        },
        specs: {
            vfV: 0.72,
            vceMaxV: 100,
            idMaxA: 0.3
        },
        corrections: []
    },
    IRF540N: {
        partId: 'IRF540N',
        name: 'IRF540N N-Channel Power MOSFET',
        category: 'mosfet',
        manufacturer: 'Infineon',
        status: PROVENANCE_STATUS.DATASHEET_CORRECTED,
        datasheetRef: {
            documentId: 'PD-91314B',
            revision: 'Rev. B',
            date: '2001-03'
        },
        specs: {
            rdsOnOhm: 0.044,
            vthV: 3.0,
            vceMaxV: 100,
            idMaxA: 33
        },
        corrections: [
            {
                parameter: 'rdsOnOhm',
                original: 0.077,
                corrected: 0.044,
                reason: 'Calibrated channel transconductance and drain resistance to 44 mOhm typical at Vgs=10V.'
            }
        ]
    },
    BS170: {
        partId: 'BS170',
        name: 'BS170 N-Channel Small-Signal MOSFET',
        category: 'mosfet',
        manufacturer: 'ON Semiconductor',
        status: PROVENANCE_STATUS.VERIFIED,
        datasheetRef: {
            documentId: 'BS170-D',
            revision: 'Rev. 2',
            date: '2013-02'
        },
        specs: {
            rdsOnOhm: 1.2,
            vthV: 2.1,
            vceMaxV: 60,
            idMaxA: 0.5
        },
        corrections: []
    },
    LM358: {
        partId: 'LM358',
        name: 'LM358 Dual Operational Amplifier',
        category: 'opamp',
        manufacturer: 'Texas Instruments',
        status: PROVENANCE_STATUS.DATASHEET_CORRECTED,
        datasheetRef: {
            documentId: 'SLOS068X',
            revision: 'Rev. X',
            date: '2023-05'
        },
        specs: {
            gbwHz: 1.0e6,
            slewRateVus: 0.3,
            vceMaxV: 32,
            idMaxA: 0.04
        },
        corrections: [
            {
                parameter: 'slewRateVus',
                original: 1.0,
                corrected: 0.3,
                reason: 'Clamped dominant-pole slew rate to 0.3 V/us typical per LM358 electrical characteristics.'
            }
        ]
    },
    TL072: {
        partId: 'TL072',
        name: 'TL072 Low-Noise JFET-Input Dual Op-Amp',
        category: 'opamp',
        manufacturer: 'Texas Instruments',
        status: PROVENANCE_STATUS.VERIFIED,
        datasheetRef: {
            documentId: 'SLOS080T',
            revision: 'Rev. T',
            date: '2021-11'
        },
        specs: {
            gbwHz: 3.0e6,
            slewRateVus: 13,
            vceMaxV: 36,
            idMaxA: 0.04
        },
        corrections: []
    },
    MCP23017: {
        partId: 'MCP23017',
        name: 'MCP23017 16-Bit I2C I/O Expander',
        category: 'digital-ic',
        manufacturer: 'Microchip',
        status: PROVENANCE_STATUS.VERIFIED,
        datasheetRef: {
            documentId: 'DS20001952C',
            revision: 'Rev. C',
            date: '2016-07'
        },
        specs: {
            vthV: 1.6,
            vceMaxV: 5.5,
            idMaxA: 0.125
        },
        corrections: []
    },
    SHT3x: {
        partId: 'SHT3x',
        name: 'SHT3x Digital Humidity and Temperature Sensor',
        category: 'sensor',
        manufacturer: 'Sensirion',
        status: PROVENANCE_STATUS.UNVERIFIED,
        datasheetRef: {
            documentId: 'SHT3x-DIS',
            revision: 'V7',
            date: '2022-08'
        },
        specs: {
            vceMaxV: 5.5,
            idMaxA: 0.0015
        },
        corrections: []
    }
});

/**
 * Return badge display metadata for a provenance status.
 * @param {string} status
 */
export function getProvenanceBadge(status) {
    return PROVENANCE_BADGES[status] || Object.freeze({
        status: String(status || 'unknown'),
        label: 'Unknown',
        tone: 'neutral',
        description: 'Unknown provenance status.'
    });
}

/**
 * Look up a catalog entry by part ID (case-insensitive fallback).
 * @param {string} partId
 */
export function getCatalogModelProvenance(partId) {
    if (typeof partId !== 'string' || !partId.trim()) return null;
    const key = partId.trim();
    if (Object.prototype.hasOwnProperty.call(CATALOG_MODEL_PROVENANCE, key)) {
        return CATALOG_MODEL_PROVENANCE[key];
    }
    const lower = key.toLowerCase();
    for (const [k, entry] of Object.entries(CATALOG_MODEL_PROVENANCE)) {
        if (k.toLowerCase() === lower) return entry;
    }
    return null;
}

/**
 * List catalog provenance entries with optional category/status filtering.
 * @param {{ category?: string, status?: string }} [filter]
 */
export function listCatalogModelProvenance(filter = {}) {
    const entries = Object.values(CATALOG_MODEL_PROVENANCE);
    return entries.filter((entry) => {
        if (filter.category && entry.category !== filter.category) return false;
        if (filter.status && entry.status !== filter.status) return false;
        return true;
    });
}

/**
 * Validate a component model provenance entry.
 *
 * @param {unknown} entry
 * @returns {{ ok: boolean, errors: string[], warnings: string[], normalized: object | null }}
 */
export function validateModelProvenance(entry) {
    const errors = [];
    const warnings = [];

    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return {
            ok: false,
            errors: ['Provenance entry must be a plain object.'],
            warnings,
            normalized: null
        };
    }

    const partId = typeof entry.partId === 'string' ? entry.partId.trim() : '';
    if (!partId) {
        errors.push('partId must be a non-empty string.');
    }

    const category = typeof entry.category === 'string' ? entry.category.trim().toLowerCase() : '';
    if (!category) {
        errors.push('category must be a non-empty string.');
    } else if (!VALID_CATEGORIES.has(category)) {
        warnings.push(`Unknown category "${category}"; expected one of ${Array.from(VALID_CATEGORIES).join(', ')}.`);
    }

    const status = entry.status;
    if (typeof status !== 'string' || !VALID_STATUS_SET.has(status)) {
        errors.push(`status must be one of: ${PROVENANCE_STATUS_VALUES.join(', ')}.`);
    }

    const manufacturer = typeof entry.manufacturer === 'string' ? entry.manufacturer.trim() : '';
    if (!manufacturer) {
        if (status === PROVENANCE_STATUS.VERIFIED || status === PROVENANCE_STATUS.DATASHEET_CORRECTED) {
            errors.push(`manufacturer is required when status is "${status}".`);
        } else {
            warnings.push('manufacturer is missing.');
        }
    }

    // Datasheet reference validation
    let normalizedDatasheetRef = null;
    if (typeof entry.datasheetRef === 'string') {
        const trimmed = entry.datasheetRef.trim();
        if (trimmed) {
            normalizedDatasheetRef = { documentId: trimmed };
        }
    } else if (entry.datasheetRef && typeof entry.datasheetRef === 'object' && !Array.isArray(entry.datasheetRef)) {
        const docId = typeof entry.datasheetRef.documentId === 'string' ? entry.datasheetRef.documentId.trim() : '';
        if (docId) {
            normalizedDatasheetRef = {
                documentId: docId,
                ...(typeof entry.datasheetRef.revision === 'string' && entry.datasheetRef.revision.trim()
                    ? { revision: entry.datasheetRef.revision.trim() }
                    : {}),
                ...(typeof entry.datasheetRef.date === 'string' && entry.datasheetRef.date.trim()
                    ? { date: entry.datasheetRef.date.trim() }
                    : {}),
                ...(typeof entry.datasheetRef.url === 'string' && entry.datasheetRef.url.trim()
                    ? { url: entry.datasheetRef.url.trim() }
                    : {})
            };
        }
    }

    if (!normalizedDatasheetRef) {
        if (status === PROVENANCE_STATUS.VERIFIED || status === PROVENANCE_STATUS.DATASHEET_CORRECTED) {
            errors.push(`datasheetRef with a non-empty documentId is required when status is "${status}".`);
        } else {
            warnings.push('datasheetRef is missing for unverified model.');
        }
    }

    // Corrections validation
    const rawCorrections = entry.corrections;
    const normalizedCorrections = [];
    if (rawCorrections !== undefined) {
        if (!Array.isArray(rawCorrections)) {
            errors.push('corrections must be an array when provided.');
        } else {
            for (let i = 0; i < rawCorrections.length; i += 1) {
                const item = rawCorrections[i];
                if (typeof item === 'string' && item.trim()) {
                    normalizedCorrections.push({ parameter: 'general', reason: item.trim() });
                } else if (item && typeof item === 'object' && !Array.isArray(item)) {
                    const param = typeof item.parameter === 'string' ? item.parameter.trim() : '';
                    const reason = typeof item.reason === 'string' ? item.reason.trim() : '';
                    if (!param || !reason) {
                        errors.push(`corrections[${i}] must include non-empty parameter and reason.`);
                    } else {
                        normalizedCorrections.push({
                            parameter: param,
                            ...(item.original !== undefined ? { original: item.original } : {}),
                            ...(item.corrected !== undefined ? { corrected: item.corrected } : {}),
                            reason
                        });
                    }
                } else {
                    errors.push(`corrections[${i}] must be a non-empty string or correction object.`);
                }
            }
        }
    }

    if (status === PROVENANCE_STATUS.DATASHEET_CORRECTED && normalizedCorrections.length === 0) {
        errors.push('corrections must contain at least one entry when status is "datasheet-corrected".');
    }

    // Specs validation
    const normalizedSpecs = {};
    if (entry.specs !== undefined) {
        if (!entry.specs || typeof entry.specs !== 'object' || Array.isArray(entry.specs)) {
            errors.push('specs must be a plain object when provided.');
        } else {
            for (const [key, val] of Object.entries(entry.specs)) {
                if (val === undefined || val === null) continue;
                if (typeof val !== 'number' || !Number.isFinite(val)) {
                    errors.push(`specs.${key} must be a finite number.`);
                    continue;
                }
                const meta = SPEC_METADATA[key];
                if (meta) {
                    if (meta.positiveOnly && val <= 0) {
                        errors.push(`specs.${key} must be > 0 (got ${val}).`);
                        continue;
                    }
                    if (meta.nonNegative && val < 0) {
                        errors.push(`specs.${key} must be >= 0 (got ${val}).`);
                        continue;
                    }
                }
                normalizedSpecs[key] = val;
            }
        }
    }

    const ok = errors.length === 0;
    return {
        ok,
        errors,
        warnings,
        normalized: ok
            ? {
                partId,
                name: typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : partId,
                category,
                manufacturer,
                status,
                badge: getProvenanceBadge(status),
                datasheetRef: normalizedDatasheetRef,
                specs: normalizedSpecs,
                corrections: normalizedCorrections
            }
            : null
    };
}

/**
 * Round a finite number to a clean precision for deterministic serialization.
 * @param {number} value
 * @param {number} [digits=6]
 */
function roundClean(value, digits = 6) {
    if (!Number.isFinite(value)) return 0;
    const factor = 10 ** digits;
    return Math.round(value * factor) / factor;
}

/**
 * Generate a 1D sweep axis (linear or logarithmic).
 * @param {number} xMin
 * @param {number} xMax
 * @param {number} steps
 * @param {'linear' | 'log'} scale
 * @returns {number[]}
 */
function buildSweepAxis(xMin, xMax, steps, scale) {
    const out = [];
    if (scale === 'log') {
        const safeMin = Math.max(xMin, 1e-6);
        const safeMax = Math.max(xMax, safeMin * 10);
        const logMin = Math.log10(safeMin);
        const logMax = Math.log10(safeMax);
        for (let i = 0; i < steps; i += 1) {
            const frac = steps === 1 ? 0 : i / (steps - 1);
            out.push(roundClean(10 ** (logMin + frac * (logMax - logMin)), 6));
        }
        return out;
    }
    for (let i = 0; i < steps; i += 1) {
        const frac = steps === 1 ? 0 : i / (steps - 1);
        out.push(roundClean(xMin + frac * (xMax - xMin), 6));
    }
    return out;
}

/**
 * Infer the default comparison curve kind from candidate categories.
 * @param {Array<{ category: string }>} candidates
 * @returns {'iv-bjt' | 'iv-mosfet' | 'iv-diode' | 'transfer-opamp' | 'transfer-generic'}
 */
function inferCurveKind(candidates) {
    const categories = new Set(candidates.map((c) => c.category));
    if (categories.size === 1) {
        const only = candidates[0].category;
        if (only === 'bjt') return 'iv-bjt';
        if (only === 'mosfet') return 'iv-mosfet';
        if (only === 'diode') return 'iv-diode';
        if (only === 'opamp') return 'transfer-opamp';
    }
    return 'transfer-generic';
}

/**
 * Default sweep configuration for each curve kind.
 * @param {string} kind
 */
function defaultSweepForKind(kind) {
    switch (kind) {
        case 'iv-diode':
            return {
                xMin: 0,
                xMax: 1.0,
                steps: 21,
                scale: 'linear',
                title: 'Diode Forward I-V Characteristic',
                xLabel: 'Forward Voltage Vf',
                xUnit: 'V',
                yLabel: 'Forward Current If',
                yUnit: 'A'
            };
        case 'iv-bjt':
            return {
                xMin: 0,
                xMax: 12,
                steps: 25,
                scale: 'linear',
                title: 'BJT Collector Output Curve (Ib = 50 uA)',
                xLabel: 'Collector-Emitter Voltage Vce',
                xUnit: 'V',
                yLabel: 'Collector Current Ic',
                yUnit: 'A'
            };
        case 'iv-mosfet':
            return {
                xMin: 0,
                xMax: 10,
                steps: 21,
                scale: 'linear',
                title: 'MOSFET Transfer Characteristic Id(Vgs)',
                xLabel: 'Gate-Source Voltage Vgs',
                xUnit: 'V',
                yLabel: 'Drain Current Id',
                yUnit: 'A'
            };
        case 'transfer-opamp':
            return {
                xMin: 10,
                xMax: 1e7,
                steps: 25,
                scale: 'log',
                title: 'Op-Amp Open-Loop Gain Magnitude',
                xLabel: 'Frequency',
                xUnit: 'Hz',
                yLabel: 'Open-Loop Gain',
                yUnit: 'dB'
            };
        default:
            return {
                xMin: 0,
                xMax: 5,
                steps: 21,
                scale: 'linear',
                title: 'Normalized Transfer Comparison',
                xLabel: 'Input Sweep',
                xUnit: 'V',
                yLabel: 'Response',
                yUnit: 'A'
            };
    }
}

/**
 * Evaluate comparison curve points for one normalized candidate model.
 * @param {object} candidate
 * @param {string} kind
 * @param {number[]} xAxis
 * @param {object} sweepOpts
 * @returns {Array<{ x: number, y: number }>}
 */
function evaluateCandidateCurve(candidate, kind, xAxis, sweepOpts) {
    const specs = candidate.specs || {};

    if (kind === 'iv-diode') {
        const vfRef = Number.isFinite(specs.vfV) && specs.vfV > 0 ? specs.vfV : 0.7;
        const idMax = Number.isFinite(specs.idMaxA) && specs.idMaxA > 0 ? specs.idMaxA : 0.2;
        const nVt = 0.048; // Effective ideality * thermal voltage (~1.85 * 26 mV)
        const iRef = 0.01; // 10 mA at nominal Vf
        const iSat = iRef / (Math.exp(vfRef / nVt) - 1);
        const clampMax = idMax * 2;
        return xAxis.map((v) => {
            if (v <= 0) return { x: v, y: 0 };
            const expArg = Math.min(v / nVt, 40);
            const current = Math.min(clampMax, iSat * (Math.exp(expArg) - 1));
            return { x: v, y: roundClean(current, 6) };
        });
    }

    if (kind === 'iv-bjt') {
        const beta = Number.isFinite(specs.beta) && specs.beta > 0 ? specs.beta : 100;
        const idMax = Number.isFinite(specs.idMaxA) && specs.idMaxA > 0 ? specs.idMaxA : 0.5;
        const ib = Number.isFinite(sweepOpts.ibA) && sweepOpts.ibA > 0 ? sweepOpts.ibA : 50e-6;
        const vSat = 0.2;
        const vEarly = 80;
        return xAxis.map((vce) => {
            if (vce <= 0) return { x: vce, y: 0 };
            const satFactor = 1 - Math.exp(-vce / vSat);
            const earlyFactor = 1 + vce / vEarly;
            const ic = Math.min(idMax, beta * ib * satFactor * earlyFactor);
            return { x: vce, y: roundClean(ic, 6) };
        });
    }

    if (kind === 'iv-mosfet') {
        const vth = Number.isFinite(specs.vthV) ? specs.vthV : 2.0;
        const rdsOn = Number.isFinite(specs.rdsOnOhm) && specs.rdsOnOhm > 0 ? specs.rdsOnOhm : 1.0;
        const idMax = Number.isFinite(specs.idMaxA) && specs.idMaxA > 0 ? specs.idMaxA : 1.0;
        const vgsRef = Math.max(10, vth + 2);
        // Derive quadratic transconductance factor k from Rds(on) at Vgs = vgsRef:
        // Rds(on) ~ 1 / (2 * k * (Vgs_ref - Vth))
        const k = 1 / (2 * rdsOn * Math.max(0.5, vgsRef - vth));
        return xAxis.map((vgs) => {
            if (vgs <= vth) return { x: vgs, y: 0 };
            const overdrive = vgs - vth;
            const id = Math.min(idMax, k * overdrive * overdrive);
            return { x: vgs, y: roundClean(id, 6) };
        });
    }

    if (kind === 'transfer-opamp') {
        const gbw = Number.isFinite(specs.gbwHz) && specs.gbwHz > 0 ? specs.gbwHz : 1e6;
        const a0 = 1e5; // 100 dB DC open-loop gain
        const fp = gbw / a0;
        return xAxis.map((freq) => {
            const f = Math.max(freq, 1e-3);
            const mag = a0 / Math.sqrt(1 + (f / fp) ** 2);
            const gainDb = 20 * Math.log10(Math.max(mag, 1e-6));
            return { x: freq, y: roundClean(gainDb, 4) };
        });
    }

    // Generic fallback for mixed categories / digital ICs / sensors
    const vth = Number.isFinite(specs.vthV) ? specs.vthV : (Number.isFinite(specs.vfV) ? specs.vfV : 1.5);
    const idMax = Number.isFinite(specs.idMaxA) && specs.idMaxA > 0 ? specs.idMaxA : 0.1;
    return xAxis.map((x) => {
        const sigmoid = 1 / (1 + Math.exp(-(x - vth) * 4));
        return { x, y: roundClean(idMax * sigmoid, 6) };
    });
}

/**
 * Resolve and validate a candidate input (either a catalog partId string or
 * an inline provenance object).
 * @param {string | object} item
 * @param {number} index
 */
function resolveCandidate(item, index) {
    if (typeof item === 'string') {
        const found = getCatalogModelProvenance(item);
        if (!found) {
            throw new Error(`Unknown catalog partId "${item}" at candidate index ${index}.`);
        }
        const check = validateModelProvenance(found);
        return check.normalized;
    }
    const check = validateModelProvenance(item);
    if (!check.ok) {
        throw new Error(`Invalid candidate model at index ${index}: ${check.errors.join('; ')}`);
    }
    return check.normalized;
}

/**
 * Compare 2–3 candidate component models side by side, returning aligned spec
 * tables and overlaid I-V / transfer comparison curves.
 *
 * @param {Array<string | object>} models - 2 or 3 candidate models (catalog IDs or provenance objects)
 * @param {{ sweep?: { kind?: string, xMin?: number, xMax?: number, steps?: number, scale?: 'linear' | 'log', ibA?: number } }} [options]
 */
export function compareCandidateModels(models, options = {}) {
    if (!Array.isArray(models) || models.length < 2 || models.length > 3) {
        throw new RangeError(
            `compareCandidateModels requires between 2 and 3 candidate models (received ${Array.isArray(models) ? models.length : typeof models}).`
        );
    }

    const candidates = models.map((m, idx) => resolveCandidate(m, idx));
    const sweepInput = (options && options.sweep && typeof options.sweep === 'object') ? options.sweep : {};
    const requestedKind = sweepInput.kind && sweepInput.kind !== 'auto'
        ? sweepInput.kind
        : inferCurveKind(candidates);
    const defaults = defaultSweepForKind(requestedKind);

    const xMin = Number.isFinite(sweepInput.xMin) ? sweepInput.xMin : defaults.xMin;
    const xMax = Number.isFinite(sweepInput.xMax) ? sweepInput.xMax : defaults.xMax;
    if (xMax <= xMin) {
        throw new RangeError(`sweep.xMax (${xMax}) must be greater than sweep.xMin (${xMin}).`);
    }
    const steps = Number.isInteger(sweepInput.steps) ? sweepInput.steps : defaults.steps;
    if (steps < 2 || steps > 1001) {
        throw new RangeError(`sweep.steps must be an integer between 2 and 1001 (got ${steps}).`);
    }
    const scale = sweepInput.scale === 'log' || sweepInput.scale === 'linear'
        ? sweepInput.scale
        : defaults.scale;

    const xAxis = buildSweepAxis(xMin, xMax, steps, scale);

    // Build side-by-side spec comparison table across all known key figures
    const specTable = [];
    for (const key of KNOWN_SPEC_KEYS) {
        const meta = SPEC_METADATA[key];
        const values = candidates.map((c) => ({
            partId: c.partId,
            value: Object.prototype.hasOwnProperty.call(c.specs, key) ? c.specs[key] : null
        }));
        const present = values.filter((v) => typeof v.value === 'number' && Number.isFinite(v.value));
        if (present.length === 0) continue;

        let min = present[0].value;
        let max = present[0].value;
        for (const item of present) {
            if (item.value < min) min = item.value;
            if (item.value > max) max = item.value;
        }
        specTable.push({
            key: meta.key,
            label: meta.label,
            unit: meta.unit,
            values,
            min,
            max,
            delta: roundClean(max - min, 6)
        });
    }

    // Evaluate overlaid curves for each candidate
    let yMin = Infinity;
    let yMax = -Infinity;
    const curves = candidates.map((c) => {
        const points = evaluateCandidateCurve(c, requestedKind, xAxis, sweepInput);
        for (const pt of points) {
            if (pt.y < yMin) yMin = pt.y;
            if (pt.y > yMax) yMax = pt.y;
        }
        return {
            partId: c.partId,
            name: c.name,
            status: c.status,
            badge: c.badge,
            points
        };
    });

    if (!Number.isFinite(yMin)) yMin = 0;
    if (!Number.isFinite(yMax)) yMax = 0;

    return {
        candidateCount: candidates.length,
        candidates: candidates.map((c) => ({
            partId: c.partId,
            name: c.name,
            category: c.category,
            manufacturer: c.manufacturer,
            status: c.status,
            badge: c.badge,
            datasheetRef: c.datasheetRef,
            specs: { ...c.specs },
            corrections: c.corrections.map((item) => ({ ...item }))
        })),
        specTable,
        curveMeta: {
            kind: requestedKind,
            title: defaults.title,
            xLabel: defaults.xLabel,
            xUnit: defaults.xUnit,
            yLabel: defaults.yLabel,
            yUnit: defaults.yUnit,
            scale,
            steps,
            xRange: [xAxis[0], xAxis[xAxis.length - 1]],
            yRange: [yMin, yMax]
        },
        curves
    };
}
