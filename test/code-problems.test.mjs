// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';
import pythonToPseudocode from '../overlay/scratch-gui/src/lib/sb3-creator-python.js';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {captureCodeProblemContext, sameCodeProblemContext, normalizeCodeProblems, CodeProblemsSession}
    from '../overlay/scratch-gui/src/lib/code-problems.js';

const contextFor = (source, language = 'pseudocode', overrides = {}) => captureCodeProblemContext({
    sourceIdentity: 'editor-1', revision: 1, source, language, profile: 'stage', filename: `lesson.${language}`,
    vm: {}, route: {}, document: {}, buffers: {}, ...overrides
});
const failed = run => {
    let error;
    try { run(); } catch (failure) { error = failure; }
    assert.ok(error instanceof Error, 'the real compiler must refuse this source');
    return error;
};
const normalize = (error, context, producer, options = {}) =>
    normalizeCodeProblems(error, context, {producer, sourceKind: 'authored', ...options});
const assertUnlocated = rows => {
    assert.ok(rows.length);
    assert.ok(rows.every(row => row.from === null && row.to === null && row.locationKind === null));
};
const pythonRefusal = sourceSpan => ({code: 'PYTHON_CONVERSION_UNSUPPORTED',
    diagnostics: [{code: 'python-floor-division', message: 'Keep Python division semantics.', sourceSpan}]});

test('real pseudocode refusal keeps every physical source line without inventing token columns', () => {
    const source = 'SPRITE Main:\r\nWHEN flag clicked:\r\n\tIF n = 1:\r\n\t\tsay 111\r\n';
    const error = failed(() => new Creator().parse(source));
    assert.equal(error.code, 'DIALECT_UNPARSED_LINES');
    const context = contextFor(source);
    const rows = normalize(error, context, 'pseudocode-to-blocks');
    assert.deepEqual(rows.map(row => row.line), [3, 4]);
    assert.deepEqual(rows.map(row => row.column), [null, null]);
    assert.deepEqual(rows.map(row => row.locationKind), ['line', 'line']);
    assert.match(rows[0].message, /malformed IF/);
    const display = source.replace(/\r\n?/g, '\n');
    assert.deepEqual(rows.map(row => display.slice(row.from, row.to)), ['\tIF n = 1:', '\t\tsay 111']);
    assert.deepEqual(rows.map(row => row.code), [error.code, error.code]);
    assert.equal(rows[0].sourceIdentity, context.sourceIdentity);
    assert.equal(rows[0].filename, context.filename);
    assert.notEqual(rows[0].id, rows[1].id);
});

test('real Python conversion reports preserve all statement spans in LF-normalized UTF-16 text', () => {
    const source = 'title = "😀"\r\nx = 5 // 2\r\nwhile x:\r\n    break\r\n';
    const error = failed(() => pythonToPseudocode(source));
    const context = contextFor(source, 'python');
    const rows = normalize(error, context, 'python-to-blocks');
    assert.deepEqual(rows.map(row => row.code), ['python-floor-division', 'python-break']);
    assert.deepEqual(rows.map(row => [row.line, row.column]), [[2, 1], [4, 5]]);
    const display = source.replace(/\r\n?/g, '\n');
    assert.deepEqual(rows.map(row => display.slice(row.from, row.to)), ['x = 5 // 2', 'break']);
    assert.equal(rows[0].from, display.indexOf('x ='));
    assert.ok(rows.every(row => row.locationKind === 'range' && row.producer === 'python-to-blocks'));
    assert.deepEqual(normalize(JSON.stringify(error), context, 'python-to-blocks'), rows);
    error.diagnostics[0].sourceSpan.start.line = 99;
    assert.equal(rows[0].line, 2, 'published rows own scalar positions rather than mutable producer data');
});

test('span boundaries accept multiline EOF positions and reject malformed coordinates without clamping', () => {
    const source = '😀x\r\nnext';
    const context = contextFor(source, 'python');
    const span = {start: {line: 1, column: 3}, end: {line: 2, column: 5}};
    const [valid] = normalize(pythonRefusal(span), context, 'python-to-blocks');
    assert.deepEqual([valid.from, valid.to], [2, 8]);
    assert.equal(source.replace(/\r\n?/g, '\n').slice(valid.from, valid.to), 'x\nnext');
    for (const bad of [
        {start: {line: 0, column: 1}, end: span.end},
        {start: {line: 1, column: 0}, end: span.end},
        {start: {line: 1, column: 5}, end: span.end},
        {start: {line: 1.5, column: 1}, end: span.end},
        {start: span.start, end: {line: 3, column: 1}},
        {start: span.start, end: {line: 2, column: 6}},
        {start: span.start, end: {line: 1, column: 1}},
        {start: span.start, end: {line: 2, column: Infinity}},
        {start: span.start}, null
    ]) assertUnlocated(normalize(pythonRefusal(bad), context, 'python-to-blocks'));
});

test('generated, foreign-file and wrong-language locations never become authored navigation', () => {
    const context = contextFor('x = 5 // 2', 'python');
    const error = pythonRefusal({start: {line: 1, column: 1}, end: {line: 1, column: 11}});
    const generated = normalize(error, context, 'python-to-blocks', {sourceKind: 'generated', filename: 'generated.py'});
    assertUnlocated(generated);
    assert.equal(generated[0].sourceKind, 'generated');
    assert.equal(generated[0].filename, 'generated.py');
    assert.equal(generated[0].line, 1);
    assertUnlocated(normalize(error, context, 'python-to-blocks', {filename: '../helper.py'}));
    assertUnlocated(normalize(error, {...context, language: 'c'}, 'python-to-blocks'));
    assertUnlocated(normalize(error, {...context, sourceIdentity: null}, 'python-to-blocks'));
    assertUnlocated(normalizeCodeProblems(error, context, {producer: 'python-to-blocks'}));

    const intermediate = {code: 'DIALECT_UNPARSED_LINES', lines: [{line: 1, reason: 'Unreadable generated statement'}]};
    const rows = normalize(intermediate, context, 'pseudocode-to-blocks');
    assertUnlocated(rows);
    assert.equal(rows[0].sourceKind, 'unknown', 'pseudocode intermediate lines are not Python source lines');
});

const ambiguousBasic = 'PRINT "before"\nPRINT FNmixed$(1)-1\nEND\nDEF FNmixed$(n%)\nIF n% THEN ="a"\n=5\n';

test('real unnumbered CrispBASIC diagnostics retain the actual compiler token column', () => {
    const context = contextFor(ambiguousBasic, 'basic', {filename: 'lesson.bas'});
    const error = failed(() => compileSource(ambiguousBasic, {filename: context.filename, target: 'native'}));
    assert.equal(error.name, 'CompileError');
    const [row] = normalize(error, context, 'crispbasic-compiler');
    assert.equal(row.code, 'ambiguous-function-boundary');
    assert.deepEqual([row.line, row.column, row.locationKind], [2, 18, 'point']);
    assert.equal(row.from, ambiguousBasic.indexOf('-1'));
    assert.equal(row.to, row.from);
});

test('real numbered CrispBASIC uses physical lines and conservatively omits prepared-body columns', () => {
    const source = ambiguousBasic.trimEnd().split('\n').map((line, i) => `${(i + 1) * 10} ${line}`).join('\r\n');
    const context = contextFor(source, 'basic', {filename: 'lesson.bas'});
    const error = failed(() => compileSource(source, {filename: context.filename, target: 'native'}));
    assert.equal(error.line, 2);
    assert.equal(error.basicLine, 20);
    assert.equal(error.column, 19, 'compiler columns exclude the explicit BASIC line number');
    const [row] = normalize(error, context, 'crispbasic-compiler');
    assert.deepEqual([row.line, row.column, row.locationKind], [2, null, 'line']);
    assert.equal(source.replace(/\r\n?/g, '\n').slice(row.from, row.to), '20 PRINT FNmixed$(1)-1');
    assert.equal(error.column, 19, 'normalization must preserve the raw error');
});

test('CrispBASIC source validation preserves physical columns but a stripped BOM remains line-only', () => {
    for (const prefix of ['', '\uFEFF']) {
        const source = `${prefix}PRINT "😀"\n`;
        const context = contextFor(source, 'basic', {filename: 'lesson.bas'});
        const error = failed(() => compileSource(source, {filename: context.filename, target: 'native'}));
        assert.equal(error.name, 'SourceError');
        const [row] = normalize(error, context, 'crispbasic-compiler');
        assert.equal(row.line, 1);
        assert.equal(row.locationKind, prefix ? 'line' : 'point');
        assert.equal(row.column, prefix ? null : 8);
        assert.equal(row.from, prefix ? 0 : source.indexOf('😀'));
    }
});

test('BASIC library, host, unknown-column and generated-C failures cannot impersonate an authored token', () => {
    const context = contextFor('PRINT 1\nEND', 'basic', {filename: 'lesson.bas'});
    const foreign = {name: 'CompileError', filename: 'library.bas', message: 'Unsupported library statement',
        line: 1, column: 2, diagnostics: [{filename: 'library.bas', line: 1, column: 2, message: 'Library error'}]};
    const rows = normalize(foreign, context, 'crispbasic-compiler');
    assertUnlocated(rows);
    assert.equal(rows[0].filename, 'library.bas');
    assert.equal(rows[0].column, 2, 'the foreign producer location remains readable');
    assertUnlocated(normalize({...foreign, filename: 'lesson.bas', diagnostics: null, kind: 'host'},
        context, 'crispbasic-compiler'));
    assertUnlocated(normalize({...foreign, filename: 'lesson.bas', diagnostics: null},
        context, 'crispbasic-compiler', {sourceKind: 'generated'}));
    const [uncertain] = normalize(Object.assign(new Error('Unqualified column convention'), {line: 1, column: 3}),
        context, 'crispbasic-compiler');
    assert.equal(uncertain.locationKind, 'line');
    assert.equal(uncertain.column, null);
});

test('ordinary failures keep readable text without treating message numbers as source locations', () => {
    const context = contextFor('say "ok"');
    for (const error of [new Error('main.c:1:2: link failed'), 'Transport refused',
        {message: 'Build refused', line: 1, column: 1}, {code: 'DIALECT_UNPARSED_LINES', lines: [null], message: 'Bad source'}]) {
        const rows = normalize(error, context, 'pseudocode-to-blocks');
        assertUnlocated(rows);
        assert.ok(rows[0].message.length);
    }
    assert.deepEqual(normalizeCodeProblems(null, context), []);
    assert.deepEqual(normalizeCodeProblems(new DOMException('Stopped', 'AbortError'), context), []);
});

test('qualified producer diagnostics preserve known severities and default malformed values to error', () => {
    const supplied = ['error', 'warning', 'info', 'hint', undefined, 'fatal', 'WARNING', null];
    const expected = ['error', 'warning', 'info', 'hint', 'error', 'error', 'error', 'error'];
    for (const [producer, language, code] of [
        ['python-to-blocks', 'python', 'PYTHON_CONVERSION_UNSUPPORTED'],
        ['crispbasic-compiler', 'basic', 'unsupported-syntax']
    ]) {
        const diagnostics = supplied.map(severity => ({message: 'Producer diagnostic', severity}));
        const rows = normalize({code, diagnostics}, contextFor('source', language), producer);
        assert.deepEqual(rows.map(row => row.severity), expected, producer);
        assertUnlocated(rows);
    }
});

test('captured contexts preserve immutable revisions and compare every ownership boundary strictly', () => {
    const input = {...contextFor('say "old"')};
    const context = captureCodeProblemContext(input);
    input.source = 'say "changed"';
    assert.equal(context.source, 'say "old"');
    assert.ok(sameCodeProblemContext(context, {...context}));
    assert.equal(sameCodeProblemContext(context, null), false);
    for (const key of ['vm', 'route', 'document', 'buffers']) {
        assert.equal(sameCodeProblemContext(context, {...context, [key]: {}}), false, key);
    }
    for (const key of ['sourceIdentity', 'source', 'language', 'profile', 'filename', 'revision']) {
        assert.equal(sameCodeProblemContext(context, {...context, [key]: `${context[key]}-new`}), false, key);
    }
});

test('Problems publication is repeatable and stale requests including late success never replace a newer batch', () => {
    const session = new CodeProblemsSession();
    const context = contextFor('say "ok"');
    const options = {producer: 'pseudocode-to-blocks', sourceKind: 'authored'};
    const first = session.begin(context);
    const failedBatch = session.publish(first, context, new Error('First failure'), options);
    assert.ok(session.isCurrent(failedBatch, context));
    assert.deepEqual(session.publish(first, context, new Error('First failure'), options), failedBatch);
    const second = session.begin(context);
    assert.equal(session.isCurrent(failedBatch, context), false);
    assert.equal(session.publish(first, context, null, options), null, 'late success must not clear the new request');
    assert.equal(session.publish(first, context, new Error('Late failure'), options), null);
    assert.equal(session.cancel(first), false, 'old BASIC cleanup must not cancel a newer conversion');
    const cleared = session.publish(second, context, null, options);
    assert.deepEqual(cleared.problems, []);
    assert.ok(session.isCurrent(cleared, context));
    assert.equal(session.publish(second, context, new DOMException('Stopped', 'AbortError'), options), null);
    assert.ok(session.isCurrent(cleared, context), 'ignored cancellation does not mutate current publication');
    assert.equal(session.cancel(second), true);
    assert.equal(session.isCurrent(cleared, context), false);
    assert.equal(session.publish(second, context, new Error('Late cancelled error'), options), null);
});

test('edits, edit/revert, route/profile replacement and explicit invalidation revoke Problems', () => {
    const session = new CodeProblemsSession();
    const context = contextFor('say "ok"');
    const ticket = session.begin(context);
    const batch = session.publish(ticket, context, new Error('Refused'));
    for (const changed of [
        {...context, source: 'say "new"', buffers: {}},
        {...context, buffers: {}, sourceIdentity: 'editor-3'},
        {...context, vm: {}}, {...context, document: {}}, {...context, route: {}},
        {...context, profile: 'other'}, {...context, language: 'python'}, {...context, revision: 2}
    ]) {
        assert.equal(session.isCurrent(batch, changed), false);
        assert.equal(session.publish(ticket, changed, new Error('Late reply')), null);
    }
    session.invalidate();
    assert.equal(session.isCurrent(batch, context), false);
    assert.equal(session.publish(ticket, context, null), null);
});
