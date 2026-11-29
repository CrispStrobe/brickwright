// SPDX-License-Identifier: BSD-3-Clause
import {writeFileSync, readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {compileSource} from './repo/src/compiler/index.mjs';
import {createNativeSession, createWasmSession} from '../../crispbasic-audit/src/index.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
process.env.TMPDIR = `${root}tmp`;
const referenceRoot = fileURLToPath(new URL('../../crispbasic-audit/', import.meta.url));
const cases = [
    ['literal-minus', 'PRINT "a"-1'],
    ['literal-plus-negative', 'PRINT "a"+-1'],
    ['concatenation-minus', 'PRINT "a"+"b"-1'],
    ['concatenation-right-parentheses', 'PRINT "a"+("b"-1)'],
    ['parenthesized-string-minus', 'PRINT ("a")-1'],
    ['parenthesized-subtraction', 'PRINT ("a"-1)'],
    ['string-variable-minus', 'a$="a"\nPRINT a$-1'],
    ['string-array-minus', 'DIM a$(1)\na$(1)="a"\nPRINT a$(1)-1'],
    ['string-builtin-minus', 'PRINT LEFT$("abc",1)-1'],
    ['numeric-builtin-minus', 'PRINT LEN("abc")-1'],
    ['plain-function-string-minus', 'PRINT FNvalue-1\nEND\nDEF FNvalue="a"'],
    ['dollar-function-number-minus', 'PRINT FNvalue$-1\nEND\nDEF FNvalue$=5'],
    ['function-branch-string', 'PRINT FNvalue(1)-1\nEND\nDEF FNvalue(n)\nIF n THEN ="a"\n=5'],
    ['function-branch-number', 'PRINT FNvalue(0)-1\nEND\nDEF FNvalue(n)\nIF n THEN ="a"\n=5'],
    ['function-branch-both', 'PRINT FNvalue(1)-1\nPRINT FNvalue(0)-1\nEND\nDEF FNvalue(n)\nIF n THEN ="a"\n=5'],
    ['comparison-right-string-minus', 'PRINT "a"="a"-1'],
    ['comparison-right-string-multiply', 'PRINT "a"="a"*2'],
    ['comparison-parentheses-minus', 'PRINT ("a"="a")-1'],
    ['comparison-not-equal-minus', 'PRINT "a"<>"b"-1'],
    ['comparison-right-concat-minus', 'PRINT "a"="a"+""-1'],
    ['comparison-numeric-right', 'PRINT 1=2-1'],
    ['concatenation-unary-right', 'PRINT "a"+-FNvalue\nEND\nDEF FNvalue\nPRINT "side"\n=1'],
    ['minus-side-effect', 'PRINT "a"-FNvalue\nEND\nDEF FNvalue\nPRINT "side"\n=1'],
    ['minus-power', 'PRINT "a"-2^2'],
    ['minus-multiplication', 'PRINT "a"-2*3'],
    ['minus-comparison', 'PRINT "a"-1=0'],
    ['string-multiply', 'PRINT "a"*2'],
    ['string-power', 'PRINT "a"^2'],
    ['string-and', 'PRINT "a" AND 1'],
    ['string-shift', 'PRINT "a"<<1'],
    ['numeric-minus-string', 'PRINT 1-"a"'],
    ['string-concat-number', 'PRINT "a"+1'],
    ['assignment-minus', 'a$="a"-1\nPRINT a$'],
    ['argument-minus', 'PRINT LEN("a"-1)'],
    ['separated-negative', 'PRINT "a";-1'],
];
const results = [];
for (const [name, body] of cases) {
    const source = `${body}\nEND\n`;
    const row = {name, source, backends: []};
    for (const backend of ['native', 'wasm']) {
        const session = backend === 'native'
            ? createNativeSession({executable: `${referenceRoot}.build/crispbasic-native`, timeoutMs: 2000})
            : createWasmSession({moduleURL: new URL(`${referenceRoot}.build/wasm/crispbasic.mjs`, 'file:'), timeoutMs: 2000});
        let reference;
        try {
            const run = await session.run(source, {filename: `${name}.bas`});
            reference = {status: run.status, exitCode: run.exitCode, text: run.text, error: run.error};
        } finally {await session.dispose();}
        let compiled;
        try {
            const c = compileSource(source, {filename: `${name}.bas`, numericProfile: backend === 'native' ? 'native-bbcsdl' : 'binary64'}).c;
            const path = `${root}generated/${name}-${backend}`;
            writeFileSync(`${path}.c`, c);
            const build = spawnSync('gcc', ['-std=c99', '-O2', `${path}.c`, '-lm', '-o', path], {encoding: 'utf8', timeout: 30000});
            if (build.status !== 0) throw new Error(build.stderr);
            const run = spawnSync(path, [], {encoding: 'latin1', timeout: 2000});
            compiled = {status: run.status, text: run.stdout, stderr: run.stderr, error: run.error?.message};
        } catch (e) {compiled = {status: 'refused', error: e.message};}
        row.backends.push({backend, reference, compiled});
    }
    results.push(row);
    console.log(JSON.stringify(row));
    writeFileSync(`${root}results.json`, JSON.stringify({compilerSha256: createHash('sha256').update(readFileSync(`${root}repo/src/compiler/index.mjs`)).digest('hex'), cases: results}, null, 2));
}
