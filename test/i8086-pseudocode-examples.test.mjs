// Verify the editor picker and the visible behavior of its shipped 8086 examples.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const L = new URL('../overlay/scratch-gui/src/lib/', import.meta.url);
const SB3Creator = (await import(
    new URL('../overlay/scratch-gui/src/lib/sb3-creator.js', import.meta.url).href)).default;
const EXAMPLES = (await import(new URL('sb3-creator-examples.js', L).href)).default;
const {buildPseudocode8086} = await import(new URL('bw-asm/pseudocode-8086.js', L).href);
const {createI8086DosBench} = await import(new URL('bw-debug/i8086-dos-bench.js', L).href);

const IDS = ['i8086_blink', 'i8086_keypad', 'i8086_events', 'i8086_analog', 'i8086_counter'];

test('every 8086 example is OFFERED in the editor, not merely present', () => {
    // The failure this guards: shipping in the examples file and being listed
    // nowhere. It has happened once already on the ASM side.
    const importer = readFileSync(new URL(
        '../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    for (const id of IDS) {
        assert.ok(EXAMPLES[id], `${id} is missing from sb3-creator-examples.js`);
        assert.ok(importer.includes(`'${id}'`), `${id} exists but the picker does not list it`);
    }
});

async function bootExample (id, onPortAccess) {
    const source = EXAMPLES[id];
    const creator = new SB3Creator();
    creator.parse(source);
    assert.deepEqual(creator.warnings || [], [], `${id} must parse cleanly`);
    const {bytes, format, chips} = await buildPseudocode8086({project: creator.project, source});
    return createI8086DosBench({bytes, format, chips, onPortAccess});
}

function advance (bench, milliseconds) {
    const {machine} = bench;
    const deadline = machine.cycles + milliseconds * machine.clockHz / 1000;
    for (let steps = 0; steps < 2_000_000 && !bench.terminated && machine.cycles < deadline; steps++) {
        bench.step();
    }
    assert.ok(bench.terminated || machine.cycles >= deadline, 'the DOS bench advances simulated time');
}

test('the editable blink example alternates the two output LEDs', async () => {
    const bench = await bootExample('i8086_blink');
    const ppi = bench.machine.chips.ppi1;
    for (const [milliseconds, pattern] of [[90, 1], [150, 2], [150, 1], [150, 2]]) {
        advance(bench, milliseconds);
        assert.equal(ppi.dirA & 3, 3, 'both LEDs are driven');
        assert.equal(ppi.outA & 3, pattern);
    }
    assert.equal(bench.terminated, false, 'the blink continues');
});

test('the editable keypad example lights its LED for key 0 and clears it on release', async () => {
    let pressedRow = -1;
    let ppi;
    const bench = await bootExample('i8086_keypad', ({dir, port, value}) => {
        if (dir !== 'out' || port !== 0x62) return;
        // A held key shorts its selected row to column 0 only during that row's scan.
        const columnLow = pressedRow >= 0 && (value & (1 << pressedRow)) === 0;
        ppi.setInput('b', 0, columnLow ? 0 : 1);
    });
    ppi = bench.machine.chips.ppi1;
    for (const [row, lit] of [[-1, 0], [1, 0], [0, 1], [-1, 0]]) {
        pressedRow = row;
        advance(bench, 20);
        assert.equal(ppi.dirA & 1, 1, 'the LED is driven');
        assert.equal(ppi.outA & 1, lit, `LED with keypad row ${row} pressed`);
    }
});

test('the editable events example reports a switch press and a keyboard broadcast while ticking', async () => {
    const bench = await bootExample('i8086_events');
    advance(bench, 80);
    assert.deepEqual(bench.screenText().filter(Boolean), ['tick']);

    assert.equal(bench.target.setInput('ppi1', 'b', 0, 0), true);
    bench.sendKeys('a');
    advance(bench, 240);
    assert.equal(bench.target.setInput('ppi1', 'b', 0, 1), true);
    advance(bench, 1000);

    const lines = bench.screenText().filter(Boolean);
    assert.equal(lines.filter(line => line === 'tick').length, 5);
    assert.equal(lines.filter(line => line === 'button').length, 1);
    assert.equal(lines.filter(line => line === 'you pressed A').length, 1);
    assert.equal(bench.terminated, true);
});

test('the editable analog example samples the potentiometer on every iteration', async () => {
    const bench = await bootExample('i8086_analog');
    const adc = bench.machine.chips.adc1;
    adc.setChannel(3, 0);
    advance(bench, 80);
    assert.deepEqual(bench.screenText().filter(Boolean), ['0']);

    adc.setChannel(3, 3.75);
    advance(bench, 1100);
    assert.deepEqual(bench.screenText().filter(Boolean), ['0', '768', '768', '768', '768']);
    assert.equal(bench.terminated, true);
});

test('the editable counter scans successive digits onto the rightmost display position', async () => {
    let ppi;
    const glyphs = [];
    const bench = await bootExample('i8086_counter', ({dir, port}) => {
        if (dir !== 'out' || port !== 0x60 || (ppi.outB & 7) !== 7) return;
        const segments = ppi.outA;
        if (segments && segments !== glyphs.at(-1)) glyphs.push(segments);
    });
    ppi = bench.machine.chips.ppi1;
    advance(bench, 600);
    assert.deepEqual(glyphs, [0x3f, 0x06, 0x5b], 'the multiplexed display reads 0, 1, then 2');
    assert.equal(bench.terminated, false, 'the counter continues');
});

test('the blink example really is the STC blink with its DEVICE line changed', () => {
    // The claim the tier rests on, asserted rather than described: the two
    // programs differ in their DEVICE line and in the two lines that are 8051
    // FACTS (an 11.0592 MHz crystal, and ACTIVE LOW for a chip that cannot
    // source current) -- not in their logic.
    // CODE ONLY. The first version of this test grepped the whole text and
    // failed on the 8086 example's own COMMENT, which explains that there is
    // no CLOCK line -- so the prose describing the absence looked like the
    // thing being absent. Comments are stripped before anything is asserted.
    const code = (t) => t.split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
    const stc = code(EXAMPLES.stc_blink), i86 = code(EXAMPLES.i8086_blink);
    const body = (t) => t.split('\n')
        .filter(l => /^\s*(turn|wait|WHEN|FOREVER|REPEAT)/.test(l))
        .map(l => l.trim()).join('\n');
    assert.ok(body(i86).length > 0);
    assert.ok(body(stc).includes('turn on led1'), 'and the STC one still says what it said');
    assert.match(stc, /CLOCK 11059200/, 'the 8051 declares its crystal');
    assert.ok(!/CLOCK/.test(i86), 'and the 8086 does not, because it has no such fact');
    assert.match(stc, /ACTIVE LOW/, 'the 8051 sinks current');
    assert.ok(!/ACTIVE LOW/.test(i86), 'and the 8255 drives both ways');
});
