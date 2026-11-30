// Source-level checks for the PicoBB library and its typed listing. No
// firmware or interpreter runs here; see tests/picobb-reference.test.mjs and
// Brickwright's test/crispbasic-picobb-rp2040.test.mjs for execution.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {prepareSource} from '../src/source.mjs';
import {resolveBoardTarget} from '../src/board-targets.mjs';
import {PICOBB_LIBRARY_LINES, PICOBB_LIBRARY_TEXT, PICOBB_CRISPBASIC_PINS, PICOBB_CONSOLE_PINS,
    PICOBB_LIBRARY_FIRST_LINE, crispBasicPicoProgram, crispBasicPicoCommands} from '../pico/picobb-library.mjs';

const lock = JSON.parse(await readFile(new URL('../pico/picobb.lock.json', import.meta.url), 'utf8'));

test('the library text is the one recorded in the lock file', () => {
    assert.equal(createHash('sha256').update(PICOBB_LIBRARY_TEXT).digest('hex'), lock.library.sha256);
    assert.equal(PICOBB_LIBRARY_LINES.length, lock.library.lines);
});

test('library lines are numbered, reserved, ASCII and short enough for the PicoBB editor', () => {
    let previous = PICOBB_LIBRARY_FIRST_LINE - 1;
    for (const line of PICOBB_LIBRARY_LINES) {
        const number = Number(/^(\d+) /.exec(line)[1]);
        assert.ok(number > previous && number <= 65535, line);
        previous = number;
        assert.match(line, /^[\x20-\x7e]+$/);
        assert.ok(line.length <= 240, line);
    }
    assert.match(PICOBB_LIBRARY_LINES[0], /^65280 END:/, 'falling off the user program ends it');
    for (const name of ['PROCpinMode', 'PROCdigitalWrite', 'PROCdigitalToggle', 'FNdigitalRead', 'PROCdelay', 'FNmillis']) {
        assert.equal(PICOBB_LIBRARY_LINES.filter(line => line.includes(`DEF ${name}(`) || line.endsWith(`DEF ${name}`) ||
            line.includes(`DEF ${name}:`)).length, 1, name);
    }
    // Only these documented pico-sdk entry points are called.
    const calls = new Set(PICOBB_LIBRARY_TEXT.match(/SYS "([a-z_0-9]+)"/g).map(call => call.slice(5, -1)));
    assert.deepEqual([...calls].sort(), ['gpio_disable_pulls', 'gpio_get', 'gpio_is_dir_out', 'gpio_pull_up', 'gpio_put',
        'gpio_set_dir', 'gpio_set_function', 'gpio_xor_mask', 'sleep_us', 'time_us_32']);
});

test('admitted pins are the named pico target minus the firmware console pins', () => {
    const target = resolveBoardTarget('pico');
    assert.equal(target.id, 'pi_pico');
    assert.deepEqual(PICOBB_CONSOLE_PINS, [0, 1]);
    assert.deepEqual([...PICOBB_CRISPBASIC_PINS],
        target.pins.map(entry => entry.pin).filter(pin => !PICOBB_CONSOLE_PINS.includes(pin)));
    const library = PICOBB_LIBRARY_TEXT;
    assert.ok(library.includes('(_crispPin<2 OR _crispPin>22) AND (_crispPin<25 OR _crispPin>28)'));
});

test('typed program lines use the same BASIC line numbers as CrispBASIC source preparation', async () => {
    for (const file of ['examples/circuit-blink.bas', 'examples/procedure-pulses.bas', 'pico/examples/latch.bas',
        'pico/examples/errors.bas', 'examples/board-targets/pico.bas']) {
        const source = await readFile(new URL('../' + file, import.meta.url), 'utf8');
        const prepared = prepareSource(source);
        const program = crispBasicPicoProgram(source);
        const typed = program.commands.slice(0, -PICOBB_LIBRARY_LINES.length - 1);
        assert.deepEqual(typed, prepared.numberedSource.trimEnd().split('\n').filter(line => !/^\d+ ?$/.test(line)), file);
        assert.deepEqual(program.sourceMap, Object.fromEntries(Object.entries(prepared.sourceMap)
            .filter(([basicLine]) => typed.some(line => line.startsWith(basicLine + ' ') || line === basicLine))), file);
        assert.equal(program.commands.at(-1), 'RUN');
    }
    assert.deepEqual(crispBasicPicoCommands('10 PRINT 1\n\n20 END\n').slice(0, 2), ['10 PRINT 1', '20 END']);
});

test('unsupported listings are refused with the physical line, never rewritten', () => {
    const refuse = (source, pattern) => assert.throws(() => crispBasicPicoProgram(source), pattern);
    refuse('PRINT "é"', /line 1: .*printable ASCII/);
    refuse('PRINT 1\n\tEND', /line 2: .*printable ASCII/);
    refuse('10 PRINT 1\nEND', /line 2: numbered and unnumbered/);
    refuse('65280 PRINT 1', /reserved for the CrispBASIC library/);
    refuse('20 PRINT\n10 END', /strictly increasing/);
    refuse('PRINT "' + 'x'.repeat(240) + '"', /240 characters/);
    refuse('\n  \n', /Enter a BASIC program first/);
});
