// SPDX-License-Identifier: BSD-3-Clause
// Execute the actual producer-URL assertions from the five official GUI drivers.
// This preflight regression does not launch the GUI or claim authoring success.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {parse} from 'acorn';

const drivers = [
    'verify-arcade-numeric-authoring-gui.mjs',
    'verify-arcade-event-authoring-gui.mjs',
    'verify-arcade-live-font-authoring-gui.mjs',
    'verify-arcade-owned-image-authoring-browser.mjs',
    'verify-arcade-controller-repeat-authoring-gui.mjs'
];
const observedRun = '46199315544';
const observedUrl = 'https://github.com/CrispStrobe/brickwright/actions/runs/' + observedRun;
const memberName = node => node?.type === 'Identifier' ? node.name :
    node?.type === 'MemberExpression' && !node.computed ?
        memberName(node.object) + '.' + memberName(node.property) : '';
const evaluate = (source, runUrl, runId = observedRun) =>
    new Script(source, {filename: 'actual-arcade-producer-url-assertion.mjs'})
        .runInNewContext({assert, receipt: {build: {runId, runUrl}}});

test('all producer-URL fixtures are drivers of the mandatory official Arcade job', () => {
    const workflow = readFileSync(new URL('../.github/workflows/build.yml', import.meta.url), 'utf8');
    const start = workflow.indexOf('  arcade-numeric-authoring:\n');
    assert.ok(start >= 0);
    const rest = workflow.slice(start + '  arcade-numeric-authoring:\n'.length);
    const end = rest.search(/^  [a-z][\w-]*:/m);
    const job = end < 0 ? rest : rest.slice(0, end);
    for (const name of drivers) {
        assert.ok(job.includes('run: node --import ./scripts/lib/register-gui-scope.mjs scripts/' + name), name);
    }
});

for (const name of drivers) {
    const source = readFileSync(new URL('../scripts/' + name, import.meta.url), 'utf8');
    const ast = parse(source, {ecmaVersion: 'latest', sourceType: 'module'});
    const statements = ast.body.filter(node => node.type === 'ExpressionStatement' &&
        node.expression.type === 'CallExpression' && memberName(node.expression.callee) === 'assert.equal' &&
        memberName(node.expression.arguments[0]) === 'receipt.build.runUrl');
    assert.equal(statements.length, 1, name + ': one unconditional exact run-URL assertion must remain');
    const statement = source.slice(statements[0].start, statements[0].end);

    test(name + ': accepts the official producer URL observed in hosted Build', () => {
        assert.doesNotThrow(() => evaluate(statement, observedUrl));
    });

    test(name + ': rejects a different repository, host or run identity', () => {
        const invalid = [
            'https://github.com/CrispStrobe/brickwright-lite/actions/runs/' + observedRun,
            'https://github.com/another-owner/brickwright/actions/runs/' + observedRun,
            'https://github.com/CrispStrobe/another-repository/actions/runs/' + observedRun,
            'https://example.invalid/CrispStrobe/brickwright/actions/runs/' + observedRun,
            observedUrl + '0',
            observedUrl + '#different-run',
            'http://github.com/CrispStrobe/brickwright/actions/runs/' + observedRun
        ];
        for (const runUrl of invalid) {
            assert.throws(() => evaluate(statement, runUrl), {code: 'ERR_ASSERTION'}, runUrl);
        }
        assert.throws(() => evaluate(statement, observedUrl, '46199315545'), {code: 'ERR_ASSERTION'});
    });

    test(name + ': restoring the former repository reproduces the hosted failure', () => {
        const old = statement.replace('/brickwright/actions/', '/brickwright-lite/actions/');
        assert.notEqual(old, statement, 'the control restores the previous repository in the actual assertion');
        assert.throws(() => evaluate(old, observedUrl), {code: 'ERR_ASSERTION'});
    });
}
