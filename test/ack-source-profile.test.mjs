// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {ackBasicSourceDiagnostic, assertAckSourceProfile}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack-source-profile.js';
import {prepareCompiledBasic} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';

const basic = ackRouteFor('ack-basic', 'z80', 'cpm');
const cpmC = ackRouteFor('c', 'z80', 'cpm');
const unavailable = () => assert.fail('refused source reached a compiler or transport');

test('BBC procedure, graphics and portable runtime errors retain physical and BASIC locations', async () => {
    for (const [statement, feature, reason] of [
        ['PROChello(1)', 'PROCHELLO', /procedures/],
        ['DEF PROChello', 'PROCHELLO', /procedures/],
        ['DEFPROChello', 'PROCHELLO', /procedures/],
        ['ENDPROC', 'ENDPROC', /procedures/],
        ['VDU 19,1,1,0,0,0', 'VDU', /graphics/],
        ['VDU31,2,4', 'VDU31', /graphics/],
        ['PROCdigitalWrite(13,1)', 'PROCDIGITALWRITE', /pin\/timing/],
        ['PRINT FNmillis', 'FNMILLIS', /pin\/timing/],
        ['PRINT FNdigitalRead(1)', 'FNDIGITALREAD', /pin\/timing/],
        ['DEF FNtwice(x)', 'FNTWICE', /multiline FN/],
        ['DEFFNtwice(x)', 'FNTWICE', /multiline FN/]
    ]) {
        const source = `100 REM authored source\r\n\r\n500  ${statement}\r\n600 END`;
        for (const options of [{loadCompiler: unavailable}, {url: '/compile', fetcher: unavailable}]) {
            await assert.rejects(compileAck(source, basic, {...options, filename: 'original.bas'}), error => {
                assert.equal(error.code, 'ack-basic-dialect');
                assert.equal(error.filename, 'original.bas');
                assert.equal(error.line, 3);
                assert.equal(error.column, 6 + statement.toUpperCase().indexOf(feature));
                assert.equal(error.basicLine, 500);
                assert.equal(error.feature, feature);
                assert.match(error.message, reason);
                assert.match(error.message, /original\.bas:3:\d+ \(BASIC line 500\)/);
                assert.match(error.message, /Select BBC BASIC \/ CrispBASIC/);
                assert.equal(error.diagnostics[0].line, 3);
                return true;
            });
        }
        assert.ok(source.endsWith('600 END'), 'validation retains the caller’s exact source bytes');
    }
});

test('comments, DATA, quoted text and ACK variable names do not become BBC constructs', () => {
    const source = [
        '10 REM PROCfoo FNmillis VDU',
        '20 REMark FNmillis',
        '30 PRINT "PROCfoo"; "VDU"; "FNmillis"',
        '40 DATA PROCfoo,VDU,FNmillis,"x:y"',
        '50 PROCvalue=1:VDU=2:PRINT PROCvalue;VDU',
        "60 PRINT 42 ' PROCfoo FNmillis VDU"
    ].join('\n');
    assert.equal(ackBasicSourceDiagnostic(source), null);
    assert.equal(ackBasicSourceDiagnostic('10 REM comment:PROCfoo').feature, 'PROCFoo'.toUpperCase());
    assert.equal(ackBasicSourceDiagnostic('10 DATA "PROCfoo:VDU":VDU 19').feature, 'VDU');
    assert.equal(ackBasicSourceDiagnostic('10 IF X THEN PROCfoo').feature, 'PROCFOO');
    assert.equal(ackBasicSourceDiagnostic('10 IF X THENPROCfoo').feature, 'PROCFOO');
    assert.equal(ackBasicSourceDiagnostic('10 ON X PROCfoo,PROCbar').feature, 'PROCFOO');
});

test('ACK single-expression DEF FN remains accepted, including user-owned names matching a helper', () => {
    for (const source of [
        '10 DEF FNA(X)=X+1\n20 PRINT FNA(41)\n30 END',
        '10 DEFFNA(X)=X+1\n20 PRINT FNA(41)\n30 END',
        '10 DEF FNadd(X,Y)=X+Y:PRINT FNadd(20,22)\n20 END',
        '10 PRINT FNmillis(41)\n20 END\n30 DEF FNmillis(X)=X+1',
        '10 DEF FNletter$="A"\n20 PRINT FNletter$\n30 END'
    ]) assert.equal(ackBasicSourceDiagnostic(source), null);
    const diagnostic = ackBasicSourceDiagnostic('10 PRINT FNanswer\n20 END\n30 DEF FNanswer\n40 =42');
    assert.equal(diagnostic.line, 3);
    assert.equal(diagnostic.basicLine, 30);
    assert.match(diagnostic.message, /single expression on the same line/);
});

test('ACK array assignments and ON selectors keep ordinary PROC and VDU variable names', () => {
    for (const source of [
        '10 DIM PROCvalue$(1)\n20 PROCvalue$(1)="ARRAY"\n30 PRINT PROCvalue$(1)\n40 END',
        '10 DIM PROCvalue$(1,2)\n20 IF 1 THEN PROCvalue$(1,2)="MATRIX"\n30 END',
        '10 PROCvalue$(index(1),LEN(")=:"))="nested"',
        '10 DIM VDU(1)\n20 VDU(1)=42\n30 END',
        '10 IF 1 THEN VDU(SQR(4))=42',
        '10 ON PROCvalue% GOTO 20,30',
        '10 ON 1+PROCvalue% GOSUB 20,30',
        '10 ON PROCvalue%(1) GOTO 20,30',
        '10 ON 1+PROCvalue% GOTO20,30',
        '10 ON 1+PROCvalue% GOSUB20,30'
    ]) assert.equal(ackBasicSourceDiagnostic(source), null, source);
});

test('BBC procedure and VDU calls remain diagnosed beside expressions and ELSE dispatch', () => {
    for (const [source, feature] of [
        ['10 PROCvalue(1=1)', 'PROCVALUE'],
        ['10 PROCvalue((1)', 'PROCVALUE'],
        ['10 DEF PROCvalue(1)=42', 'PROCVALUE'],
        ['10 VDU(1)', 'VDU'],
        ['10 IF 1 THEN PROCvalue(1,2)', 'PROCVALUE'],
        ['10 ON PROCvalue% PROCfirst,PROCsecond', 'PROCFIRST'],
        ['10 ON 1 PROCfirst ELSE GOTO 40', 'PROCFIRST'],
        ['10 ON 1 PROCfirst ELSE GOSUB40', 'PROCFIRST']
    ]) assert.equal(ackBasicSourceDiagnostic(source)?.feature, feature, source);
});

test('generated CrispBASIC C99 cannot enter ACK through either compiler transport', async () => {
    for (const target of ['native', 'pico', 'arduino-uno', 'wasm32-wasi', 'esp32']) {
        const source = `/* CrispBASIC C99 target: ${target} */\nint main(void) { return 0; }`;
        for (const options of [{loadCompiler: unavailable}, {url: '/compile', fetcher: unavailable}]) {
            await assert.rejects(compileAck(source, cpmC, options), error => {
                assert.equal(error.code, 'ack-crispbasic-profile');
                assert.equal(error.target, target);
                assert.equal(error.standard, 'C99');
                assert.match(error.message, /selected C99\/numeric-profile toolchain/);
                return true;
            });
        }
    }
});

test('only the explicitly qualified compact CP/M-8080 C handoff reaches ACK', () => {
    const source = '/* CrispBASIC C89 target: cpm8080 */\nint main(void) { return 0; }';
    assert.doesNotThrow(() => assertAckSourceProfile(source, cpmC));
    for (const route of [basic, ackRouteFor('c', 'i8086', 'msdos86'), ackRouteFor('c', 'z80', 'z80bench')]) {
        assert.throws(() => assertAckSourceProfile(source, route), {code: 'ack-crispbasic-profile'});
    }
    for (const target of ['cpmz80', 'msdos', 'unixv7', 'bk10dx', 'stc89c52rc']) {
        assert.throws(() => assertAckSourceProfile(source.replace('cpm8080', target), cpmC),
            {code: 'ack-crispbasic-profile'});
    }
    assert.doesNotThrow(() => assertAckSourceProfile('int main(void) { return 0; }', cpmC));
});

test('actual CrispBASIC output retains its C99 or compact C89 profile at the ACK boundary', async () => {
    const loadCompiler = () => import('../packages/crisp-basic/src/compiler/index.mjs');
    for (const device of ['native', 'pico', 'arduino-uno', 'cpm8080']) {
        const built = await prepareCompiledBasic({source: '10 PRINT 42\n20 END', device, loadCompiler,
            baseURL: 'https://example.invalid/static/crispbasic-compiler/'});
        if (device === 'cpm8080') {
            assert.equal(built.standard, 'C89');
            assert.doesNotThrow(() => assertAckSourceProfile(built.c, cpmC));
        } else {
            assert.equal(built.standard, 'C99');
            assert.throws(() => assertAckSourceProfile(built.c, cpmC), {code: 'ack-crispbasic-profile'});
        }
    }
});
