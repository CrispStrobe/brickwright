// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {ACADEMY_ATTEMPTS_RETAINED, ACADEMY_PROGRESS_PREFIX, appendAcademyAttempt,
    exportAcademyProgress, loadAcademyProgress, saveAcademyProgress, validateAcademyProgress}
    from '../overlay/scratch-gui/src/lib/academy-progress.mjs';

const pack = JSON.parse(await readFile(new URL('../overlay/scratch-gui/src/lib/academy/pack.json', import.meta.url)));
const activityId = pack.lessons[0].activities.find(activity => activity.kind === 'code').id;
const key = ACADEMY_PROGRESS_PREFIX + pack.id;
const memory = () => {
    const values = new Map();
    return {values, getItem: name => values.get(name) ?? null,
        setItem: (name, value) => values.set(name, String(value))};
};
const locks = () => {
    const queues = new Map();
    return {request: (name, callback) => {
        const next = (queues.get(name) || Promise.resolve()).then(callback);
        queues.set(name, next.catch(() => {}));
        return next;
    }};
};
const draft = source => ({source, sourceRevision: 3, locale: 'de', semanticRevision: 1, translationVersion: 1});
const fresh = () => loadAcademyProgress(memory(), pack).record;

test('versioned drafts, assistance and attempts survive save/reopen without touching legacy keys', async () => {
    const storage = memory();
    storage.setItem('bw-guided-lesson-progress', 'legacy-sentinel');
    storage.setItem('bw-code-draft', 'ordinary-code-sentinel');
    const record = {...fresh(), drafts: {[activityId]: draft('print("Lina")\n')},
        assistance: {[activityId]: {hintIds: ['first-hint'], solutionRevealed: true}},
        selection: {lessonId: pack.lessons[0].id, activityId}};
    const withAttempt = appendAcademyAttempt(record, activityId, {status: 'fail', kind: 'stdout', observed: 'Milo\n'});
    const saved = await saveAcademyProgress(storage, withAttempt, {locks: locks()});
    assert.equal(saved.ok, true);
    assert.equal(saved.record.revision, 1);
    assert.equal(withAttempt.revision, 0, 'the caller record is not mutated while it can still be edited');
    assert.deepEqual(loadAcademyProgress(storage, pack), {record: saved.record, error: null, writable: true});
    assert.equal(storage.getItem('bw-guided-lesson-progress'), 'legacy-sentinel');
    assert.equal(storage.getItem('bw-code-draft'), 'ordinary-code-sentinel');
    assert.deepEqual(saved.record.assistance[activityId].hintIds, ['first-hint']);
});

test('corrupt, unsupported and malformed records are preserved and never silently overwritten', async () => {
    const cases = [
        ['{', 'invalid-progress'],
        [JSON.stringify({...fresh(), schemaVersion: 2}), 'future-version'],
        [JSON.stringify({...fresh(), schemaVersion: 0}), 'invalid-progress'],
        [JSON.stringify({...fresh(), packId: 'another.pack'}), 'invalid-progress'],
        [JSON.stringify({...fresh(), assistance: {[activityId]: {hintIds: 'bad'}}}), 'invalid-progress'],
        [JSON.stringify({...fresh(), historyOmitted: {[activityId]: -1}}), 'invalid-progress'],
        [JSON.stringify({...fresh(), drafts: {[activityId]: {source: 42, sourceRevision: 1}}}), 'invalid-progress']
    ];
    for (const [raw, expected] of cases) {
        const storage = memory();
        storage.setItem(key, raw);
        const loaded = loadAcademyProgress(storage, pack);
        assert.equal(loaded.error, expected);
        assert.equal(loaded.writable, false);
        assert.deepEqual(loaded.record, fresh());
        const save = await saveAcademyProgress(storage, fresh(), {locks: locks()});
        assert.equal(save.ok, false);
        assert.equal(storage.getItem(key), raw, 'the original recovery bytes remain intact');
    }
});

test('Web Locks serialize two tabs and the stale tab retains its unsaved draft for export', async () => {
    const storage = memory();
    const sharedLocks = locks();
    const left = {...fresh(), drafts: {[activityId]: draft('print("left")\n')}};
    const right = {...fresh(), drafts: {[activityId]: draft('print("right")\n')}};
    const results = await Promise.all([saveAcademyProgress(storage, left, {locks: sharedLocks}),
        saveAcademyProgress(storage, right, {locks: sharedLocks})]);
    assert.deepEqual(results.map(result => result.ok), [true, false]);
    assert.equal(results[1].error, 'write-conflict');
    assert.equal(loadAcademyProgress(storage, pack).record.drafts[activityId].source, left.drafts[activityId].source);
    assert.equal(JSON.parse(exportAcademyProgress(results[1].record, pack)).drafts[activityId].source,
        right.drafts[activityId].source);
    assert.equal((await saveAcademyProgress(storage, right, {locks: sharedLocks})).error, 'write-conflict');
});

test('blocked storage, quota exhaustion and missing cross-tab locks never claim a save', async () => {
    const record = {...fresh(), drafts: {[activityId]: draft('print("keep me")\n')}};
    assert.equal(loadAcademyProgress(null, pack).writable, false);
    assert.equal((await saveAcademyProgress(null, record, {locks: locks()})).error, 'storage-unavailable');
    const storage = memory();
    assert.equal((await saveAcademyProgress(storage, record, {locks: null})).error, 'storage-lock-unavailable');
    assert.equal(storage.getItem(key), null);
    storage.setItem = () => { throw new Error('QuotaExceededError'); };
    const denied = await saveAcademyProgress(storage, record, {locks: locks()});
    assert.equal(denied.error, 'storage-full-or-denied');
    assert.equal(denied.ok, false);
    assert.equal(JSON.parse(exportAcademyProgress(denied.record, pack)).drafts[activityId].source,
        record.drafts[activityId].source);
});

test('readback mismatch cannot produce a false durability claim', async () => {
    const storage = memory();
    storage.setItem = (name, value) => storage.values.set(name, value + ' ');
    const saved = await saveAcademyProgress(storage, fresh(), {locks: locks()});
    assert.equal(saved.ok, false);
    assert.equal(saved.error, 'write-conflict');
});

test('bounded attempt history reports every omitted record and keeps current source and assistance', () => {
    let record = {...fresh(), drafts: {[activityId]: draft('current draft')},
        assistance: {[activityId]: {hintIds: ['first'], solutionRevealed: true}}};
    for (let index = 0; index < 35; index++) record = appendAcademyAttempt(record, activityId, {status: 'fail', index});
    assert.equal(record.attempts[activityId].length, ACADEMY_ATTEMPTS_RETAINED);
    assert.equal(record.attempts[activityId][0].index, 5);
    assert.equal(record.historyOmitted[activityId], 5);
    assert.equal(record.drafts[activityId].source, 'current draft');
    assert.equal(record.assistance[activityId].solutionRevealed, true);
    validateAcademyProgress(record);
});

test('oversized storage records still have a complete, attributed recovery export', async () => {
    const record = fresh();
    for (let index = 0; index < 34; index++) record.drafts[`python.activity.${index}`] = draft('x'.repeat(65536));
    assert.throws(() => validateAcademyProgress(record), /record-too-large/);
    const saved = await saveAcademyProgress(memory(), record, {locks: locks()});
    assert.equal(saved.ok, false);
    assert.equal(saved.error, 'record-too-large');
    const exported = JSON.parse(exportAcademyProgress(record, pack));
    assert.equal(Object.keys(exported.drafts).length, 34);
    assert.deepEqual(exported.provenance.licenseTexts, pack.licenseTexts);
    assert.deepEqual(exported.provenance.notices, pack.notices);
    assert.equal(exported.provenance.packDigest, pack.packDigest);
    assert.throws(() => exportAcademyProgress(record, {...pack, id: 'wrong.pack'}), /missing-export-provenance/);
});

test('invalid draft revisions and unsafe ids fail before storage mutation', async () => {
    for (const bad of [{...fresh(), revision: -1},
        {...fresh(), drafts: {[activityId]: {...draft('x'), sourceRevision: 0}}},
        {...fresh(), drafts: {'../escape': draft('x')}}]) {
        const storage = memory();
        assert.equal((await saveAcademyProgress(storage, bad, {locks: locks()})).ok, false);
        assert.equal(storage.values.size, 0);
    }
});

test('an oversized transient editor draft can be recovered even though it cannot be saved', async () => {
    const source = '# recovery only\n' + '# x\n'.repeat(20000);
    const record = {...fresh(), drafts: {[activityId]: draft(source)}};
    const saved = await saveAcademyProgress(memory(), record, {locks: locks()});
    assert.equal(saved.ok, false);
    const exported = JSON.parse(exportAcademyProgress(record, pack));
    assert.equal(exported.drafts[activityId].source, source);
    assert.ok(exported.provenance.licenseTexts['brickwright-bsd-3-clause']);
});

test('a recovery owner is rechecked at the locked write boundary and refusal changes no bytes', async () => {
    const storage = memory();
    const record = fresh();
    let release;
    const wait = new Promise(resolve => { release = resolve; });
    let current = true;
    let published = false;
    const pending = saveAcademyProgress(storage, record, {
        locks: {request: async (_name, callback) => { await wait; return callback(); }},
        canCommit: () => current,
        onCommit: () => { published = true; }
    });
    current = false;
    release();
    const result = await pending;
    assert.equal(result.ok, false);
    assert.equal(result.error, 'recovery-stale');
    assert.equal(storage.getItem(key), null);
    assert.equal(published, false);
});

test('recovery publication follows successful readback in the same lock turn and never runs after failed readback', async () => {
    const storage = memory();
    const order = [];
    let published;
    const result = await saveAcademyProgress(storage, fresh(), {
        locks: {request: async (_name, callback) => {
            order.push('locked');
            const value = callback();
            order.push('lock-callback-returned');
            return value;
        }},
        canCommit: () => { order.push('owner-checked'); return true; },
        onCommit: record => {
            assert.equal(storage.getItem(key), JSON.stringify(record));
            published = record;
            order.push('published');
        }
    });
    assert.equal(result.ok, true);
    assert.equal(published, result.record);
    assert.deepEqual(order, ['locked', 'owner-checked', 'published', 'lock-callback-returned']);
    const unstable = memory();
    unstable.setItem = (name, value) => unstable.values.set(name, value + ' ');
    let called = false;
    assert.equal((await saveAcademyProgress(unstable, fresh(), {locks: locks(), onCommit: () => { called = true; }})).ok, false);
    assert.equal(called, false);
});

test('a maximal local revision is preserved without writing an unsafe successor', async () => {
    const storage = memory();
    const record = {...fresh(), revision: Number.MAX_SAFE_INTEGER};
    storage.setItem(key, JSON.stringify(record));
    const before = storage.getItem(key);
    assert.equal((await saveAcademyProgress(storage, record, {locks: locks()})).ok, false);
    assert.equal(storage.getItem(key), before);
});
