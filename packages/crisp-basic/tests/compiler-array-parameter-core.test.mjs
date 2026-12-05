// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const integerSource = 'DIM a%(1,2)\na%()=1,2,3,4,5,6\nPROCchange(a%(),a%())\n' +
    'PRINT ;SUM(a%())\nEND\nDEF PROCchange(x%(),y%())\nx%(1,2)+=10\n' +
    'PRINT ;DIM(y%());":";DIM(y%(),2);":";SUM(y%())\nENDPROC\n';

async function sanitized(t, source, numericProfile) {
    const directory = await workspace(t);
    const input = join(directory, 'array-parameter.c'), binary = join(directory, 'array-parameter');
    await writeFile(input, compileSource(source, {numericProfile}).c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
            '-fno-sanitize-recover=all', input, '-lm', '-o', binary],
        {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    // Process-lifetime globals are deliberately retained by the compiled
    // runtime. Address/undefined-behavior checks exercise live ownership.
    const result = spawnSync(binary, [], {encoding: 'utf8', timeout: 5000,
        env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr);
    return result;
}

test('all 21 C99 targets emit aliased array parameters through the shared parser', () => {
    const targets = listCompilerTargets().filter(target => target.numericProfile !== 'portable-integer');
    assert.equal(targets.length, 21);
    for (const target of targets) {
        const result = compileSource(integerSource, {target: target.id});
        assert.equal(result.metadata.target, target.id);
        assert.equal(result.metadata.numericProfile, target.numericProfile);
        assert.equal(result.metadata.independentImplementation, true);
        assert.equal(result.metadata.interpreterEmbedded, false);
    }
});

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    test(`${numericProfile}: array aliases run with address and undefined-behavior checks`, async t => {
        const result = await sanitized(t, integerSource, numericProfile);
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, '2:2:31\r\n31\r\n');
        assert.equal(result.stderr, '');
    });
    test(`${numericProfile}: later argument allocations survive earlier formal rebinding`, async t => {
        const source = 'DIM a$(0)\na$()="a"\nFOR i%=1 TO 80\n' +
            'PROCouter(a$(),FNmake$,p$())\nNEXT\nPRINT a$(0)\nEND\n' +
            'DEF FNmake$\nDIM p$(0)\np$()="b"\n="!"\n' +
            'DEF PROCouter(p$(),tag$,q$())\np$(0)=q$(0)+tag$\n' +
            'LOCAL q$()\nDIM q$(0)\nq$()="discard"\nENDPROC\n';
        const result = await sanitized(t, source, numericProfile);
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, 'b!\r\n');
        assert.equal(result.stderr, '');
    });
    test(`${numericProfile}: recursive LOCAL string ownership survives forwarding and shadows`, async t => {
        const source = 'FOR i%=1 TO 40\na$=FNouter$(4)\nNEXT\nPRINT a$\nEND\n' +
            'DEF FNouter$(n%)\nLOCAL a$()\nDIM a$(1)\na$()="x","!"\n' +
            'IF n%>0 THEN a$(0)=FNouter$(n%-1)\n=FNborrow$(a$())\n' +
            'DEF FNborrow$(x$())\nLOCAL y$\ny$=SUM(x$())\n' +
            'LOCAL x$()\nDIM x$(2)\nx$()="discard"\n=y$\n';
        const result = await sanitized(t, source, numericProfile);
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, 'x!!!!!\r\n');
        assert.equal(result.stderr, '');
    });
    test(`${numericProfile}: nested LOCAL allocation expires while existing array aliases stay alive`, async t => {
        const source = 'DIM a$(0)\na$()="original"\nFOR i%=1 TO 80\n' +
            'PROCborrow(a$())\nNEXT\nPRINT SUM(a$())\nEND\n' +
            'DEF PROCborrow(x$())\nLOCAL a$()\nPROCmake\n' +
            'DIM a$(1)\na$()="discard"\nIF SUM(x$())<>"original" ERROR 1,"lost alias"\nENDPROC\n' +
            'DEF PROCmake\nDIM a$(0)\na$()="temporary"\nENDPROC\n';
        const result = await sanitized(t, source, numericProfile);
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, 'original\r\n');
        assert.equal(result.stderr, '');
    });
}

test('array parameters keep unsupported actual operand forms explicit', () => {
    for (const argument of ['a%', 'a%(0)', '(a%())', 'a%()+b%()', 'FNvalue', '1', 'a% ()']) {
        const source = `DIM a%(1),b%(1)\na%=1\nPROCtake(${argument})\nEND\n` +
            'DEF PROCtake(x%())\nENDPROC\nDEF FNvalue\n=1\n';
        assert.throws(() => compileSource(source, {filename: 'array-argument-boundary.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.filename, 'array-argument-boundary.bas');
            assert.equal(error.line, 3);
            return true;
        }, argument);
    }
    assert.throws(() => compileSource('DIM a%(0)\nPROCtake(a%())\nEND\n' +
        'DEF PROCtake(x%)\nENDPROC\n'), CompileError);
});

test('array formal declarations require whole named arrays and distinct bindings', () => {
    for (const parameters of ['x%(1)', 'x%(0,1)', 'x%(),x%()', 'x%,x%', 'RETURN x%(1)']) {
        assert.throws(() => compileSource(`END\nDEF PROCtake(${parameters})\nENDPROC\n`,
            {filename: 'array-formal-boundary.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.filename, 'array-formal-boundary.bas');
            assert.equal(error.line, 2);
            return true;
        }, parameters);
    }
});

test('whole-array SWAP involving a formal retains an explicit lifetime boundary', () => {
    for (const statement of ['SWAP x%(),b%()', 'SWAP b%(),x%()']) {
        assert.throws(() => compileSource('DIM a%(0),b%(0)\nPROCtake(a%())\nEND\n' +
            `DEF PROCtake(x%())\n${statement}\nENDPROC\n`), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.line, 5);
            return true;
        });
    }
});

test('binary64 int64 array parameters compile and keep the board refusal', () => {
    const source = 'DIM a%%(0)\nPROCtake(a%%())\nEND\nDEF PROCtake(x%%())\nx%%(0)=1\nENDPROC\n';
    compileSource(source, {numericProfile: 'binary64'});
    assert.throws(() => compileSource(source, {target: 'pico'}), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'target-precision');
        return true;
    });
});

test('array formal declarations retain the existing continued DEF boundary', () => {
    assert.throws(() => compileSource('END\nDEF PROCtake(x%(\\\n\\))\nENDPROC\n'), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'unsupported-continuation');
        assert.equal(error.line, 2);
        return true;
    });
});
