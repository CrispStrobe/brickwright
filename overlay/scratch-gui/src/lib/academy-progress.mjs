// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Versioned local trial records, separate from legacy lessons and Code autosave.
import {ACADEMY_EXPORT_MAX_SOURCE_CHARS, academyAttribution} from './academy-export.mjs';
export const ACADEMY_PROGRESS_VERSION = 1;
export const ACADEMY_PROGRESS_PREFIX = 'bw-academy-progress:v1:';
export const ACADEMY_PROGRESS_MAX_CHARS = 2 * 1024 * 1024;
export const ACADEMY_ATTEMPTS_RETAINED = 30;
const idPattern = /^[a-z][a-z0-9.-]{0,159}$/;
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const empty = packId => ({schemaVersion: 1, packId, revision: 0, drafts: {}, attempts: {}, assistance: {},
    historyOmitted: {}, selection: null});
const keyFor = packId => {
    if (!idPattern.test(packId)) throw new Error('invalid-pack-id');
    return ACADEMY_PROGRESS_PREFIX + packId;
};

export function validateAcademyProgress (record, {maxChars = ACADEMY_PROGRESS_MAX_CHARS, maxSourceChars = 65536} = {}) {
    if (!object(record) || record.schemaVersion !== 1 || !idPattern.test(record.packId) ||
        !Number.isSafeInteger(record.revision) || record.revision < 0) throw new Error('invalid-progress');
    for (const field of ['drafts', 'attempts', 'assistance']) {
        if (!object(record[field]) || Object.keys(record[field]).some(id => !idPattern.test(id))) {
            throw new Error('invalid-progress');
        }
    }
    for (const draft of Object.values(record.drafts)) {
        if (!object(draft) || typeof draft.source !== 'string' || draft.source.length > maxSourceChars ||
            !Number.isSafeInteger(draft.sourceRevision) || draft.sourceRevision < 1) throw new Error('invalid-progress');
    }
    for (const attempts of Object.values(record.attempts)) {
        if (!Array.isArray(attempts) || attempts.length > ACADEMY_ATTEMPTS_RETAINED ||
            attempts.some(attempt => !object(attempt) || typeof attempt.status !== 'string')) {
            throw new Error('invalid-progress');
        }
    }
    for (const assistance of Object.values(record.assistance)) {
        if (!object(assistance) || !Array.isArray(assistance.hintIds) ||
            assistance.hintIds.some(id => typeof id !== 'string' || id.length > 160) ||
            ['solutionRevealed', 'workedExampleRevealed'].some(key =>
                key in assistance && typeof assistance[key] !== 'boolean')) throw new Error('invalid-progress');
    }
    if (!object(record.historyOmitted) || Object.entries(record.historyOmitted).some(([id, count]) =>
        !idPattern.test(id) || !Number.isSafeInteger(count) || count < 0)) throw new Error('invalid-progress');
    if (record.selection !== null && (!object(record.selection) || !idPattern.test(record.selection.lessonId) ||
        !idPattern.test(record.selection.activityId))) throw new Error('invalid-progress');
    if (JSON.stringify(record).length > maxChars) throw new Error('record-too-large');
    return record;
}

export function loadAcademyProgress (storage, pack) {
    const fresh = empty(pack.id);
    try {
        if (!storage?.getItem) return {record: fresh, error: 'storage-unavailable', writable: false};
        const raw = storage.getItem(keyFor(pack.id));
        if (raw === null) return {record: fresh, error: null, writable: true};
        if (raw.length > ACADEMY_PROGRESS_MAX_CHARS) throw new Error('record-too-large');
        const record = JSON.parse(raw);
        if (Number.isInteger(record?.schemaVersion) && record.schemaVersion > 1) {
            return {record: fresh, error: 'future-version', writable: false};
        }
        validateAcademyProgress(record);
        if (record.packId !== pack.id) throw new Error('invalid-progress');
        return {record, error: null, writable: true};
    } catch (error) {
        return {record: fresh, error: error.message === 'record-too-large' ? error.message : 'invalid-progress', writable: false};
    }
}

export async function saveAcademyProgress (storage, record, {
    locks = globalThis.navigator?.locks, canCommit, onCommit
} = {}) {
    const failure = error => ({ok: false, record, error});
    try { validateAcademyProgress(record); } catch (error) { return failure(error.message); }
    if (!storage?.getItem || !storage?.setItem) return failure('storage-unavailable');
    // localStorage alone has no cross-tab compare-and-swap. Refuse a durability
    // claim on hosts without Web Locks, retaining the draft for recovery export.
    if (!locks?.request) return failure('storage-lock-unavailable');
    try {
        return await locks.request(keyFor(record.packId), async () => {
            const stored = loadAcademyProgress(storage, {id: record.packId});
            if (!stored.writable) return failure(stored.error);
            if (stored.record.revision !== record.revision) return failure('write-conflict');
            if (record.revision >= Number.MAX_SAFE_INTEGER) return failure('invalid-progress');
            const next = {...record, revision: record.revision + 1};
            const serialized = JSON.stringify(next);
            if (serialized.length > ACADEMY_PROGRESS_MAX_CHARS) return failure('record-too-large');
            // Recovery previews can wait for a Web Lock while the learner edits
            // or changes projects. Recheck their live owner at the write boundary.
            if (canCommit && !canCommit()) return failure('recovery-stale');
            storage.setItem(keyFor(record.packId), serialized);
            if (storage.getItem(keyFor(record.packId)) !== serialized) return failure('write-conflict');
            // Publish the acknowledged recovery in the same synchronous turn as
            // the write/readback. An await between these steps could hand an old
            // acknowledgement to a replacement document or locale owner.
            if (onCommit) onCommit(next);
            return {ok: true, record: next, error: null};
        });
    } catch (error) { return failure('storage-full-or-denied'); }
}

export function appendAcademyAttempt (record, activityId, evidence) {
    if (!idPattern.test(activityId)) throw new Error('invalid-activity-id');
    const attempts = [...(record.attempts[activityId] || []), evidence];
    const omitted = Math.max(0, attempts.length - ACADEMY_ATTEMPTS_RETAINED);
    return {...record,
        attempts: {...record.attempts, [activityId]: attempts.slice(-ACADEMY_ATTEMPTS_RETAINED)},
        historyOmitted: {...record.historyOmitted,
            [activityId]: (record.historyOmitted?.[activityId] || 0) + omitted}};
}

export function exportAcademyProgress (record, pack) {
    // A record that exceeds localStorage's budget still needs a complete
    // recovery download; do not make storage failure block its escape route.
    validateAcademyProgress(record, {maxChars: Infinity, maxSourceChars: ACADEMY_EXPORT_MAX_SOURCE_CHARS});
    if (pack?.id !== record.packId) throw new Error('missing-export-provenance');
    return JSON.stringify({...record, provenance: academyAttribution(pack)}, null, 2) + '\n';
}
