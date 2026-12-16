// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileAppSource} from '../src/compiled-app-source.mjs';
import {CompileError, compileSource} from '../src/compiler/index.mjs';

const descriptor = Object.freeze({entry: 'app/main.bas', profile: 'bbc-aot-v1', target: 'linux-x64',
    numericProfile: 'binary64', encoding: 'latin1',
    capabilities: ['bbc.vdu', 'bbc.keyboard', 'bbc.mouse', 'bbc.sound', 'clock']});
const compile = (source, overrides = {}) => compileAppSource(source, {...descriptor, ...overrides});

test('admitted app source emits the existing native binary64 compiler unit and static host requirements', () => {
    const source = 'MODE 8\nGCOL 0,1\nMOVE 0,0:DRAW 50,50\nPRINT POINT(2,2)\n' +
        'MOUSE x%,y%,b%\nk$=INKEY$(0)\nSOUND 1,-15,100,1\nWAIT 1\nEND\n';
    const result = compile(source);
    assert.equal(result.c, compileSource(source, {filename: descriptor.entry, target: 'native',
        numericProfile: 'binary64', allowNativeGraphics: true}).c);
    assert.deepEqual(result.requirements, {
        capabilities: ['bbc.keyboard', 'bbc.mouse', 'bbc.sound', 'bbc.vdu', 'clock'],
        graphics: {abi: 1, revision: 1, operations: [1, 3, 5, 6, 7]}, input: 'none', lifecycle: 'process'
    });
    assert.equal(result.metadata.interpreterEmbedded, false);
    assert.equal(result.metadata.numericProfile, 'binary64');
    assert.equal(result.metadata.graphicsTransport, 'native-pipe');
});

test('console source still requires VDU while arrays, procedures, exact integers and strings retain compiler semantics', () => {
    const source = 'DIM a%(2)\na%(0)=7\nx%%=9007199254740993\n' +
        'PROCshow(a%(0),x%%,"caf\u00e9")\nEND\nDEF PROCshow(n%,v%%,s$)\nPRINT n%;v%%;s$\nENDPROC\n';
    const result = compile(source, {capabilities: ['bbc.vdu']});
    assert.deepEqual(result.requirements.capabilities, ['bbc.vdu']);
    assert.deepEqual(result.requirements.graphics.operations, []);
    assert.equal(result.requirements.input, 'none');
    assert.equal(result.metadata.graphicsHostABI, undefined);
    assert.equal(result.metadata.procedures, 1);
    assert.equal(result.metadata.arrays, 1);
    assert.throws(() => compile('END\n', {capabilities: []}), {code: 'missing-app-capability', line: 1, column: 1});
});

test('required capabilities are inferred through uncalled definitions and nested expressions', () => {
    const source = '10 REM declarations\n20 END\n30 DEF FNunused\n40 IF TRUE THEN =INKEY(0) ELSE =0\n';
    assert.throws(() => compile(source, {capabilities: ['bbc.vdu']}), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'missing-app-capability');
        assert.equal(error.filename, descriptor.entry);
        assert.equal(error.line, 4);
        assert.equal(error.basicLine, 40);
        assert.equal(error.column, 16);
        assert.match(error.message, /bbc\.keyboard/);
        return true;
    });
    assert.deepEqual(compile(source).requirements.graphics.operations, [3]);
});

test('screen GET and WIDTH use VDU, keyboard GET and INPUT require keyboard, and TIME requires clock', () => {
    const screen = compile('PRINT GET(1,2);GET$(3,4);POS;VPOS;WIDTH("abc")\n', {capabilities: ['bbc.vdu']});
    assert.deepEqual(screen.requirements.graphics, {abi: 1, revision: 2, operations: [13, 14, 15, 16]});
    assert.equal(compile('INPUT "Name: " a$\n').requirements.input, 'byte-stream');
    assert.deepEqual(compile('INPUT "Name: " a$\n').requirements.graphics.operations, []);
    for (const source of ['PRINT GET\n', 'PRINT GET$\n', 'INPUT a$\n'])
        assert.throws(() => compile(source, {capabilities: ['bbc.vdu']}), {code: 'missing-app-capability'});
    for (const source of ['PRINT TIME\n', 'TIME=5\n', 'WAIT 1\n']) {
        assert.throws(() => compile(source, {capabilities: ['bbc.vdu']}), error =>
            error.code === 'missing-app-capability' && /clock/.test(error.message));
        assert.ok(compile(source).requirements.capabilities.includes('clock'));
    }
});

test('sound and mouse operations require only their declared capability in addition to VDU', () => {
    const source = 'MOUSE ON 1\nMOUSE OFF\nMOUSE TO 1,2\nSOUND OFF\n' +
        'ENVELOPE 1,1,1,1,1,1,1,1,1,1,1,1,1,1\n';
    assert.deepEqual(compile(source).requirements.graphics.operations, [8, 9, 10, 11, 12]);
    assert.throws(() => compile('SOUND 1,-15,20,1\n', {capabilities: ['bbc.vdu']}), error =>
        error.code === 'missing-app-capability' && /bbc\.sound/.test(error.message));
    assert.throws(() => compile('MOUSE a%,b%,c%\n', {capabilities: ['bbc.vdu']}), error =>
        error.code === 'missing-app-capability' && /bbc\.mouse/.test(error.message));
});

test('every RND form declares clock, including explicit seeds and calls in uncalled functions', () => {
    for (const expression of ['RND', 'RND(0)', 'RND(1)', 'RND(-100)']) {
        const source = `10 REM header\n200 PRINT ${expression}\n`;
        assert.throws(() => compile(source, {capabilities: ['bbc.vdu']}), error => {
            assert.equal(error.code, 'missing-app-capability');
            assert.equal(error.line, 2);
            assert.equal(error.basicLine, 200);
            assert.equal(error.column, 8);
            assert.match(error.message, /clock/);
            return true;
        });
        assert.deepEqual(compile(source).requirements.capabilities, ['bbc.vdu', 'clock']);
        assert.deepEqual(compile(source).requirements.graphics.operations, []);
    }
    assert.throws(() => compile('END\nDEF FNunused=RND(-100)\n', {capabilities: ['bbc.vdu']}),
        {code: 'missing-app-capability', line: 2, column: 14});
});

test('INKEY admits literal key checks and timeouts with safe integer conversion', () => {
    for (const name of ['INKEY', 'INKEY$']) {
        for (const argument of ['-255', '-1', '0', '10', '1E3', '((+10))', '((-1))', '2147483647']) {
            const result = compile(`PRINT ${name}(${argument})\n`, {capabilities: ['bbc.vdu', 'bbc.keyboard']});
            assert.deepEqual(result.requirements.capabilities, ['bbc.keyboard', 'bbc.vdu']);
            assert.deepEqual(result.requirements.graphics.operations, [3]);
            assert.equal(result.metadata.graphicsHostABI, 1);
        }
    }
});

test('INKEY identity cannot enter through grouping, arithmetic, variables, fractions or signed32 wrapping', () => {
    for (const name of ['INKEY', 'INKEY$']) {
        for (const argument of ['-256', '((-256))', '-128*2', 'n%', '-257', '0.5', '4294967040',
            '-4294967552', '2147483648', 'FNvalue', 'ABS(n%)']) {
            const source = `10 n%=-256\n200 PRINT ${name}(${argument})\n300 END\n400 DEF FNvalue=-256\n`;
            assert.throws(() => compile(source), error => {
                assert.equal(error.code, 'unsupported-app-feature', `${name}(${argument})`);
                assert.equal(error.line, 2);
                assert.equal(error.basicLine, 200);
                assert.equal(error.column, 8);
                assert.match(error.message, /requires a literal integer from -255 to 2147483647/);
                return true;
            });
        }
    }
    // Having another graphical operation must not change this policy.
    assert.throws(() => compile('PRINT POINT(1,2);INKEY(-256)\n'), {code: 'unsupported-app-feature'});
});

test('ON ERROR adds the Escape reporting operation without admitting asynchronous event traps', () => {
    const result = compile('ON ERROR PRINT ERR:END\nPRINT POINT(1,2)\nEND\n');
    assert.deepEqual(result.requirements.graphics, {abi: 1, revision: 4, operations: [1, 21]});
    assert.deepEqual(result.requirements.capabilities, ['bbc.vdu']);
    for (const source of ['ON TIME PRINT "tick"\n', 'ON CLOSE OFF\n', 'ON MOUSE PRINT "click"\n'])
        assert.throws(() => compile(source), {code: 'unsupported-app-feature'});
});

test('unsupported app features retain source and BASIC locations and never emit a fallback', () => {
    const features = [
        'SYS "SDL_GetTicks" TO t%', 'OSCLI "REFRESH"', '*REFRESH', '*LOWERCASE OFF',
        'x$=EVAL("\"\"a\"\"")', 'CHAIN "child.bbc"', 'RUN', 'RUN "child.bbc"',
        'INSTALL "library"', 'PRINT PAGE', 'HIMEM=65536', 'PRINT TIME$',
        'f%=OPENOUT("saved.txt")', 'PRINT#1,"saved"', 'INPUT#1,a$', 'PRINT GET$#1',
        'PRINT @dir$', 'PRINT @platform%', 'PRINT @vdu%', 'DIM raw% 32', 'PRINT ?65536',
        'CALL 65536', '[ OPT 0 : NOP ]', 'PROCpinMode(13,"output")', 'PROCdelay(20)',
        'PRINT FNmillis', 'PRINT FNdigitalRead(1)', 'PRINT INKEY(-256)'
    ];
    for (const feature of features) {
        assert.throws(() => compile(`10 REM header\n200 ${feature}\n300 END\n`), error => {
            assert.ok(error instanceof CompileError, feature);
            assert.equal(error.code, 'unsupported-app-feature', `${feature}: ${error.message}`);
            assert.equal(error.filename, descriptor.entry, feature);
            assert.equal(error.line, 2, feature);
            assert.equal(error.basicLine, 200, feature);
            assert.ok(error.column >= 1, feature);
            assert.equal(error.diagnostics[0].code, error.code, feature);
            return true;
        }, feature);
    }
});

test('rejections inspect branches and procedure bodies rather than only executed top-level code', () => {
    for (const source of [
        'IF FALSE THEN OSCLI "REFRESH"\nEND\n',
        'END\nDEF PROCunused\nPRINT EVAL("x")\nENDPROC\n',
        'ON ERROR OSCLI "REFRESH"\nEND\n',
        'IF TRUE THEN\nPRINT "ok"\nELSE\nPRINT @dir$\nENDIF\n'
    ]) assert.throws(() => compile(source), {code: 'unsupported-app-feature'});
});

test('comments, literal strings, DATA and legal keyword-like names do not request capabilities or trigger feature refusals', () => {
    const source = 'REM SYS OSCLI EVAL CHAIN RUN OPENOUT TIME$\n' +
        'PRINT "SYS EVAL @dir$ OPENOUT TIME$ SOUND MOUSE INKEY"\n' +
        'DATA "EVAL",SYS,CHAIN\nREAD a$,b$,c$\n' +
        'PAGEfoo=1:TIMEfoo=2:POSfoo=3:RUNfoo=4\n' +
        'PRINT PAGEfoo+TIMEfoo+POSfoo+RUNfoo\nEND\n';
    assert.deepEqual(compile(source, {capabilities: ['bbc.vdu']}).requirements.capabilities, ['bbc.vdu']);
});

test('ordinary user routines may shadow the board extension names', () => {
    const source = 'PROCdelay(3)\nPRINT FNmillis\nEND\nDEF PROCdelay(n)\nPRINT n\nENDPROC\nDEF FNmillis=7\n';
    assert.deepEqual(compile(source, {capabilities: ['bbc.vdu']}).requirements.capabilities, ['bbc.vdu']);
});

test('syntax and encoding failures keep the compiler diagnostic instead of becoming profile or SDK failures', () => {
    assert.throws(() => compile('IF THEN\n'), error => error instanceof CompileError && error.code === 'unsupported-syntax');
    assert.throws(() => compile('PRINT "\u20ac"\n'), {code: 'unsupported-character', line: 1, column: 8});
    assert.throws(() => compile('PRINT FNmissing\n'), {code: 'undefined-procedure'});
});

test('a direct source API call cannot select another numeric, target or encoding profile', () => {
    for (const override of [{profile: 'hybrid'}, {target: 'windows-x64'}, {numericProfile: 'native-bbcsdl'},
        {encoding: 'utf8'}, {capabilities: null}, {entry: null}])
        assert.throws(() => compile('PRINT 1\n', override), TypeError);
});
