// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import test from 'node:test';
import {workspace, build} from './compiler-regression-helpers.mjs';

export const compilerInputPromptCases = [
    ['leading newline + prompt', 'INPUT\'"BET";M\nPRINT M\nEND\n', '42\n', '\r\nBET? \r\n        42\r\n'],
    ['two prompts ; , ;', 'INPUT"W";H," L";V\nPRINT H;V\nEND\n', '10\n20\n', 'W? \r\n L? \r\n        1020\r\n'],
    ['two prompts comma', 'INPUT"W",H," L",V\nPRINT H;V\nEND\n', '10\n20\n', 'W? \r\n L? \r\n        1020\r\n'],
    ['shared input line across two prompts', 'INPUT"W";H," L";V\nPRINT H;V\nEND\n', '10,20\n30\n', 'W? \r\n L        1020\r\n'],
    ['leading newline no string', 'INPUT\'A\nPRINT A\nEND\n', '7\n', '\r\n\r\n         7\r\n'],
    ['multiple newlines and prompts', 'INPUT\'\'"X";A\'\'"Y",B\nPRINT A;B\nEND\n', '3\n4\n', '\r\n\r\nX? \r\n\r\n\r\nY? \r\n         34\r\n'],
    ['INPUT LINE two prompts', 'INPUT LINE "A";A$,"B";B$\nPRINT A$;"|";B$\nEND\n', 'foo\nbar\n', 'A? \r\nB? \r\nfoo|bar\r\n'],
    ['no separator suppresses question mark', 'INPUT "X" A, B\nPRINT A;B\nEND\n', '1\n2\n', 'X\r\n\r\n         12\r\n'],
    ['semicolon after a promptless variable preserves suppressed questions', 'INPUT\'A;B\nPRINT ;A;",";B\nEND\n', '1\n2\n', '\r\n\r\n\r\n1,2\r\n'],
    ['semicolon after a prompted variable preserves suppressed questions', 'INPUT "X"A;B\nPRINT ;A;",";B\nEND\n', '1\n2\n', 'X\r\n\r\n1,2\r\n'],
    ['semicolon retains questions when enabled by the prompt', 'INPUT "X";A;B\nPRINT ;A;",";B\nEND\n', '1\n2\n', 'X? \r\n? \r\n1,2\r\n'],
    ['trailing newline after variable', 'INPUT "X";A\'\nPRINT A\nEND\n', '8\n', 'X? \r\n\r\n         8\r\n'],
    ['continued DIM and structure-array parameters retain shared-line INPUT prompt state', [
        'DIM rows{(1) qty%,\\', '\\tag$}',
        'PROCread(rows{()})',
        'PRINT ;DIM(rows{()});":";rows{(1)}.qty%;":";rows{(1)}.tag$',
        'END', 'DEF PROCread(items{()})',
        'INPUT "Qty";items{(1)}.qty%," Tag"items{(1)}.tag$', 'ENDPROC'
    ].join('\n') + '\n', '12,blue\n', 'Qty? \r\n Tag1:12:blue\r\n']
];

export function registerCompilerInputPrompts({name, createSession, numericProfile}) {
    for (const [label, source, input, expected] of compilerInputPromptCases) {
        test(`compiler INPUT prompts / BBCSDL ${name}: ${label}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(source, {filename: 'input-prompts.bas', input});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(expected, 'latin1'));
            const binary = await build(await workspace(t), source, [], numericProfile);
            const compiled = spawnSync(binary, [], {input: Buffer.from(input, 'latin1'), timeout: 5000});
            assert.ifError(compiled.error);
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.equal(compiled.stderr.length, 0);
        });
    }
}
