// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Recovery files are editable archives, never execution or grading authority.
import {ACADEMY_MAX_SOURCE_CHARS, ACADEMY_GRADER_VERSION, academyRuntimeIdentity,
    normalizeAcademyAssistance} from './academy-assessment.mjs';
import {ACADEMY_EXPORT_MAX_SOURCE_CHARS, academyAttribution} from './academy-export.mjs';
import {ACADEMY_ATTEMPTS_RETAINED, validateAcademyProgress, exportAcademyProgress} from './academy-progress.mjs';

export const ACADEMY_RECOVERY_MAX_BYTES = 16 * 1024 * 1024;
export const ACADEMY_RECOVERY_MAX_SOURCE_CHARS = ACADEMY_EXPORT_MAX_SOURCE_CHARS;
const MAX_DEPTH = 24;
const fail = (code = 'recovery-invalid') => { throw new Error(code); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value));
const integer = (value, minimum = 0) => Number.isSafeInteger(value) && value >= minimum;
const shape = (value, required, optional = []) => {
    if (!object(value) || required.some(key => !Object.hasOwn(value, key)) ||
        Object.keys(value).some(key => !required.includes(key) && !optional.includes(key))) fail();
};
// Canonical serialization bounds nesting before descending into any untrusted
// history/provenance object. It also makes comparison independent of key order.
const canonical = (value, depth = 0) => {
    if (depth > MAX_DEPTH) fail();
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
    if (typeof value === 'number' && Number.isFinite(value)) return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(item => canonical(item, depth + 1)).join(',') + ']';
    if (!object(value)) fail();
    return '{' + Object.keys(value).sort().map(key =>
        JSON.stringify(key) + ':' + canonical(value[key], depth + 1)).join(',') + '}';
};
const copy = value => JSON.parse(canonical(value));
const bytesWithinLimit = text => {
    if (typeof text !== 'string') fail();
    if (text.length > ACADEMY_RECOVERY_MAX_BYTES ||
        new TextEncoder().encode(text).byteLength > ACADEMY_RECOVERY_MAX_BYTES) fail('recovery-too-large');
};
const lookup = pack => new Map(pack.lessons.flatMap(lesson =>
    lesson.activities.map(activity => [activity.id, {lesson, activity}])));
const requireActivity = (index, id, lessonId) => {
    const entry = index.get(id);
    if (!entry || (lessonId !== undefined && entry.lesson.id !== lessonId)) fail('recovery-unknown-activity');
    return entry;
};
const mapEntries = (value, index) => {
    if (!object(value)) fail();
    return Object.entries(value).map(([id, item]) => [id, item, requireActivity(index, id)]);
};
const validateAssistance = (value, activity) => {
    shape(value, ['hintIds'], ['solutionRevealed', 'workedExampleRevealed']);
    const hints = new Set((activity.hints || []).map(hint => hint.id));
    if (!Array.isArray(value.hintIds) || value.hintIds.length > hints.size ||
        new Set(value.hintIds).size !== value.hintIds.length || value.hintIds.some(id => !hints.has(id)) ||
        ['solutionRevealed', 'workedExampleRevealed'].some(key =>
            Object.hasOwn(value, key) && typeof value[key] !== 'boolean')) fail();
};
const validateDraft = (draft, {lesson, activity}, pack) => {
    shape(draft, ['source', 'sourceRevision', 'locale', 'semanticRevision', 'translationVersion']);
    if (activity.kind !== 'code' || typeof draft.source !== 'string' || !integer(draft.sourceRevision, 1) ||
        !pack.locales.includes(draft.locale) || draft.semanticRevision !== lesson.semanticRevision ||
        draft.translationVersion !== lesson.localeRevisions[draft.locale]?.revision) fail();
    if (draft.source.length > ACADEMY_RECOVERY_MAX_SOURCE_CHARS) fail('recovery-too-large');
};
const identityKeys = ['packId', 'packVersion', 'packDigest', 'lessonId', 'activityId', 'semanticRevision',
    'locale', 'translationVersion', 'runtimeIdentity', 'graderVersion', 'source', 'sourceRevision', 'requestId'];
// Only the generated pack can seal a predecessor. These entries establish
// unchanged lesson/source identity, not authenticity or a current passing check.
const compatibleHistory = (pack, lesson, packDigest, packVersion) =>
    (pack.compatibleHistory || []).some(entry => entry.packId === pack.id && entry.packDigest === packDigest &&
        (packVersion === undefined || entry.packVersion === packVersion) && entry.lessonIds.includes(lesson.id));
const validateIdentity = (value, {lesson, activity}, pack, graderVersion) => {
    const currentPack = value.packVersion === pack.contentVersion && value.packDigest === pack.packDigest;
    if (value.packId !== pack.id || (!currentPack &&
        !compatibleHistory(pack, lesson, value.packDigest, value.packVersion)) ||
        value.lessonId !== lesson.id || value.activityId !== activity.id ||
        value.semanticRevision !== lesson.semanticRevision || !pack.locales.includes(value.locale) ||
        value.translationVersion !== lesson.localeRevisions[value.locale]?.revision ||
        value.runtimeIdentity !== academyRuntimeIdentity(pack) || value.graderVersion !== graderVersion ||
        typeof value.source !== 'string' || value.source.length > ACADEMY_MAX_SOURCE_CHARS ||
        !integer(value.sourceRevision, 1) || !((typeof value.requestId === 'string' &&
            value.requestId.length > 0 && value.requestId.length <= 160) || integer(value.requestId))) fail();
};
const stdoutStatuses = new Set(['pass', 'fail', 'stale', 'error', 'output-limit', 'cancelled', 'timeout', 'unsupported']);
const validateEvidence = (evidence, entry, pack) => {
    const {activity} = entry;
    if (evidence?.kind === 'stdout' && activity.kind === 'code') {
        shape(evidence, ['kind', 'status', 'reason', 'expected', 'observed', 'attempt', 'assistance']);
        if (!stdoutStatuses.has(evidence.status) || typeof evidence.reason !== 'string' || evidence.reason.length > 160 ||
            evidence.expected !== activity.assessment.expected ||
            !(evidence.observed === null || typeof evidence.observed === 'string')) fail();
        shape(evidence.attempt, ['kind', ...identityKeys, 'assessmentVersion', 'assessment', 'assistance']);
        validateIdentity(evidence.attempt, entry, pack, ACADEMY_GRADER_VERSION);
        if (evidence.attempt.kind !== 'stdout' || evidence.attempt.assessmentVersion !== activity.assessment.version ||
            canonical(evidence.attempt.assessment) !== canonical(activity.assessment)) fail();
        validateAssistance(evidence.attempt.assistance, activity);
        validateAssistance(evidence.assistance, activity);
        if (canonical(evidence.assistance) !== canonical(evidence.attempt.assistance)) fail();
    } else if (evidence?.kind === 'prediction' && activity.kind === 'prediction') {
        shape(evidence, ['kind', 'status', 'choiceId', 'correctChoiceId', 'feedback', 'assistance', ...identityKeys]);
        validateIdentity(evidence, entry, pack, 'academy-prediction-v1');
        const choice = activity.choices.find(item => item.id === evidence.choiceId);
        if (!['pass', 'fail'].includes(evidence.status) || !choice ||
            evidence.correctChoiceId !== activity.correctChoiceId ||
            canonical(evidence.feedback) !== canonical(choice.feedback)) fail();
        validateAssistance(evidence.assistance, activity);
    } else fail();
};
const reported = evidence => evidence.kind === 'imported' && evidence.status === 'unverified' ?
    evidence.reportedEvidence : evidence;
const validateHistory = (evidence, entry, pack) => {
    if (evidence?.kind === 'imported') {
        shape(evidence, ['kind', 'status', 'reportedEvidence', 'packId', 'packDigest']);
        if (evidence.status !== 'unverified' || evidence.packId !== pack.id || (evidence.packDigest !== pack.packDigest &&
            !compatibleHistory(pack, entry.lesson, evidence.packDigest))) fail();
        // Only a single wrapper is accepted: repeated exports/imports stay flat.
        validateEvidence(evidence.reportedEvidence, entry, pack);
    } else validateEvidence(evidence, entry, pack);
};
const validateRecoveryRecord = (record, pack) => {
    if (!object(record) || !Number.isInteger(record.schemaVersion)) fail();
    if (record.schemaVersion !== 1) fail('recovery-version');
    shape(record, ['schemaVersion', 'packId', 'revision', 'drafts', 'attempts', 'assistance', 'historyOmitted',
        'selection', 'provenance']);
    if (record.packId !== pack.id || (object(record.provenance) &&
        (record.provenance.packId !== pack.id || record.provenance.contentVersion !== pack.contentVersion ||
            record.provenance.packDigest !== pack.packDigest))) fail('recovery-pack');
    if (!object(record.provenance) || canonical(record.provenance) !== canonical(academyAttribution(pack))) {
        fail('recovery-provenance');
    }
    if (!integer(record.revision)) fail();
    const index = lookup(pack);
    for (const [, draft, entry] of mapEntries(record.drafts, index)) validateDraft(draft, entry, pack);
    for (const [, assistance, {activity}] of mapEntries(record.assistance, index)) validateAssistance(assistance, activity);
    for (const [, attempts, entry] of mapEntries(record.attempts, index)) {
        if (!Array.isArray(attempts) || attempts.length > ACADEMY_ATTEMPTS_RETAINED) fail();
        for (const evidence of attempts) validateHistory(evidence, entry, pack);
    }
    for (const [, count] of mapEntries(record.historyOmitted, index)) if (!integer(count)) fail();
    if (record.selection !== null) {
        shape(record.selection, ['lessonId', 'activityId']);
        requireActivity(index, record.selection.activityId, record.selection.lessonId);
    }
    return record;
};
const reportedOmissions = record => Object.values(record.historyOmitted).reduce((count, value) => {
    if (!integer(count + value)) fail();
    return count + value;
}, 0);
const summaryFor = record => ({
    draftCount: Object.keys(record.drafts).length,
    conflictActivityIds: [],
    importedHistoryCount: Object.values(record.attempts).reduce((count, entries) => count + entries.length, 0),
    omittedHistoryCount: 0,
    reportedOmittedHistoryCount: reportedOmissions(record),
    transientDraftCount: Object.values(record.drafts).filter(draft => draft.source.length > ACADEMY_MAX_SOURCE_CHARS).length,
    selection: copy(record.selection)
});

export function parseAcademyRecovery (text, pack) {
    bytesWithinLimit(text);
    let record;
    try { record = JSON.parse(text); } catch { fail(); }
    // Check the whole input before comparing or cloning nested supplied values.
    canonical(record);
    validateRecoveryRecord(record, pack);
    return {record: copy(record), summary: summaryFor(record)};
}

export function prepareAcademyRecoveryImport (currentRecord, recovery, pack, {transientDrafts = {}} = {}) {
    if (!object(recovery)) fail();
    const input = canonical(recovery.record);
    bytesWithinLimit(input);
    const incoming = validateRecoveryRecord(recovery.record, pack);
    validateAcademyProgress(currentRecord, {maxChars: Infinity, maxSourceChars: ACADEMY_RECOVERY_MAX_SOURCE_CHARS});
    if (currentRecord.packId !== pack.id) fail('recovery-pack');
    const index = lookup(pack);
    for (const field of ['drafts', 'attempts', 'assistance', 'historyOmitted']) mapEntries(currentRecord[field], index);
    for (const [, draft, entry] of mapEntries(transientDrafts, index)) validateDraft(draft, entry, pack);
    // Start with local data. In particular, local revision and omission counts
    // remain local; repeatedly importing an archive cannot inflate either.
    const record = copy(currentRecord);
    const allDrafts = {...record.drafts, ...copy(transientDrafts)};
    const summary = summaryFor(incoming);
    summary.importedHistoryCount = 0;
    for (const [id, draft] of Object.entries(incoming.drafts)) {
        if (Object.hasOwn(allDrafts, id) && allDrafts[id].source !== draft.source) summary.conflictActivityIds.push(id);
        // This becomes a new live document. Historical revisions stay in the
        // unverified archive evidence and cannot overflow future editor edits.
        allDrafts[id] = {...copy(draft), sourceRevision: 1};
    }
    record.drafts = {};
    const nextTransient = {};
    for (const [id, draft] of Object.entries(allDrafts)) {
        validateDraft(draft, requireActivity(index, id), pack);
        if (draft.source.length > ACADEMY_MAX_SOURCE_CHARS) nextTransient[id] = draft;
        else record.drafts[id] = draft;
    }
    const mergeAssistance = (id, incomingAssistance) => {
        const local = normalizeAcademyAssistance(record.assistance[id]);
        const added = normalizeAcademyAssistance(incomingAssistance);
        record.assistance[id] = {hintIds: [...new Set([...local.hintIds, ...added.hintIds])],
            solutionRevealed: local.solutionRevealed || added.solutionRevealed,
            workedExampleRevealed: local.workedExampleRevealed || added.workedExampleRevealed};
    };
    for (const [id, assistance] of Object.entries(incoming.assistance)) mergeAssistance(id, assistance);
    for (const [id, attempts] of Object.entries(incoming.attempts)) {
        const local = record.attempts[id] || [];
        const seen = new Set(local.map(evidence => canonical(reported(evidence))));
        for (const evidence of attempts) {
            const original = reported(evidence);
            // Assistance in historical evidence cannot be erased by omitting
            // it from the archive's current assistance map.
            mergeAssistance(id, original.assistance);
            const key = canonical(original);
            if (seen.has(key)) continue;
            seen.add(key);
            if (local.length >= ACADEMY_ATTEMPTS_RETAINED) {
                summary.omittedHistoryCount++;
                continue;
            }
            local.push({kind: 'imported', status: 'unverified', reportedEvidence: copy(original),
                packId: pack.id, packDigest: pack.packDigest});
            summary.importedHistoryCount++;
        }
        record.attempts[id] = local;
    }
    if (incoming.selection !== null) record.selection = copy(incoming.selection);
    summary.selection = copy(record.selection);
    summary.transientDraftCount = Object.keys(nextTransient).length;
    summary.conflictActivityIds.sort();
    // The caller handles storage admission. An oversized merged storage record
    // stays recoverable; this helper never asserts a completed local save.
    validateAcademyProgress(record, {maxChars: Infinity, maxSourceChars: ACADEMY_MAX_SOURCE_CHARS});
    // Validate the complete candidate using the same strict import contract.
    // The local loader deliberately preserves older/incomplete records. Those
    // records must not make a successful restore produce an unrecoverable file.
    try {
        parseAcademyRecovery(exportAcademyProgress({...record,
            drafts: {...record.drafts, ...nextTransient}}, pack), pack);
    } catch (error) {
        if (error.message === 'recovery-too-large') throw error;
        fail('recovery-local-incompatible');
    }
    return {record, transientDrafts: nextTransient, summary};
}
