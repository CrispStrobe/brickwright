// SPDX-License-Identifier: BSD-3-Clause
// The C64 on open ROMs boots, takes a typed BASIC program, and runs it on
// the shipped chips core. CPC ROMs are user-supplied, so only their
// validation and storage are tested here.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {basicLines, c64ListingBytes, CPC_FILE_BLOCK, CPC_HOST_BLOCK, cpcFileBlock, cpcHostBlock, serveFileBlock, c64TypedLine, chipsKeyCode, compactC64Bytes, createRetroSession, JOYSTICK, storeCpcRoms,
    storedCpcRoms, validateCpcRoms}
    from '../overlay/scratch-gui/src/lib/retro-chips.js';
import retroBasicExamples, {retroBasicLessons} from '../overlay/scratch-gui/src/lib/code-example-retro-basic.js';

const statics = new URL('../overlay/scratch-gui/static/', import.meta.url);
const bytes = async path => new Uint8Array(await readFile(new URL(path, statics)));
const cpcManifest = async () => JSON.parse(await readFile(new URL('cpc-open/manifest.json', statics), 'utf8'));
// The firmware's extension ROM (upper slot 7) and its file doorbell, as the loaders set them.
const cpcExtras = async () => ({fileBlock: cpcFileBlock(await cpcManifest()),
    ext: {slot: 7, bytes: await bytes('cpc-open/cpc-ext.rom')}});

test('the shipped chips core and open C64 ROMs match their manifests', async () => {
    for (const dir of ['chips', 'c64-open', 'cpc-open']) {
        const manifest = JSON.parse(await readFile(new URL(`${dir}/manifest.json`, statics), 'utf8'));
        const hashes = manifest.sha256 || Object.fromEntries(Object.entries(manifest.files).map(([f, v]) => [f, v.sha256]));
        for (const [file, hash] of Object.entries(hashes)) {
            assert.equal(createHash('sha256').update(await bytes(`${dir}/${file}`)).digest('hex'), hash, `${dir}/${file}`);
        }
    }
});

test('a typed C64 BASIC program runs on the open ROMs', async () => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const roms = {kernal: await bytes('c64-open/kernal.bin'), basic: await bytes('c64-open/basic.bin'),
        chars: await bytes('c64-open/chargen.bin')};
    let ticks = null;
    const frames = [];
    const session = await createRetroSession({profile: 'c64-basic', roms, core,
        source: '10 for i=1 to 3\n20 print i*7\n30 next', onFrame: frame => frames.push(frame),
        schedule: fn => { ticks = fn; return 1; }, unschedule: () => {}});
    for (let i = 0; i < 50; i++) ticks();
    const screen = Array.from({length: 1000}, (_, i) => session.peek(0x0400 + i));
    const text = screen.map(c => c === 32 ? ' ' : c >= 1 && c <= 26 ? String.fromCharCode(64 + c) :
        c >= 32 && c < 64 ? String.fromCharCode(c) : '.').join('');
    for (const value of [' 7 ', ' 14 ', ' 21 ']) assert.ok(text.includes(value), `${value} on screen:\n${text}`);
    // Quick presses (down and up between frames) still reach the machine.
    for (const key of [...'print 6*7', 'Enter']) { session.keyDown(key); session.keyUp(key); for (let i = 0; i < 3; i++) ticks(); }
    for (let i = 0; i < 20; i++) ticks();
    const after = Array.from({length: 1000}, (_, i) => session.peek(0x0400 + i)).map(c => c === 32 ? ' ' :
        c >= 1 && c <= 26 ? String.fromCharCode(64 + c) : c >= 32 && c < 64 ? String.fromCharCode(c) : '.').join('');
    assert.ok(after.includes('PRINT 6*7') && after.includes(' 42 '), after);
    const last = frames.at(-1);
    assert.equal(last.pixels.length, last.width * last.height * 4);
    session.stop();
    assert.equal(await session.promise, 'stopped');
});

test('programs must carry line numbers and fit the line editors', () => {
    assert.deepEqual(basicLines('10 print "a"\n\n20 end\n', 'c64'), ['10 PRINT "A"', '20 END']);
    assert.throws(() => basicLines('print 1', 'c64'), /line number/);
    assert.throws(() => basicLines(`10 PRINT "${'x'.repeat(70)}"`, 'cpc6128'), /64 characters/);
});

test('C64 listings: {CLR}-style placeholders and graphics keys become PETSCII', () => {
    assert.deepEqual(c64ListingBytes('10 PRINT "{CLR}{3 DOWN}{RVS ON}A{SHIFT-Q}{CBM-A}{wht}π"'),
        [...'10 PRINT "'].map(c => c.charCodeAt(0)).concat(147, 17, 17, 17, 18, 0x41, 0xD1, 0xB0, 5, 0xDE, 0x22));
    assert.deepEqual(c64ListingBytes('1 ? "{DEL}{unknown}"').slice(5), [148, 20, ...'{UNKNOWN}"'].map(c =>
        typeof c === 'number' ? c : c.charCodeAt(0)));
    // a long line fits 80 columns with keyword abbreviations (P SHIFT-O = POKE ...)
    const long = `10 POKE 53280,0 : POKE 53281,0 : PRINT "HELLO" : FOR I = 1 TO 10 : NEXT I : GOSUB 100 : RETURN`;
    const typed = c64TypedLine(long);
    assert.ok(typed.length <= 80 && typed.includes(0xCF) && typed.includes(0x3F), String.fromCharCode(...typed));
    // ": DATA" is typed as written (Pascual's BASIC fork reads DATA after ": " since 2026-12-09)
    assert.equal(String.fromCharCode(...c64TypedLine('10 READ A: DATA 1')), '10 READ A: DATA 1');
    // decimal codes, {OFF}, plural SPACES, Gazette full stops and C= spellings, petcat names
    assert.deepEqual(c64ListingBytes('1 ? "{147}{RVS}X{OFF}{3 SPACES}{LT. RED}{CMDR A}{rvon}{rvof}{2 SHIFT-SPACES}"').slice(5, -1),
        [147, 18, 0x58, 146, 32, 32, 32, 150, 0xB0, 18, 146, 160, 160]);
    assert.deepEqual(c64ListingBytes('1 ? "{5}{$93}{999}"').slice(5, -1), [5, 0x93, ...'{999}'].map(c =>
        typeof c === 'number' ? c : c.charCodeAt(0)));
    assert.deepEqual(compactC64Bytes('1 ? "{147}{OFF}"').slice(5, -1), [147, 146]);
    assert.throws(() => basicLines(`10 PRINT "${'x'.repeat(80)}"`, 'c64'), /80 characters/);
    // CrispBASIC Compact (lower/upper case set): control codes only, letters as petsciiMixed
    assert.deepEqual(compactC64Bytes('1 ? "{CLR}{RED}aB{SHIFT-Q}"'), [0x31, 0x20, 0x3F, 0x20, 0x22, 147, 28, 0x41, 0xC2,
        ...'{SHIFT-Q}'].map(c => typeof c === 'number' ? c : c.charCodeAt(0) >= 0x41 && c.charCodeAt(0) <= 0x5A ?
        c.charCodeAt(0) + 0x80 : c.charCodeAt(0)).concat(0x22));
});

test('a C64 listing with placeholders and an over-long line runs as published', async () => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const roms = {kernal: await bytes('c64-open/kernal.bin'), basic: await bytes('c64-open/basic.bin'),
        chars: await bytes('c64-open/chargen.bin')};
    let ticks = null;
    const session = await createRetroSession({profile: 'c64-basic', roms, core,
        source: '10 PRINT "{CLR}{2 DOWN}{RVS ON}AB{RVS OFF}{SHIFT-Q}"\n' +
            '20 FOR I = 1 TO 3 : READ X : PRINT X; : NEXT I : PRINT : PRINT "SUM OF THE DATA IS"; 6 : END : DATA 1, 2, 3\n',
        schedule: fn => { ticks = fn; return 1; }, unschedule: () => {}});
    for (let i = 0; i < 100; i++) ticks();
    const screen = Array.from({length: 1000}, (_, i) => session.peek(0x0400 + i));
    assert.deepEqual(screen.slice(80, 83), [0x81, 0x82, 0x51], 'reverse AB and a ball on row 2');
    const text = screen.map(c => c === 32 ? ' ' : c >= 1 && c <= 26 ? String.fromCharCode(64 + c) :
        c >= 32 && c < 64 ? String.fromCharCode(c) : '.').join('');
    assert.ok(text.includes(' 1  2  3') && text.includes('SUM OF THE DATA IS 6'), text);
    session.stop();
});

test('keys map to chips codes and CPC ROMs are validated and stored', () => {
    assert.equal(chipsKeyCode('Enter'), 0x0D);
    assert.equal(chipsKeyCode('a'), 0x61);
    assert.equal(chipsKeyCode('p', 'c64'), 0x50, 'unshifted C64 letter');
    assert.equal(chipsKeyCode('P', 'c64'), 0x70, 'shifted C64 letter (graphics)');
    assert.equal(chipsKeyCode('Shift'), null);
    assert.throws(() => validateCpcRoms({os: new Uint8Array(10), basic: new Uint8Array(16384)}), /16 KiB/);
    const values = new Map();
    const storage = {getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k)};
    const roms = {os: new Uint8Array(16384).fill(1), basic: new Uint8Array(16384).fill(2), amsdos: null};
    storeCpcRoms(roms, storage);
    const back = storedCpcRoms(storage);
    assert.deepEqual([back.os[0], back.basic[0], back.amsdos], [1, 2, null]);
});

test('a refused CPC upper ROM releases its buffer and machine', async () => {
    const freed = [];
    const destroyed = [];
    const core = {
        HEAPU8: new Uint8Array(8),
        _malloc: () => 4,
        _free: address => freed.push(address),
        _bw_create: () => 1,
        _bw_destroy: handle => destroyed.push(handle),
        _bw_cpc_set_upper_rom: () => 0
    };
    await assert.rejects(createRetroSession({
        profile: 'crispbasic-cpc',
        source: '10 END',
        roms: {upper: [{slot: 1, bytes: Uint8Array.of(42)}]},
        core,
        audio: false
    }), {code: 'upperRom'});
    assert.deepEqual(freed, [4]);
    assert.deepEqual(destroyed, [1]);
});

function failureFixture () {
    const released = {machine: [], timers: [], pointers: []};
    let frameTick, ticks = 0;
    const core = {
        HEAPU8: new Uint8Array(8),
        _malloc: () => 4,
        _free: pointer => released.pointers.push(pointer),
        _bw_create: () => 1,
        _bw_destroy: handle => released.machine.push(handle),
        _bw_exec: () => { ticks++; },
        _bw_mem_read: () => 0,
        _bw_mem_write () {},
        _bw_audio_clear () {},
        _bw_key_down () {},
        _bw_key_up () {},
        _bw_rgba: () => 0,
        _bw_screen_width: () => 1,
        _bw_screen_height: () => 1
    };
    return {
        core, released,
        launch: options => createRetroSession({
            core, profile: 'crispbasic-cpc', source: '10 END', roms: {}, audio: false,
            schedule: callback => { frameTick = callback; return 42; },
            unschedule: timer => released.timers.push(timer),
            ...options
        }),
        tick: () => frameTick(),
        ticks: () => ticks
    };
}

test('failed retro startup releases its machine before rejecting', async () => {
    const error = new Error('test startup failure');
    for (const options of [{onFrame: () => { throw error; }}, {schedule: () => { throw error; }}]) {
        const f = failureFixture();
        await assert.rejects(f.launch(options), failure => failure === error);
        assert.deepEqual(f.released.machine, [1]);
        assert.deepEqual(f.released.timers, []);
    }
});

test('failed retro audio startup releases the audio context and the machine', async () => {
    const f = failureFixture();
    const error = new Error('test audio startup failure');
    const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext');
    let closed = 0;
    Object.defineProperty(globalThis, 'AudioContext', {configurable: true, value: class {
        createScriptProcessor () { throw error; }
        close () { closed++; return Promise.resolve(); }
    }});
    try {
        await assert.rejects(f.launch({audio: true}), failure => failure === error);
        assert.equal(closed, 1);
        assert.deepEqual(f.released.machine, [1]);
    } finally {
        if (original) Object.defineProperty(globalThis, 'AudioContext', original);
        else delete globalThis.AudioContext;
    }
});

test('failed C64 quickload releases the temporary image and the machine', async () => {
    const f = failureFixture();
    const error = new Error('test quickload failure');
    f.core._bw_quickload = () => { throw error; };
    await assert.rejects(f.launch({profile: 'c64-basic', roms: {prg: Uint8Array.of(42)}}),
        failure => failure === error);
    assert.deepEqual(f.released.pointers, [4]);
    assert.deepEqual(f.released.machine, [1]);
});

test('a failed retro frame ends the session without scheduling more work', async () => {
    const f = failureFixture();
    const error = new Error('test frame failure');
    let ready = false;
    const session = await f.launch({onFrame: () => { if (ready) throw error; }});
    ready = true;
    assert.doesNotThrow(() => f.tick());
    await assert.rejects(session.promise, failure => failure === error);
    assert.deepEqual(f.released.timers, [42]);
    assert.deepEqual(f.released.machine, [1]);
    const stoppedAt = f.ticks();
    f.tick();
    session.stop();
    assert.equal(f.ticks(), stoppedAt);
    assert.equal(session.peek(0x8000), undefined);
    assert.equal(session.screen(0xC000), undefined);
    assert.deepEqual(f.released.machine, [1]);
});

test('CrispBASIC CPC runs a typed program on the open CPC ROMs', async () => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const roms = {os: await bytes('cpc-open/cpc-firmware.rom'), basic: await bytes('cpc-open/crispbasic-cpc.rom'), amsdos: null,
        upper: [{slot: 1, bytes: await bytes('cpc-open/crispbasic-cpc-asm.rom')}, (await cpcExtras()).ext],
        hostBlock: cpcHostBlock(await cpcManifest()), fileBlock: (await cpcExtras()).fileBlock};
    let ticks = null;
    const session = await createRetroSession({profile: 'crispbasic-cpc', roms, core, audio: false,
        source: '5 DIM C% 9:P%=C%:[OPT 0:LD A,7:LD (&9000),A:RET:]:CALL C%:PRINT "ASM";?&9000\n10 FOR I=1 TO 3\n20 PRINT "BRICK";I*7\n30 NEXT\n40 X=COS(RAD(0)):MOVE 0,0:DRAW 639,100',
        schedule: fn => { ticks = fn; return 1; }, unschedule: () => {}});
    for (let i = 0; i < 60; i++) ticks();
    // Read the mode 1 screen (RAM bank 3) back as text with the firmware's font.
    const src = await readFile(new URL('cpcbasic/cpcCharset.js', statics), 'utf8');
    const glyphs = runInNewContext(`${src}\n;cpcBasicCharset`);
    const byRows = new Map(glyphs.slice(32, 127).map((g, i) => [g.join(','), String.fromCharCode(32 + i)]).reverse());
    const readText = () => Array.from({length: 25}, (_, row) => Array.from({length: 40}, (_, col) => {
        const rows = Array.from({length: 8}, (_, line) => {
            const a = 0xC000 + line * 0x800 + row * 80 + col * 2;
            return (session.screen(a) & 0xF0) | (session.screen(a + 1) >> 4);
        });
        return byRows.get(rows.join(',')) ?? '?';
    }).join('').trimEnd()).join('\n');
    const text = readText();
    assert.match(text, /^CrispBASIC CPC \(from BBCZ80 5\)$/m);
    for (const value of ['BRICK7', 'BRICK14', 'BRICK21']) assert.match(text, new RegExp(`^${value}$`, 'm'), text);
    assert.match(text, /^ASM7$/m, 'the inline assembler in upper ROM 1 ran');
    assert.doesNotMatch(text, /Missing|Mistake/, 'doubled characters such as "))" arrive intact');
    // A burst of presses from the page (no frames in between) is serialised.
    for (const key of [...'PRINT 6*7', 'Enter']) { session.keyDown(key); session.keyUp(key); }
    for (let i = 0; i < 80; i++) ticks();
    assert.match(readText(), /^>PRINT 6\*7\n +42$/m);
    session.stop();
});

test('CrispBASIC CPC saves and loads programs through the session file host', async () => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const roms = {os: await bytes('cpc-open/cpc-firmware.rom'), basic: await bytes('cpc-open/crispbasic-cpc.rom'), amsdos: null,
        upper: [{slot: 1, bytes: await bytes('cpc-open/crispbasic-cpc-asm.rom')}, (await cpcExtras()).ext],
        hostBlock: cpcHostBlock(await cpcManifest()), fileBlock: (await cpcExtras()).fileBlock};
    const map = new Map();
    const files = {get: name => map.get(name) ?? null, set: (name, data) => map.set(name, data), names: () => [...map.keys()].sort()};
    let ticks = null;
    const session = await createRetroSession({profile: 'crispbasic-cpc', roms, core, files, audio: false,
        source: '10 PRINT "FROM DISK"',
        schedule: fn => { ticks = fn; return 1; }, unschedule: () => {}});
    const typeLine = line => { for (const key of [...line, 'Enter']) { session.keyDown(key); session.keyUp(key); } };
    for (let i = 0; i < 20; i++) ticks();
    typeLine('SAVE "HELLO"');
    for (let i = 0; i < 120; i++) ticks();
    assert.ok(map.has('HELLO'), 'SAVE reached the host');
    for (const line of ['NEW', 'LOAD "HELLO"', 'LIST']) typeLine(line);
    for (let i = 0; i < 200; i++) ticks();
    const src = await readFile(new URL('cpcbasic/cpcCharset.js', statics), 'utf8');
    const glyphs = runInNewContext(`${src}\n;cpcBasicCharset`);
    const byRows = new Map(glyphs.slice(32, 127).map((g, i) => [g.join(','), String.fromCharCode(32 + i)]).reverse());
    const text = Array.from({length: 25}, (_, row) => Array.from({length: 40}, (_, col) => byRows.get(Array.from({length: 8}, (_, line) => {
        const a = 0xC000 + line * 0x800 + row * 80 + col * 2;
        return (session.screen(a) & 0xF0) | (session.screen(a + 1) >> 4);
    }).join(',')) ?? '?').join('').trimEnd()).join('\n');
    assert.match(text, /^ +10 PRINT "FROM DISK"$/m, text);
    session.stop();
});


test('every open-ROM BASIC gallery example displays its expected result on the shipped core', async t => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const [kernal, basic, chars, cpcOs, cpcBasic, cpcMos] = await Promise.all([
        bytes('c64-open/kernal.bin'), bytes('c64-open/basic.bin'), bytes('c64-open/chargen.bin'),
        bytes('cpc-open/cpc-firmware.rom'), bytes('cpc-open/crispbasic-cpc.rom'), bytes('cpc-open/crispbasic-cpc-asm.rom')
    ]);
    // CrispBASIC CPC requires its BBC MOS/assembler ROM in upper slot 1 (as loadOpenCpcRoms ships it).
    const {ext, fileBlock} = await cpcExtras();
    const [prg, compactCpcBasic, compactCpcSlot1, compactCpcSlot2] = await Promise.all([
        bytes('c64-open/compact-c64.prg'), bytes('cpc-open/compact-cpc-slot0.rom'),
        bytes('cpc-open/compact-cpc-slot1.rom'), bytes('cpc-open/compact-cpc-slot2.rom')
    ]);
    const c64Roms = {kernal, basic, chars};
    const cpcRoms = {os: cpcOs, amsdos: null, fileBlock};
    const profiles = [
        ['c64-basic', true, c64Roms],
        ['compact-c64', true, {...c64Roms, prg}],
        ['crispbasic-cpc', false, {...cpcRoms, basic: cpcBasic, upper: [{slot: 1, bytes: cpcMos}, ext]}],
        ['compact-cpc', false, {...cpcRoms, basic: compactCpcBasic,
            upper: [{slot: 1, bytes: compactCpcSlot1}, {slot: 2, bytes: compactCpcSlot2}, ext]}]
    ];
    const charset = await readFile(new URL('cpcbasic/cpcCharset.js', statics), 'utf8');
    const glyphs = runInNewContext(`${charset}\n;cpcBasicCharset`);
    const characters = new Map(glyphs.slice(32, 127).map((glyph, index) =>
        [glyph.join(','), String.fromCharCode(32 + index)]).reverse());
    const c64Character = byte => byte >= 1 && byte <= 26 ? String.fromCharCode(byte + 64) :
        ((byte >= 32 && byte < 64) || (byte >= 65 && byte <= 90)) ? String.fromCharCode(byte) : '?';
    const readScreen = (session, c64) => Array.from({length: 25}, (_, row) =>
        Array.from({length: 40}, (_, column) => {
            if (c64) return c64Character(session.peek(0x0400 + row * 40 + column));
            const glyph = Array.from({length: 8}, (_, line) => {
                const address = 0xc000 + line * 0x800 + row * 80 + column * 2;
                return (session.screen(address) & 0xf0) | (session.screen(address + 1) >> 4);
            });
            return characters.get(glyph.join(',')) || '?';
        }).join('').trimEnd()).join('\n');
    for (const [profile, c64, roms] of profiles) {
        assert.equal(retroBasicExamples.filter(example => example.profile === profile).length, retroBasicLessons.length);
        for (const {id, source, expected} of retroBasicLessons) {
            await t.test(`${profile} ${id}`, async () => {
                const recipe = retroBasicExamples.find(example => example.id === `basic-${profile}-${id}`);
                assert.equal(recipe.source, source);
                let tick;
                const session = await createRetroSession({profile, source: recipe.source, core, audio: false,
                    roms,
                    schedule: fn => { tick = fn; return 1; }, unschedule: () => {}});
                try {
                    for (let frame = 0; frame < 100; frame++) tick();
                    const text = readScreen(session, c64);
                    const values = [...text.matchAll(/^OUT=\s*([A-Z]+|-?\d+) *$/gm)].map(match => match[1]);
                    assert.deepEqual(values, expected, text);
                } finally {
                    session.stop();
                }
            });
        }
    }
    const imported = retroBasicExamples.filter(example => example.profile === 'cpc6128-basic');
    assert.equal(imported.length, retroBasicLessons.length);
    for (const example of imported) assert.ok(basicLines(example.source, 'cpc6128').length);
});

test('CrispBASIC Compact runs a typed program on the Open CPC firmware', async () => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const roms = {os: await bytes('cpc-open/cpc-firmware.rom'), basic: await bytes('cpc-open/compact-cpc-slot0.rom'),
        amsdos: null, upper: [{slot: 1, bytes: await bytes('cpc-open/compact-cpc-slot1.rom')},
            {slot: 2, bytes: await bytes('cpc-open/compact-cpc-slot2.rom')}, (await cpcExtras()).ext],
        fileBlock: (await cpcExtras()).fileBlock};
    let ticks = null;
    const session = await createRetroSession({profile: 'compact-cpc', roms, core, audio: false,
        source: '10 FOR I=1 TO 3\n20 PRINT "BRICK";I*7\n30 NEXT\n40 PLOT 0,0:DRAW 639,100',
        schedule: fn => { ticks = fn; return 1; }, unschedule: () => {}});
    for (let i = 0; i < 80; i++) ticks();
    const src = await readFile(new URL('cpcbasic/cpcCharset.js', statics), 'utf8');
    // Evaluate the whole charset script rather than slicing its array out with a pattern.
    const glyphs = runInNewContext(`${src}\n;cpcBasicCharset`, {});
    const byRows = new Map(glyphs.slice(32, 127).map((g, i) => [g.join(','), String.fromCharCode(32 + i)]).reverse());
    const text = Array.from({length: 25}, (_, row) => Array.from({length: 40}, (_, col) => byRows.get(Array.from({length: 8}, (_, line) => {
        const a = 0xC000 + line * 0x800 + row * 80 + col * 2;
        return (session.screen(a) & 0xF0) | (session.screen(a + 1) >> 4);
    }).join(',')) ?? '?').join('').trimEnd()).join('\n');
    for (const value of ['7', '14', '21']) assert.match(text, new RegExp(`BRICK ?${value}\\b`), text);
    session.stop();
});

test('CrispBASIC Compact runs a typed program on the open C64 ROMs', async () => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const roms = {kernal: await bytes('c64-open/kernal.bin'), basic: await bytes('c64-open/basic.bin'),
        chars: await bytes('c64-open/chargen.bin'), prg: await bytes('c64-open/compact-c64.prg')};
    let ticks = null;
    const session = await createRetroSession({profile: 'compact-c64', roms, core, audio: false,
        source: '10 for i=1 to 3\n20 print "Brick";i*7\n30 next\n40 poke 700,123',
        schedule: fn => { ticks = fn; return 1; }, unschedule: () => {}});
    for (let i = 0; i < 100; i++) ticks();
    // screen RAM $0400 in the lower/upper-case set: 1..26 = a..z, 65..90 = A..Z
    const code = c => c >= 1 && c <= 26 ? String.fromCharCode(96 + c) :
        c >= 32 && c < 64 ? String.fromCharCode(c) : c >= 65 && c <= 90 ? String.fromCharCode(c) : ' ';
    const text = Array.from({length: 25}, (_, row) => Array.from({length: 40},
        (_, col) => code(session.peek(0x0400 + row * 40 + col))).join('').trimEnd()).join('\n');
    for (const value of ['7', '14', '21']) assert.match(text, new RegExp(`Brick ?${value}\\b`), text);
    assert.equal(session.peek(700), 123, 'POKE wrote to memory');
    session.stop();
});


test('the C64 joystick reaches both CIA ports and RESTORE raises the NMI', async () => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const roms = {kernal: await bytes('c64-open/kernal.bin'), basic: await bytes('c64-open/basic.bin'),
        chars: await bytes('c64-open/chargen.bin')};
    let ticks = null;
    const session = await createRetroSession({profile: 'c64-basic', roms, core, audio: false,
        source: '5 POKE 828,238:POKE 829,191:POKE 830,2:POKE 831,64:POKE 703,0:POKE 792,60:POKE 793,3\n' +
            '10 POKE 700,PEEK(56320) AND 31:POKE 701,PEEK(56321) AND 31:GOTO 10',
        schedule: fn => { ticks = fn; return 1; }, unschedule: () => {}});
    for (let i = 0; i < 30; i++) ticks();
    assert.deepEqual(session.joystickPorts, [2, 1]);
    assert.deepEqual([session.peek(700), session.peek(701)], [31, 31], 'no stick pressed');
    session.joystick(2, JOYSTICK.up | JOYSTICK.fire);
    for (let i = 0; i < 10; i++) ticks();
    assert.equal(session.peek(700), 31 & ~(JOYSTICK.up | JOYSTICK.fire), 'port 2 reads at 56320');
    assert.equal(session.peek(701), 31, 'port 1 untouched');
    session.joystick(2, 0);
    session.joystick(1, JOYSTICK.left);
    for (let i = 0; i < 10; i++) ticks();
    assert.deepEqual([session.peek(700), session.peek(701)], [31, 31 & ~JOYSTICK.left], 'port 1 reads at 56321');
    session.joystick(1, 0);
    // RESTORE raises the NMI: the KERNAL jumps through $0318, here to INC 703 : RTI at 828
    assert.equal(session.peek(703), 0);
    session.keyDown('Restore');
    session.keyUp('Restore');
    for (let i = 0; i < 10; i++) ticks();
    assert.equal(session.peek(703), 1, 'one NMI per RESTORE press');
    session.keyDown('PageUp');      // the browser keyboard's RESTORE
    session.keyUp('PageUp');
    for (let i = 0; i < 10; i++) ticks();
    assert.equal(session.peek(703), 2);
    assert.equal(chipsKeyCode('PageUp', 'c64'), 0xFF);
    assert.equal(chipsKeyCode('PageUp', 'cpc6128'), null);
    session.stop();
});

test('the CPC joystick reaches JOY(0) in CrispBASIC Compact', async () => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const roms = {os: await bytes('cpc-open/cpc-firmware.rom'), basic: await bytes('cpc-open/compact-cpc-slot0.rom'),
        amsdos: null, upper: [{slot: 1, bytes: await bytes('cpc-open/compact-cpc-slot1.rom')},
            {slot: 2, bytes: await bytes('cpc-open/compact-cpc-slot2.rom')}, (await cpcExtras()).ext],
        fileBlock: (await cpcExtras()).fileBlock};
    let ticks = null;
    const session = await createRetroSession({profile: 'compact-cpc', roms, core, audio: false,
        // MEMORY first: Compact's MEMORY guard refuses POKEs into its own workspace ("Memory full")
        source: '5 MEMORY &8FFF\n10 POKE &9000,JOY(0):GOTO 10',
        schedule: fn => { ticks = fn; return 1; }, unschedule: () => {}});
    for (let i = 0; i < 40; i++) ticks();
    assert.deepEqual(session.joystickPorts, [1]);
    assert.equal(session.peek(0x9000), 0);
    session.joystick(1, JOYSTICK.right | JOYSTICK.fire);
    for (let i = 0; i < 10; i++) ticks();
    assert.equal(session.peek(0x9000), JOYSTICK.right | JOYSTICK.fire);
    session.joystick(2, JOYSTICK.up);       // the CPC has one port here: ignored
    for (let i = 0; i < 10; i++) ticks();
    assert.equal(session.peek(0x9000), JOYSTICK.right | JOYSTICK.fire);
    session.stop();
});

test('Pascual\'s BASIC reads DATA after ": " (the typing workaround is gone)', async () => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const roms = {kernal: await bytes('c64-open/kernal.bin'), basic: await bytes('c64-open/basic.bin'),
        chars: await bytes('c64-open/chargen.bin')};
    let ticks = null;
    const session = await createRetroSession({profile: 'c64-basic', roms, core, audio: false,
        source: '10 READ A: DATA 42\n20 POKE 700,A',
        schedule: fn => { ticks = fn; return 1; }, unschedule: () => {}});
    for (let i = 0; i < 30; i++) ticks();
    assert.equal(session.peek(700), 42);
    session.stop();
});

test('the CPC file doorbell address follows the vendored ROM\'s RAM map', () => {
    assert.equal(cpcHostBlock({'crispbasic-cpc.rom': {host_block: '0xB790'}}), 0xB790);
    assert.equal(cpcHostBlock({'crispbasic-cpc.rom': {host_block: '0xAE90'}}), 0xAE90);
    assert.equal(cpcHostBlock(null), CPC_HOST_BLOCK);
    assert.equal(CPC_HOST_BLOCK, 0xAE90, 'the 6128 memory map (HIMEM &AB7F)');
});

test('the file doorbell serves LOAD, SAVE, CAT, READ and WRITE as the firmware\'s reference host does', () => {
    const mem = new Uint8Array(0x10000);
    const rd = a => mem[a & 0xFFFF];
    const wr = (a, v) => { mem[a & 0xFFFF] = v & 255; };
    const map = new Map();
    const files = {get: n => map.get(n) ?? null, set: (n, d) => map.set(n, d), names: () => [...map.keys()].sort()};
    const B = CPC_FILE_BLOCK;
    const request = (op, name, addr, len, off = 0, flags = 0) => {
        [...`"${name}"`, '\r'].forEach((c, i) => wr(0x9000 + i, c.charCodeAt(0)));
        wr(B, op); wr(B + 1, 0xFE);
        wr(B + 2, 0x00); wr(B + 3, 0x90);
        wr(B + 4, addr & 255); wr(B + 5, addr >> 8); wr(B + 6, len & 255); wr(B + 7, len >> 8);
        wr(B + 10, off & 255); wr(B + 11, off >> 8); wr(B + 14, flags);
        const status = serveFileBlock(B, rd, wr, files);
        assert.equal(rd(B + 1), status);
        return {status, result: rd(B + 8) | rd(B + 9) << 8, size: rd(B + 12) | rd(B + 13) << 8};
    };
    assert.equal(request(1, 'missing', 0x4000, 100).status, 1, 'a missing file is status 1 (AMSDOS "not found")');
    assert.equal(request(4, 'missing', 0x4000, 100).status, 1);
    mem.set([1, 2, 3, 4, 5, 6], 0x5000);
    assert.equal(request(2, 'data.bin', 0x5000, 6).status, 0);
    assert.deepEqual([...map.get('DATA.BIN')], [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(request(1, 'data.bin', 0x6000, 6), {status: 0, result: 6, size: 0});
    assert.deepEqual([...mem.subarray(0x6000, 0x6006)], [1, 2, 3, 4, 5, 6]);
    assert.equal(request(1, 'data.bin', 0x6000, 5).status, 2, 'too long for the buffer');
    assert.deepEqual(request(4, 'data.bin', 0x7000, 4, 4), {status: 0, result: 2, size: 6}, 'READ at an offset');
    assert.deepEqual([...mem.subarray(0x7000, 0x7002)], [5, 6]);
    mem.set([9, 9], 0x5100);
    assert.deepEqual(request(5, 'data.bin', 0x5100, 2, 5), {status: 0, result: 2, size: 6});
    assert.deepEqual([...map.get('DATA.BIN')], [1, 2, 3, 4, 5, 9, 9], 'WRITE at an offset extends the file');
    assert.equal(request(5, 'data.bin', 0x5100, 2, 0, 1).status, 0);
    assert.deepEqual([...map.get('DATA.BIN')], [9, 9], 'flag bit 0 starts from an empty file');
    assert.equal(request(3, '', 0x8000, 64).status, 0);
    assert.equal(String.fromCharCode(...mem.subarray(0x8000, 0x8008)), 'DATA.BIN');
    assert.equal(mem[0x8008], 13);
    assert.equal(request(9, 'x', 0, 0).status, 3, 'an unknown op fails');
    assert.equal(CPC_FILE_BLOCK, 0xB580);
    assert.equal(cpcFileBlock({'cpc-firmware.rom': {file_block: '0xB580'}}), 0xB580);
});

test('CrispBASIC Compact CPC saves and loads a program through the firmware\'s file doorbell', async () => {
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const extras = await cpcExtras();
    const roms = {os: await bytes('cpc-open/cpc-firmware.rom'), basic: await bytes('cpc-open/compact-cpc-slot0.rom'),
        amsdos: null, upper: [{slot: 1, bytes: await bytes('cpc-open/compact-cpc-slot1.rom')},
            {slot: 2, bytes: await bytes('cpc-open/compact-cpc-slot2.rom')}, extras.ext], fileBlock: extras.fileBlock};
    const map = new Map();
    const files = {get: name => map.get(name) ?? null, set: (name, data) => map.set(name, data), names: () => [...map.keys()].sort()};
    let ticks = null;
    const session = await createRetroSession({profile: 'compact-cpc', roms, core, files, audio: false,
        source: '10 PRINT "ROUND TRIP"',
        schedule: fn => { ticks = fn; return 1; }, unschedule: () => {}});
    const typeLine = line => { for (const key of [...line, 'Enter']) { session.keyDown(key); session.keyUp(key); } };
    for (let i = 0; i < 40; i++) ticks();
    typeLine('SAVE "TRIP"');
    for (let i = 0; i < 200; i++) ticks();
    const saved = [...map.keys()].find(name => name.startsWith('TRIP'));
    assert.ok(saved, `SAVE reached the host: ${[...map.keys()]}`);
    assert.match(new TextDecoder().decode(map.get(saved)), /10 PRINT "ROUND TRIP"/);
    for (const line of ['NEW', 'LOAD "TRIP"', 'LIST']) {
        typeLine(line);
        for (let i = 0; i < 150; i++) ticks();
    }
    const src = await readFile(new URL('cpcbasic/cpcCharset.js', statics), 'utf8');
    const glyphs = runInNewContext(`${src}\n;cpcBasicCharset`, {});
    const byRows = new Map(glyphs.slice(32, 127).map((g, i) => [g.join(','), String.fromCharCode(32 + i)]).reverse());
    const text = Array.from({length: 25}, (_, row) => Array.from({length: 40}, (_, col) => byRows.get(Array.from({length: 8}, (_, line) => {
        const a = 0xC000 + line * 0x800 + row * 80 + col * 2;
        return (session.screen(a) & 0xF0) | (session.screen(a + 1) >> 4);
    }).join(',')) ?? '?').join('').trimEnd()).join('\n');
    assert.equal(text.match(/10 PRINT "ROUND TRIP"/g)?.length >= 2, true, `typed, then listed after LOAD:\n${text}`);
    typeLine('LOAD "NOPE"');
    for (let i = 0; i < 150; i++) ticks();
    session.stop();
});
