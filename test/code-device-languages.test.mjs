import assert from 'node:assert/strict';
import {test} from 'node:test';
import {basicProfileChoices, basicProfileFor, basicProfilesFor, CIRCUIT_BASIC_DEVICES, CRISPBASIC_CIRCUIT_PROFILE, codeLanguageAvailable, hiddenCodeDrafts, picoBasicProfileForDialect, standaloneBasicDrafts} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {picoBasicCommands, picoBasicConsoleSpec} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-source.js';

const languages = ['pseudocode', 'python', 'javascript', 'c', 'basic', 'asm', 'forth', 'tcl', 'fe'];
const allowed = device => languages.filter(language => codeLanguageAvailable(language, device));

test('the selected machine exposes its supported languages', () => {
    assert.deepEqual(allowed(null), languages);
    for (const device of ['pico', 'z80', 'eater6502', 'i8086', 'riscv32', 'stc12c5a60s2', 'i80386']) {
        const expected = {
            pico: ['pseudocode', 'python', 'c', 'basic', 'asm'],
            z80: ['pseudocode', 'c', 'basic', 'asm', 'forth'],
            eater6502: ['pseudocode', 'c', 'basic', 'asm'],
            i8086: ['pseudocode', 'c', 'basic', 'asm', 'forth', 'tcl', 'fe'],
            riscv32: ['pseudocode', 'c', 'basic', 'asm', 'forth', 'tcl', 'fe'],
            stc12c5a60s2: ['pseudocode', 'c', 'asm'],
            i80386: ['c', 'basic']
        };
        assert.deepEqual(allowed(device), expected[device], device);
    }
});

test('BASIC profiles respect the selected machine and retain a compatible preference', () => {
    assert.deepEqual(basicProfilesFor('i8086').map(profile => profile.id), ['i8086', 'i8086-dos', 'i8086-ubasic', 'gwbasic-dos']);
    assert.equal(basicProfileFor('i8086', 'i8086-ubasic').id, 'i8086-ubasic');
    assert.equal(basicProfileFor('i8086', 'gwbasic-dos').standalone, true);
    assert.equal(basicProfileFor('eater6502', 'bbc').id, 'ms');
    assert.equal(basicProfileFor('z80', 'ms').id, 'bbc');
    assert.equal(basicProfileFor('pico', 'ms').id, 'pico-bbcbasic');
    assert.equal(basicProfileFor(null, 'pico-bbcbasic').id, 'crispbasic');
    assert.equal(basicProfileFor('pico', 'ms').dialect, 'bbc');
    assert.deepEqual(basicProfilesFor('pico').map(profile => profile.id), ['pico-bbcbasic', 'pico-piccolo', 'pico-stefan', 'pico-crispbasic', 'bbc-c99', 'crispbasic-circuit']);
    assert.equal(basicProfileFor('pico', 'pico-piccolo').media, 'piccolobasic-rp2040');
    assert.equal(codeLanguageAvailable('basic', 'pico', {remoteImages: false}), true, 'local C99 compilation does not fetch an interpreter image');
    assert.equal(basicProfileFor('pico', 'bbc-c99').compiled, true);
    assert.equal(basicProfileFor('pico', 'bbc-c99').media, undefined);
    assert.equal(basicProfileFor('arduino-uno', 'bbc').id, 'bbc-c99');
    assert.equal(codeLanguageAvailable('basic', 'arduino-uno'), true);
    assert.equal(basicProfileFor('stm32f030', 'ms').id, CRISPBASIC_CIRCUIT_PROFILE);
    assert.equal(codeLanguageAvailable('tcl', 'riscv32', {riscvHosted: false}), false);
    assert.equal(codeLanguageAvailable('asm', 'riscv32', {riscvHosted: false}), true);
    assert.deepEqual(allowed('spike'), ['pseudocode', 'python']);
});

test('CrispBASIC in app is a Scratch stage profile', () => {
    assert.equal(basicProfileFor(null, 'crispbasic').browser, true);
    for (const device of ['arduino-uno', 'arduino-nano', 'arduino-mega', 'pico', 'microbit',
        'calliopemini', 'stc12c5a60s2', 'stm32f030', 'i80386', 'spike']) {
        assert.ok(!basicProfilesFor(device).some(profile => profile.id === 'crispbasic'), device);
    }
});

test('CrispBASIC Circuit is a board profile and preserves any existing default', () => {
    for (const device of CIRCUIT_BASIC_DEVICES) {
        const profile = basicProfileFor(device, CRISPBASIC_CIRCUIT_PROFILE);
        assert.equal(profile.device, device);
        assert.equal(profile.browser, true);
        assert.equal(profile.circuitHost, true);
        assert.equal(profile.inApp, undefined, device);
        if (basicProfilesFor(device).some(option => !option.afterDefault)) {
            assert.notEqual(basicProfileFor(device).id, CRISPBASIC_CIRCUIT_PROFILE, device);
            assert.notEqual(basicProfileFor(device, 'crispbasic').id, CRISPBASIC_CIRCUIT_PROFILE, device);
        }
        assert.equal(basicProfileChoices(device).find(choice => choice.id === CRISPBASIC_CIRCUIT_PROFILE), profile, device);
        assert.equal(codeLanguageAvailable('basic', device, {remoteImages: false}), true, device);
    }
    assert.equal(basicProfileFor('arduino-uno', 'crispbasic').id, 'bbc-c99');
    assert.notEqual(basicProfileFor('microbit').id, CRISPBASIC_CIRCUIT_PROFILE);
    assert.equal(basicProfileFor('pico', 'bbc').id, 'pico-bbcbasic');
    assert.equal(basicProfileFor('pico', 'pico-stefan').id, 'pico-stefan');
    assert.equal(basicProfileFor('z80', 'bbc').id, 'bbc');
});

test('PicoBB receives a complete numbered listing and one RUN command', () => {
    assert.deepEqual(picoBasicCommands('10 PRINT 40+2\r\n20 END\n'), ['10 PRINT 40+2', '20 END', 'RUN']);
    assert.deepEqual(picoBasicCommands('  PRINT 42\n\n  END'), ['10 PRINT 42', '20 END', 'RUN']);
    assert.throws(() => picoBasicCommands('10 PRINT 42\nEND'), /every BASIC source line/);
    assert.throws(() => picoBasicCommands('PRINT "' + 'x'.repeat(240) + '"'), /240 characters/);
    assert.throws(() => picoBasicCommands('PRINT "λ"'), /printable ASCII/);
});

test('machine filtering keeps authored drafts and lets stale generated views regenerate', () => {
    const authored = {javascript: 'authored JS', python: 'old Python'};
    const buffers = {javascript: 'authored JS', python: 'new generated Python'};
    assert.deepEqual(hiddenCodeDrafts(authored, buffers, 'eater6502', 'pseudocode'), {javascript: 'authored JS'});
    assert.deepEqual(hiddenCodeDrafts(authored, buffers, null, 'pseudocode'), {});
});

test('PiccoloBASIC receives unnumbered lowercase source and keeps labels and string case', () => {
    assert.deepEqual(picoBasicCommands('entry:\r\nlet a=40\nprint "Keep Case ";a+2', 'piccolo'),
        ['entry:', 'let a=40', 'print "Keep Case ";a+2', 'RUN']);
    assert.throws(() => picoBasicCommands('10 print 42', 'piccolo'), /unnumbered/);
    assert.throws(() => picoBasicCommands('print 42\nNEW', 'piccolo'), /Remove RUN/);
    assert.throws(() => picoBasicCommands('rem filler\n'.repeat(400), 'piccolo'), /4095 ASCII/);
});

test('Stefan’s BASIC uses numbered lines and respects the UART editor limit', () => {
    assert.deepEqual(picoBasicCommands('INPUT A\nPRINT A*2', 'stefan'), ['10 INPUT A', '20 PRINT A*2', 'RUN']);
    assert.deepEqual(picoBasicCommands('30 GOTO 30', 'stefan'), ['30 GOTO 30', 'RUN']);
    assert.throws(() => picoBasicCommands('10 REM ' + 'x'.repeat(114), 'stefan'), /120 characters/);
});

test('the two standalone Pico editors retain independent drafts across conversions', () => {
    assert.equal(picoBasicProfileForDialect('stefan').id, 'pico-stefan');
    assert.equal(picoBasicProfileForDialect('bbc').standalone, undefined);
    const buffers = {basic: '10 PRINT "BBC"', 'pico-piccolo': 'print "Piccolo"', 'pico-stefan': '10 PRINT "Stefan"'};
    assert.deepEqual(standaloneBasicDrafts(buffers),
        {'pico-piccolo': 'print "Piccolo"', 'pico-stefan': '10 PRINT "Stefan"'});
});

test('ACK editors keep their machine targets when no compiler service is configured', () => {
    for (const language of ['pascal', 'modula2', 'ack-basic']) {
        assert.equal(codeLanguageAvailable(language, null), true);
        assert.equal(codeLanguageAvailable(language, 'i8086'), true);
        assert.equal(codeLanguageAvailable(language, 'z80'), true);
        assert.equal(codeLanguageAvailable(language, 'pico'), false);
    }
});

test('Pico BASIC refuses an unknown dialect before formatting or opening a serial console', () => {
    for (const dialect of ['missing', 'constructor', '__proto__']) {
        assert.throws(() => picoBasicCommands('PRINT 42', dialect), /Unknown Pico BASIC dialect/);
        assert.throws(() => picoBasicConsoleSpec(dialect), /Unknown Pico BASIC dialect/);
    }
});

test('Pico BASIC reports missing editor text without throwing a source method error', () => {
    assert.throws(() => picoBasicCommands(null), /Enter a BASIC program as text/);
});

test('PiccoloBASIC rejects direct commands in a listing regardless of case', () => {
    for (const command of ['run', 'new', 'LiSt']) {
        assert.throws(() => picoBasicCommands(`print "hello"\n${command}`, 'piccolo'), /Remove RUN, NEW and LIST/);
    }
});

test('PicoBB does not turn an editor RUN command into a self-restarting program line', () => {
    assert.throws(() => picoBasicCommands('PRINT 42\nrun'), /Remove standalone RUN/);
    assert.deepEqual(picoBasicCommands('10 PRINT 42\n20 END'), ['10 PRINT 42', '20 END', 'RUN']);
});

test('duplicate Pico BASIC lines are refused before the second can overwrite the first', () => {
    assert.throws(() => picoBasicCommands('10 PRINT 1\n010 PRINT 2'), /Duplicate BASIC line number 010/);
    assert.deepEqual(picoBasicCommands('20 END\n10 PRINT 42'), ['20 END', '10 PRINT 42', 'RUN']);
});

test('bare Pico BASIC line numbers do not become program statements or deletions', () => {
    assert.throws(() => picoBasicCommands('10'), /BASIC line 10 has no statement/);
});

test('fractional and signed Pico BASIC line numbers are refused before serial transfer', () => {
    for (const source of ['1.5 PRINT 42', '-10 PRINT 42', '1e2 PRINT 42']) {
        assert.throws(() => picoBasicCommands(source), /unsigned whole decimal integers/);
    }
});

test('an unrepresentable Pico BASIC line number gets a diagnostic before conversion', () => {
    assert.throws(() => picoBasicCommands('9007199254740993 PRINT 42'), /line number .* is too large/);
});

test('PicoBB includes generated line numbers in the actual 240-character UART limit', () => {
    const line = 'REM ' + 'x'.repeat(233);
    assert.equal(picoBasicCommands(line)[0].length, 240);
    assert.throws(() => picoBasicCommands(line + 'x'), /240 characters.*including the line number/);
});

test('PicoBB preserves spaces in a string that ends at the physical line boundary', () => {
    assert.deepEqual(picoBasicCommands(' PRINT "A  \r\nEND'), ['10 PRINT "A  ', '20 END', 'RUN']);
});
