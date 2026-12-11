// CP/M-80 (Z80) service layer: run a real Z80 CP/M `.COM` in the browser CP/M
// bench and read back the console output and the file it wrote — the Z80/CP/M
// twin of dos-compile.test.mjs. Runs against the REAL bw-board Z80 machine +
// the lite BDOS layer (no stubs), so it proves the capability, not a mock of
// it. No pin bump: the pinned bw-board already ships the Z80 machine; the BDOS
// is emulated in lite behind the 0x0005 trap.

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
    runCpmProgram, runAckCpmOutput
} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';
import {createCpm80, BDOS, TPA, cpmFileName} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-z80.js';
import {createCpmZ80Bench} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-z80-bench.js';
import {
    CPM_TOOLCHAINS, runCpmToolchain, DOS_TOOLCHAINS
} from '../overlay/scratch-gui/src/lib/bw-debug/dos-toolchain-routes.js';
import {isCowgolEmTarget} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';

// A tiny real CP/M .COM: BDOS func 9 prints "HI" via CALL 5, then RET → warm
// boot. Assembled by hand (org 0100h):
//   LD DE, MSG      ; 11 09 01     (MSG at 0109h)
//   LD C, 9         ; 0E 09
//   CALL 5          ; CD 05 00
//   RET             ; C9
//   MSG: DB 'HI$'   ; 48 49 24
const PRINT_HI = new Uint8Array([
    0x11, 0x09, 0x01,   // LD DE, MSG
    0x0e, 0x09,         // LD C, 9   (print string)
    0xcd, 0x05, 0x00,   // CALL 5
    0xc9,               // RET  → 0000h → terminate
    0x48, 0x49, 0x24    // "HI$"
]);

// A real CP/M .COM that writes a file: set DMA → make OUT.TXT → write one
// 128-byte record from the DMA buffer → close → RET. Assembled by hand
// (org 0100h); FCB at 0121h, BUF at 0145h.
const FILE_WRITER = new Uint8Array([
    // set DMA to BUF (0145h)
    0x11, 0x45, 0x01, 0x0e, 0x1a, 0xcd, 0x05, 0x00,   // LD DE,BUF; LD C,26; CALL 5
    // make OUT.TXT
    0x11, 0x21, 0x01, 0x0e, 0x16, 0xcd, 0x05, 0x00,   // LD DE,FCB; LD C,22; CALL 5
    // write sequential
    0x11, 0x21, 0x01, 0x0e, 0x15, 0xcd, 0x05, 0x00,   // LD DE,FCB; LD C,21; CALL 5
    // close
    0x11, 0x21, 0x01, 0x0e, 0x10, 0xcd, 0x05, 0x00,   // LD DE,FCB; LD C,16; CALL 5
    0xc9,                                             // RET → terminate
    // FCB at 0121h (36 bytes): drive, "OUT     ", "TXT", ex/s1/s2/rc, 16×alloc, cr, r0-r2
    0x00,
    0x4f, 0x55, 0x54, 0x20, 0x20, 0x20, 0x20, 0x20,   // "OUT     "
    0x54, 0x58, 0x54,                                 // "TXT"
    0x00, 0x00, 0x00, 0x00,                           // ex, s1, s2, rc
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,   // alloc d0..d7
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,   // alloc d8..d15
    0x00,                                             // cr
    0x00, 0x00, 0x00,                                 // r0, r1, r2
    // BUF at 0145h: the record payload
    0x48, 0x49                                        // "HI"
]);

test('the BDOS trap is laid down where a CALL 5 will find it', async () => {
    // A structural check independent of any program: install() must wire
    // 0x0005 → JP BDOS and place the JR $ trap stub at BDOS.
    const {Z80Machine, CPM64K} = await import('bw-board/z80-machine.js');
    const m = new Z80Machine(CPM64K);
    const cpm = createCpm80(m, {}).install();
    assert.equal(m.mem[0x0005], 0xc3, 'JP at 0x0005');
    assert.equal(m.mem[0x0006] | (m.mem[0x0007] << 8), BDOS, '0x0006/7 points at BDOS');
    assert.equal(m.mem[BDOS], 0x18, 'JR $ stub low byte at BDOS');
    assert.equal(m.mem[BDOS + 1], 0xfe, 'JR $ stub high byte at BDOS');
    assert.equal(cpm.bdosAddr, BDOS);
});

test('BDOS console status clears stale high bytes in both return register pairs', async () => {
    const bytes = Uint8Array.of(
        0x21, 0x34, 0x12, // LD HL,1234h
        0x01, 11, 0x56,   // LD BC,560Bh (console status)
        0xcd, 5, 0,       // CALL 5
        0xc9
    );
    for (const [keys, status] of [[[], 0], [[65], 0xff]]) {
        const bench = await createCpmZ80Bench({bytes, keys});
        for (let step = 0; step < 20 && !bench.terminated; step++) bench.step();
        assert.equal(bench.terminated, true);
        const {a, b, hl} = bench.machine.cpu;
        assert.deepEqual({a, b, hl}, {a: status, b: 0, hl: status});
    }
});

test('CP/M starts a COM program with an uppercase tail and both default FCBs', async () => {
    const args = '  a:foo*.d?t b:output  ';
    const bench = await createCpmZ80Bench({bytes: Uint8Array.of(0xc9), args});
    const {mem} = bench.machine;
    const text = (start, length) => new TextDecoder().decode(mem.subarray(start, start + length));
    const tail = ' A:FOO*.D?T B:OUTPUT';
    assert.equal(mem[0x0080], tail.length);
    assert.equal(text(0x0081, tail.length + 1), tail + '\r');
    assert.equal(mem[0x005c], 1);
    assert.equal(text(0x005d, 11), 'FOO?????D?T');
    assert.equal(mem[0x006c], 2);
    assert.equal(text(0x006d, 11), 'OUTPUT     ');
    assert.deepEqual(mem.slice(0x0078, 0x0080), new Uint8Array(8));
});

test('CP/M reserves the command terminator in page zero and clears arguments on reload', async () => {
    const program = Uint8Array.of(0xc9);
    const bench = await createCpmZ80Bench({bytes: program, args: 'a'.repeat(125)});
    const {mem} = bench.machine;
    assert.equal(mem[0x0080], 126);
    assert.equal(mem[0x0081], 0x20);
    assert.equal(mem[0x00fe], 0x41);
    assert.equal(mem[0x00ff], 0x0d);
    assert.equal(mem[TPA], 0xc9);
    assert.throws(() => bench.cpm.loadCom(Uint8Array.of(0), {args: 'a'.repeat(126)}), /125 characters/);
    assert.equal(mem[TPA], 0xc9);
    bench.cpm.loadCom(program);
    assert.deepEqual(mem.slice(0x005c, TPA), new Uint8Array(TPA - 0x005c));
});

test('runCpmProgram runs a real Z80 CP/M .COM and captures its console output', async () => {
    const {screen, screenText, terminated, exitCode, exhausted, steps} = await runCpmProgram({
        bytes: PRINT_HI, maxSteps: 200000
    });
    assert.ok(terminated && !exhausted, `program terminated (steps=${steps})`);
    assert.equal(exitCode, 0);
    assert.equal(screen, 'HI');
    assert.equal(screenText[0], 'HI');
});

test('runCpmProgram copies queued console input before loading the emulator', async () => {
    const bytes = Uint8Array.of(0x0e, 1, 0xcd, 5, 0, 0xc9); // BDOS console input with echo, then RET
    const keys = [0x41];
    const pending = runCpmProgram({bytes, keys, maxSteps: 30});
    keys[0] = 0x42;
    const result = await pending;
    assert.ok(result.terminated);
    assert.equal(result.screen, 'A');
});

test('the CP/M loader keeps oversized programs out of the return stack and BDOS', async () => {
    const limit = BDOS - TPA - 2;
    const largest = new Uint8Array(limit);
    largest.set(PRINT_HI);
    const result = await runCpmProgram({bytes: largest, maxSteps: 32});
    assert.equal(result.screen, 'HI');
    assert.equal(result.terminated, true);

    await assert.rejects(runCpmProgram({bytes: new Uint8Array(limit + 1), maxSteps: 32}),
        /CP\/M .*image.*too large/i);
});

test('a running CP/M program yields to a cancellation request', async () => {
    const bytes = Uint8Array.of(0x18, 0xfe); // JR $
    // Warm the same machine loader so the timer can fire during guest execution.
    await createCpmZ80Bench({bytes});
    const controller = new AbortController();
    const reason = new Error('CP/M run stopped');
    const pending = runCpmProgram({bytes, maxSteps: 500_000, signal: controller.signal});
    setTimeout(() => controller.abort(reason), 0);
    await assert.rejects(pending, error => error === reason);
});

test('a buffered CP/M read echoes typed fragments and allows edits before Enter', async () => {
    const bytes = Uint8Array.of(
        0x11, 0x09, 0x01, // LD DE,0109h, the input buffer
        0x0e, 10,         // LD C,10
        0xcd, 0x05, 0x00, // CALL 5
        0xc9,             // RET
        8, 0              // capacity, then returned character count
    );
    const bench = await createCpmZ80Bench({bytes});
    const advance = () => {
        for (let step = 0; step < 16 && !bench.terminated; step++) bench.step();
    };
    advance();
    assert.equal(bench.machine.cpu.pc, BDOS);
    for (const [fragment, echo] of [
        ['\x7fHX', 'HX'],
        ['\x7fY', 'HX\b \bY'],
        ['\bI', 'HX\b \bY\b \bI']
    ]) {
        bench.sendKeys(fragment);
        advance();
        assert.equal(bench.machine.cpu.pc, BDOS);
        assert.equal(bench.report().stdout, echo);
    }
    bench.sendKeys('\r');
    advance();
    assert.equal(bench.terminated, true);
    assert.deepEqual([...bench.machine.mem.subarray(0x10a, 0x10d)], [2, 72, 73]);
    assert.equal(bench.report().stdout, 'HX\b \bY\b \bI\r\n');
    assert.equal(bench.report().keyRequests, 1);
});

test('bounded CP/M output reaches the Cowgol editor with a truncation notice', async () => {
    const bytes = new Uint8Array(13 + 4097 + 1).fill(0x41);
    bytes.set([
        0x06, 0x00,       // LD B,0 (256 iterations)
        0x11, 0x0d, 0x01, // LD DE,010Dh (message)
        0x0e, 9,         // LD C,9 (print string)
        0xcd, 5, 0,      // CALL 5
        0x10, 0xfb,      // DJNZ 0107h
        0xc9              // RET
    ]);
    bytes[bytes.length - 1] = 0x24; // '$' terminates the message
    const result = await runCpmProgram({bytes, maxSteps: 5000});
    assert.ok(result.terminated);
    assert.equal(result.screen.length, 1 << 20);
    assert.equal(result.screenText[0], result.screen);
    assert.equal(result.stdoutTruncated, true);

    const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const method = codeEditorMethod(importer, "async runNativeCowgol ({download = false, surface = 'bench', compilerTarget, exportPlatform, bootProfile} = {}) {")
        .replace("const compiler = await import('../../lib/bw-lang/cowgol-compile.js');", 'const compiler = fixtureCompiler;');
    const Editor = codeDocumentEditorClass(importer, method, {
        isCowgolEmTarget,
        fixtureCompiler: {compileCowgol: async () => ({bytes})},
        cowgolApplicationAvailable: () => false,
        cowgolInAppAvailable: target => target === 'z80-cpm',
        cowgolCompilerAvailable: target => target === 'z80-cpm'
    });
    const editor = Object.assign(new Editor(), {
        // runNativeCowgol binds the build to the editor's VM (build ownership).
        props: {vm: {}},
        state: {lang: 'cowgol'},
        activeCode: () => 'Cowgol source',
        codeDevice: () => null,
        L: {codeNoOutput: '(no output)', cpmOutputTruncated: 'The console output was truncated.'},
        setState(patch) { Object.assign(this.state, patch); }
    });
    await editor.runNativeCowgol({compilerTarget: 'z80-cpm'});
    assert.equal(editor.state.status, '');
    assert.equal(editor.state.output.length, result.screen.length + 1 + editor.L.cpmOutputTruncated.length);
    assert.ok(editor.state.output.startsWith(result.screen));
    assert.ok(editor.state.output.endsWith(`\n${editor.L.cpmOutputTruncated}`));
});

test('runCpmProgram runs a program that writes a file, and reads it back off the disk', async () => {
    const {files, terminated, exitCode, exhausted, steps} = await runCpmProgram({
        bytes: FILE_WRITER, maxSteps: 200000
    });
    assert.ok(terminated && !exhausted, `program terminated (steps=${steps})`);
    assert.equal(exitCode, 0);
    const out = files.get('OUT.TXT');
    assert.ok(out instanceof Uint8Array, 'the program-created file is on the mounted disk');
    // CP/M writes whole 128-byte records, so the file is one record long and the
    // payload is its first two bytes (the rest is the record's zero fill).
    assert.equal(out.length, 128, 'one 128-byte CP/M record');
    assert.equal(new TextDecoder().decode(out.subarray(0, 2)), 'HI');
});

test('runCpmProgram snapshots the program and does not change the caller’s mounted file', async () => {
    const writer = FILE_WRITER.slice();
    // Keep the existing file open for an in-place, same-size write.
    writer.fill(0, 8, 16); // replace the make-file call with Z80 NOPs
    const mounted = new Uint8Array(128).fill(0x5a);
    const run = runCpmProgram({bytes: writer, files: {'out.txt': mounted}, maxSteps: 200000});
    writer[0] = 0xc9; // a later edit to the source buffer must not change this run
    const {files, terminated} = await run;
    assert.ok(terminated);
    assert.deepEqual([...files.get('OUT.TXT').subarray(0, 2)], [0x48, 0x49]);
    assert.deepEqual([...mounted.subarray(0, 2)], [0x5a, 0x5a]);
});

test('runCpmProgram mounts an input file a program can open and read', async () => {
    // A .COM that: set DMA → open IN.TXT → read one record → print the first
    // byte of the DMA buffer via func 2 → RET. Assembled deterministically: the
    // FCB and DMA buffer are placed right after the code and the addresses
    // patched in, so the layout needs no hand-counting.
    const code = [
        0x11, 0x00, 0x00, 0x0e, 0x1a, 0xcd, 0x05, 0x00,   // LD DE,BUF (patch); set DMA
        0x11, 0x00, 0x00, 0x0e, 0x0f, 0xcd, 0x05, 0x00,   // LD DE,FCB (patch); open
        0x11, 0x00, 0x00, 0x0e, 0x14, 0xcd, 0x05, 0x00,   // LD DE,FCB (patch); read seq
        0x3a, 0x00, 0x00,                                 // LD A,(BUF) (patch)
        0x5f,                                             // LD E,A
        0x0e, 0x02, 0xcd, 0x05, 0x00,                     // LD C,2; CALL 5 (print char)
        0xc9                                              // RET
    ];
    const fcbAddr = 0x0100 + code.length;                 // FCB right after code
    const bufAddr = fcbAddr + 36;                         // BUF right after the 36-byte FCB
    // patch the three DE loads + the LD A,(BUF)
    code[1] = bufAddr & 0xff; code[2] = bufAddr >> 8;     // LD DE,BUF
    code[9] = fcbAddr & 0xff; code[10] = fcbAddr >> 8;    // LD DE,FCB
    code[17] = fcbAddr & 0xff; code[18] = fcbAddr >> 8;   // LD DE,FCB
    code[25] = bufAddr & 0xff; code[26] = bufAddr >> 8;   // LD A,(BUF)
    // A 36-byte FCB: drive 0, name "IN      ", ext "TXT", all record/alloc fields 0.
    const fcb = new Array(36).fill(0);
    const nm = 'IN      TXT';                              // 8+3, space-padded
    for (let i = 0; i < nm.length; i++) fcb[1 + i] = nm.charCodeAt(i);
    assert.equal(fcb.length, 36);
    const image = new Uint8Array([...code, ...fcb]);

    const {screen, terminated} = await runCpmProgram({
        bytes: image, files: {'IN.TXT': 'Z rest'}, maxSteps: 200000
    });
    assert.ok(terminated, 'reader terminated');
    assert.equal(screen, 'Z', 'printed the first byte read from the mounted file');
});

function fileFcb(name) {
    const fcb = new Uint8Array(36);
    fcb.set(new TextEncoder().encode(name), 1);
    return fcb;
}

async function runCpmFileCalls(functions, files, fcbData) {
    const fcb = 0x0200;
    const bytes = Uint8Array.from([
        0x11, 0x00, 0x02,                               // LD DE,0200h (FCB)
        ...functions.flatMap(fn => [0x0e, fn, 0xcd, 5, 0]), // LD C,fn; CALL 5
        0xc9                                            // RET
    ]);
    const bench = await createCpmZ80Bench({bytes, files});
    const {mem, cpu} = bench.machine;
    mem.set(fcbData, fcb);
    mem[0x0080] = 0x67; // payload for writes to the default DMA buffer
    const result = bench.cpm.run(32);
    assert.ok(result.terminated);
    return {readback: mem[0x0080], status: cpu.a, fcb: mem.slice(fcb, fcb + 36)};
}

async function cpmFileCalls(functions, record, data) {
    const files = new Map([['RANDOM.DAT', data]]);
    const fcb = fileFcb('RANDOM  DAT');
    fcb.set([record & 0xff, (record >> 8) & 0xff, record >> 16], 33);
    const result = await runCpmFileCalls(functions, files, fcb);
    return {...result, data: files.get('RANDOM.DAT')};
}

test('a CP/M random read positions the next sequential read across extent boundaries', async () => {
    const record = 4098; // beyond the range of EX, requiring S2
    const data = new Uint8Array((record + 1) * 128);
    data[2 * 128] = 0x10;
    data[record * 128] = 0x42;
    const result = await cpmFileCalls([33, 20], record, data);
    assert.equal(result.status, 0);
    assert.equal(result.readback, 0x42);
});

test('a CP/M random write positions the next sequential read at the written record', async () => {
    const record = 4098;
    const data = new Uint8Array(128).fill(0x10);
    const result = await cpmFileCalls([34, 20], record, data);
    assert.equal(result.status, 0);
    assert.equal(result.readback, 0x67);
    assert.equal(result.data[record * 128], 0x67);
});

test('CP/M random write with zero fill preserves existing data and fills the new gap', async () => {
    const data = new Uint8Array(128).fill(0x10);
    const result = await cpmFileCalls([15, 40, 20], 3, data);
    assert.equal(result.status, 0);
    assert.equal(result.readback, 0x67, 'sequential read starts at the written record');
    assert.deepEqual(result.data.subarray(0, 128), data);
    assert.deepEqual(result.data.subarray(128, 384), new Uint8Array(256));
    assert.equal(result.data.length, 512);
    assert.equal(result.data[384], 0x67);
});

test('CP/M random I/O rejects records beyond the 8 MiB file limit', async t => {
    const data = new Uint8Array(128).fill(0x10);
    for (const [operation, fn] of [['read', 33], ['write', 34]]) {
        await t.test(operation, async () => {
            const result = await cpmFileCalls([fn], 65536, data);
            assert.equal(result.status, 6, 'record out of range');
            assert.equal(result.data.length, 128);
            assert.equal(result.readback, 0x67);
        });
    }
    const last = await cpmFileCalls([34], 65535, data);
    assert.equal(last.status, 0);
    assert.equal(last.data.length, 8 * 1024 * 1024);
    assert.equal(last.data[65535 * 128], 0x67);
});

test('CP/M Set Random Record lets random reads continue from the sequential cursor', async () => {
    const data = new Uint8Array(4097 * 128);
    data[7 * 128] = 0x10;
    data[4095 * 128] = 0x11;
    data[4096 * 128] = 0x42;
    const fcb = fileFcb('RANDOM  DAT');
    fcb[12] = 31;  // EX: extent 31
    fcb[32] = 127; // CR: reading the last record advances the cursor into S2
    fcb[33] = 7;   // r0: an old random cursor that must be replaced

    const files = new Map([['RANDOM.DAT', data]]);
    const result = await runCpmFileCalls([20, 36, 33], files, fcb);
    assert.equal(result.status, 0);
    assert.deepEqual([...result.fcb.slice(33)], [0x00, 0x10, 0x00]);
    assert.equal(result.readback, 0x42);
});

test('CP/M Rename moves data to the second FCB name and fails if the source is missing', async () => {
    const data = Uint8Array.of(0x41, 0x42);
    const files = new Map([['BEFORE.TXT', data], ['OTHER.TXT', Uint8Array.of(0x75)]]);
    const fcb = fileFcb('BEFORE  TXT');
    fcb.set(fileFcb('AFTER   TXT').subarray(0, 16), 16);

    const renamed = await runCpmFileCalls([23], files, fcb);
    assert.equal(renamed.status, 0);
    assert.equal(files.has('BEFORE.TXT'), false);
    assert.deepEqual(files.get('AFTER.TXT'), data);
    assert.deepEqual(files.get('OTHER.TXT'), Uint8Array.of(0x75));

    const missing = await runCpmFileCalls([23], files, fcb);
    assert.equal(missing.status, 0xff);
    assert.equal(files.has('BEFORE.TXT'), false);
    assert.deepEqual(files.get('AFTER.TXT'), data);
});

test('CP/M Rename preserves files when the target name is already in use', async () => {
    const source = Uint8Array.of(0x41);
    const destination = Uint8Array.of(0x42);
    const files = new Map([['BEFORE.TXT', source], ['AFTER.TXT', destination]]);
    const fcb = fileFcb('BEFORE  TXT');
    fcb.set(fileFcb('AFTER   TXT').subarray(0, 16), 16);

    const renamed = await runCpmFileCalls([23], files, fcb);
    assert.equal(renamed.status, 0xff);
    assert.deepEqual(files.get('BEFORE.TXT'), source);
    assert.deepEqual(files.get('AFTER.TXT'), destination);
});

test('CP/M Make preserves an existing file instead of truncating it', async () => {
    const data = Uint8Array.of(0x42);
    const files = new Map([['AFTER.TXT', data]]);
    const made = await runCpmFileCalls([22], files, fileFcb('AFTER   TXT'));
    assert.equal(made.status, 0xff);
    assert.deepEqual(files.get('AFTER.TXT'), data);
});

test('CP/M Close and writes fail for a file that has not been created', async t => {
    const fcb = fileFcb('MISSING DAT');
    for (const [operation, fn, status] of [
        ['close', 16, 0xff], ['sequential write', 21, 1], ['random write', 34, 4], ['random write with zero fill', 40, 4]
    ]) {
        await t.test(operation, async () => {
            const files = new Map();
            const result = await runCpmFileCalls([fn], files, fcb);
            assert.equal(result.status, status);
            assert.deepEqual(result.fcb, fcb, 'the original FCB stays intact');
            assert.equal(files.size, 0, 'a failed operation cannot create a file');
        });
    }

    const empty = new Map([['MISSING.DAT', new Uint8Array()]]);
    assert.equal((await runCpmFileCalls([15, 16], empty, fcb)).status, 0);
});

test('CP/M file calls refuse an unmounted drive without touching the identically named A: file', async () => {
    const fcb = fileFcb('DRIVE   DAT');
    fcb[0] = 2;  // B:
    fcb.set(fileFcb('RENAMED DAT').subarray(0, 16), 16);
    const functions = [[15, 0xff], [16, 0xff], [20, 1], [21, 1], [23, 0xff], [33, 1], [34, 4], [35, 0xff], [40, 4]];
    for (const [fn, status] of functions) {
        const data = Uint8Array.of(0x41);
        const files = new Map([['DRIVE.DAT', data]]);
        const result = await runCpmFileCalls([fn], files, fcb);
        assert.equal(result.status, status, `BDOS function ${fn}`);
        assert.equal(result.readback, 0x67, 'the DMA contents stay intact');
        assert.deepEqual(result.fcb, fcb);
        assert.deepEqual([...files], [['DRIVE.DAT', Uint8Array.of(0x41)]]);
    }

    const empty = new Map();
    assert.equal((await runCpmFileCalls([22], empty, fcb)).status, 0xff);
    assert.equal(empty.size, 0);

    fcb[0] = 1; // Explicit A: still selects the mounted drive.
    assert.equal((await runCpmFileCalls([22], empty, fcb)).status, 0);
    assert.deepEqual([...empty.keys()], ['DRIVE.DAT']);
});

async function runCpmDirectorySearch(files, pattern, functions = [17, 18, 18]) {
    const dma = 0x0300;
    const bytes = Uint8Array.from([
        0x11, 0x00, 0x03, 0x0e, 26, 0xcd, 5, 0, // Set DMA at 0300h
        0x11, 0x00, 0x02,                       // LD DE,0200h (FCB)
        ...functions.flatMap(fn => [0x0e, fn, 0xcd, 5, 0]),
        0xc9
    ]);
    const bench = await createCpmZ80Bench({bytes, files});
    const {mem, cpu} = bench.machine;
    mem.set(pattern, 0x0200);
    mem[0x0080] = 0x5a;
    const matches = [];
    for (let i = 0; i < 64 && !bench.cpm.terminated; i++) {
        const search = cpu.pc === BDOS && (cpu.c === 17 || cpu.c === 18);
        bench.cpm.step();
        if (search) {
            const slot = cpu.a;
            const start = dma + slot * 32;
            matches.push(slot === 0xff ? null : mem.slice(start, start + 32));
        }
    }
    assert.ok(bench.cpm.terminated);
    assert.equal(mem[0x0080], 0x5a, 'search uses the selected DMA address');
    return matches;
}

test('CP/M directory search returns wildcard matches through DMA and stops when exhausted', async () => {
    const files = new Map([
        ['ONE.TXT', Uint8Array.of(1)],
        ['ONE.COM', Uint8Array.of(2)],
        ['TWO.TXT', new Uint8Array(129)],
        ['TOOLONGGG.TXT', Uint8Array.of(3)]
    ]);
    const pattern = fileFcb('????????TXT');
    const matches = await runCpmDirectorySearch(files, pattern, [18, 17, 18, 18, 17]);
    assert.deepEqual(matches.map(entry => entry && [
        entry[0],
        new TextDecoder().decode(entry.subarray(1, 12)),
        entry[15]
    ]), [null, [0, 'ONE     TXT', 1], [0, 'TWO     TXT', 2], null, [0, 'ONE     TXT', 1]]);
});

test('CP/M directory search reports both extents of a file when the FCB extent is ambiguous', async () => {
    const files = new Map([['LARGE.BIN', new Uint8Array(128 * 128 + 1)]]);
    const pattern = fileFcb('LARGE   BIN');
    pattern[12] = 0x3f;
    const entries = await runCpmDirectorySearch(files, pattern);
    assert.deepEqual(entries.map(entry => entry && [entry[12], entry[15]]), [[0, 128], [1, 1], null]);
    pattern[12] = 1;
    const exact = await runCpmDirectorySearch(files, pattern, [17, 18]);
    assert.deepEqual(exact.map(entry => entry && [entry[12], entry[15]]), [[1, 1], null]);
});

test('CP/M wildcard Delete removes only matching files on the addressed drive', async () => {
    const files = new Map([
        ['TMP1.BAK', Uint8Array.of(1)],
        ['TMP2.BAK', Uint8Array.of(2)],
        ['TMP1.TXT', Uint8Array.of(3)],
        ['OTHER.BAK', Uint8Array.of(4)]
    ]);
    const wrongDrive = fileFcb('TMP1    BAK');
    wrongDrive[0] = 2;
    assert.equal((await runCpmFileCalls([19], files, wrongDrive)).status, 0xff);
    assert.equal(files.size, 4);
    const pattern = fileFcb('TMP?????BAK');
    assert.equal((await runCpmFileCalls([19], files, pattern)).status, 0);
    assert.deepEqual([...files.keys()], ['TMP1.TXT', 'OTHER.BAK']);
    assert.equal((await runCpmFileCalls([19], files, pattern)).status, 0xff);
});

test('runAckCpmOutput runs a produced .COM (the ACK stage-two shape)', async () => {
    // runAckCpmOutput is the stage-two entry a hosted cross-compiler route uses:
    // it runs a .COM already compiled off the Z80. Proven here with the same
    // print program.
    const r = await runAckCpmOutput({com: PRINT_HI, maxSteps: 200000});
    assert.ok(r.terminated);
    assert.equal(r.screen, 'HI');
});

// A REAL compiler's Z80/CP/M output. This 368-byte .COM was produced by SDCC
// (the libre GPL C compiler, `sdcc -mz80`) from a C factorial program, linked
// against a CP/M crt0 whose putchar calls BDOS func 2. It is committed as a
// static artefact (decoded below), so this proves — with no toolchain present
// at test time — that a genuine cross-compiled Z80/CP/M program runs correctly
// on the layer. (ACK z80/cpm is the same shape and is now ALSO proven — see the
// real ACK Pascal .COM case below; the ACK build runs on CI because this box
// OOMs it.)
const SDCC_FACT_COM_B64 =
    'wwgCXw4CzQUAyX63yCNP5XnNAwHhGPPd5d0hAADdOf0h9f/9Of353XX93XT+fN22/SAHPjDNAwEYYd02' +
    '/wDdfv7dtv0oM91e/xYAIQAAORndNP/lEQoA3W793Wb+zWYC4XvGMHcRCgDdbv3dZv7NGQLdc/3dcv4Y' +
    'xd1+/7coHN01/91e/xYAIQAAORnddfvddPx+3Xf8zQMBGN7d+d3hyQEBAMUh3AHNCgHBIQEA69VpYM1I' +
    'AktC4eXFzRcBIQACzQoBwcVpYM0XASEFAs0KAcHhIz4IvT4AnDDTyUZhY3RvcmlhbHMgZnJvbSBTREND' +
    'IG9uIFo4MC9DUC9NOg0KACEgPSAADQoAMQDwzQAEzaABwwAAXW8mAFR75oCyIBEGEO1qF5MwAYM/7Wo' +
    'Q9l/ryQYJfWwmAMsd7WrtUjABGT8XEPXLEFBfyU1Er2+wBhAgBAYIeSnLERcwARkQ9+vJXW/NFgLryc' +
    '0ZAuvJ//////8=';

test('a real SDCC-compiled Z80/CP/M .COM computes and prints correct output', async () => {
    const com = new Uint8Array(Buffer.from(SDCC_FACT_COM_B64, 'base64'));
    const {screen, terminated, exhausted} = await runCpmProgram({bytes: com, maxSteps: 5_000_000});
    assert.ok(terminated && !exhausted, 'the compiled program terminated');
    // The C program's computed output — real arithmetic + BDOS console I/O.
    assert.match(screen, /Factorials from SDCC on Z80\/CP\/M:/);
    for (const line of ['1! = 1', '5! = 120', '8! = 40320']) {
        assert.ok(screen.includes(line), `output contains "${line}"`);
    }
});

// A REAL ACK-compiled Z80/CP/M output. This 5885-byte .COM was produced by the
// Amsterdam Compiler Kit (ACK, BSD-3) — the libre Pascal/C/Modula-2 toolchain —
// with `ack -mcpm -O` from the Pascal program below, on GitHub CI (the box that
// hosts this repo OOMs an ACK build). ACK's cpm platform is ARCH i80 (8080), and
// an 8080 CP/M .COM runs on the Z80 the layer drives (the Z80 is a strict 8080
// superset). Built + proven end-to-end in .github/workflows/ack-z80-cpm.yml and
// committed here as a static artefact so the layer is proven against genuine ACK
// output with no toolchain present at test time — the libre twin of the SDCC
// case above.
//
//   program cpmdemo(output);
//   const max = 30;
//   var flags : array [2..max] of boolean; i, j, n : integer;
//   begin
//     writeln('ACK on Z80/CP/M'); n := 0;
//     for i := 2 to max do flags[i] := true;
//     for i := 2 to max do
//       if flags[i] then begin
//         n := n + 1; write(i:4); j := i + i;
//         while j <= max do begin flags[j] := false; j := j + i end
//       end;
//     writeln; writeln('primes: ', n:0)
//   end.
const ACK_CPM_PRIMES_COM_B64 =
    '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' +
    'aXQgZXhwZWN0ZWQAAHdyaXRlIGVycm9yAHJlYWQgZXJyb3IAAGNsb3NlIGVycm9yAHJld3Jp' +
    'dGUgZXJyb3IAcmVzZXQgZXJyb3IAdHJ1bmNhdGVkAGVuZCBvZiBmaWxlAG5vdCByZWFkYWJs' +
    'ZQAAbm90IHdyaXRhYmxlAABpbGxlZ2FsIGZpZWxkIHdpZHRoAGZ1bmN0aW9uIG5vdCBhc3Np' +
    'Z25lZABkaXNwb3NlIGVycm9yAGZpbGUgbm90IHlldCBvcGVuAG9ubHkgcG9zaXRpdmUgaiBp' +
    'biAnaSBtb2QgaicAAGFycmF5IGJvdW5kIGVycm9yIGluIHVucGFjawBhcnJheSBib3VuZCBl' +
    'cnJvciBpbiBwYWNrAGFzc2VydGlvbiBmYWlsZWQAAGVycm9yIGluIHNxcnQAZXJyb3IgaW4g' +
    'bG4AZXJyb3IgaW4gZXhwAABtb3JlIGFyZ3MgZXhwZWN0ZWQAAEdUTyBkZXNjcmlwdG9yIGVy' +
    'cm9yAABhcmd1bWVudCBpZiBMSU4gdG9vIGhpZ2gAAGJhZCBtb25pdG9yIGNhbGwAAGJhZCBh' +
    'cmd1bWVudCBvZiBsYWUAcHJvZ3JhbSBjb3VudGVyIG91dCBvZiByYW5nZQAAYmFkIHBvaW50' +
    'ZXIgdXNlZAAAYWRkcmVzc2luZyBub24gZXhpc3RlbnQgbWVtb3J5AABjYXNlIGVycm9yAABp' +
    'bGxlZ2FsIHNpemUgYXJndW1lbnQAaWxsZWdhbCBpbnN0cnVjdGlvbgBoZWFwIG92ZXJmbG93' +
    'AHN0YWNrIG92ZXJmbG93AABjb252ZXJzaW9uIGVycm9yAAB1bmRlZmluZWQgcmVhbAAAdW5k' +
    'ZWZpbmVkIGludGVnZXIAZGl2aWRlIGJ5IDAuMABkaXZpZGUgYnkgMAByZWFsIHVuZGVyZmxv' +
    'dwAAcmVhbCBvdmVyZmxvdwBpbnRlZ2VyIG92ZXJmbG93AABzZXQgYm91bmQgZXJyb3IAcmFu' +
    'Z2UgYm91bmQgZXJyb3IAYXJyYXkgYm91bmQgZXJyb3IACgBlcnJvciBudW1iZXIgADogAABm' +
    'aWxlIAAsIAAAVFJBUCENCiR3IAAAIxoBAAAA/xYBAO0WAgDdFgMAyxYEAL0WBQCtFgYAoRYH' +
    'AJMWCACBFgkAcRYKAF8WEABPFhEAQRYSAC0WEwAXFhQACxYVAOsVFgDZFRcAuxUYAKcVGQCV' +
    'FRoAexUbAGUVQABRFUEAQxVCADcVQwApFUQAFxVFAP0URgDhFEcAwxRIALEUSQCjFEoAjRRL' +
    'AHkUYABrFGEAXRRiAFEUYwBHFGQAOxRlAC0UZgAhFGcAFRRoAAkUaQD5E2oA5RP//wAAAAA=';

test('a real ACK-compiled Z80/CP/M .COM (Pascal, ack -mcpm) runs correctly on the layer', async () => {
    const com = new Uint8Array(Buffer.from(ACK_CPM_PRIMES_COM_B64, 'base64'));
    const {screen, terminated, exhausted} = await runCpmProgram({bytes: com, maxSteps: 8_000_000});
    assert.ok(terminated && !exhausted, 'the ACK-compiled program terminated');
    // ACK's Pascal runtime + a real sieve: the header line, the ten primes below
    // 30 printed through BDOS, and the computed count.
    assert.match(screen, /ACK on Z80\/CP\/M/);
    for (const prime of ['   2', '  29']) assert.ok(screen.includes(prime), `output contains "${prime}"`);
    assert.ok(screen.includes('primes: 10'), 'the program computed 10 primes below 30 (2..29)');
});

test('runAckCpmOutput runs the real ACK .COM (the stage-two entry a hosted ACK route uses)', async () => {
    const com = new Uint8Array(Buffer.from(ACK_CPM_PRIMES_COM_B64, 'base64'));
    const r = await runAckCpmOutput({com, maxSteps: 8_000_000});
    assert.ok(r.terminated);
    assert.ok(r.screen.includes('primes: 10'));
});

test('CP/M toolchain routes: ACK z80/cpm and SDCC are hosted; run path proven', async () => {
    const ack = CPM_TOOLCHAINS['ack-z80-cpm'];
    assert.ok(ack && ack.kind === 'hosted-cpm', 'ACK z80/cpm is a hosted CP/M route');
    assert.equal(ack.target, 'z80/cpm');
    assert.equal(ack.endpoint, null);            // no in-browser compile server stood up
    assert.equal(ack.verified, true);            // ACK z80/cpm built on CI; a real .COM runs (test above)
    assert.equal(ack.runProven, true);           // the RUN path IS proven
    const sdcc = CPM_TOOLCHAINS['sdcc-z80-cpm'];
    assert.ok(sdcc && sdcc.language === 'c');
    // These are NOT DOS-native routes.
    assert.equal(DOS_TOOLCHAINS['ack-z80-cpm'], undefined);
});

test('runCpmToolchain runs a produced .COM through the CP/M bench', async () => {
    const com = new Uint8Array(Buffer.from(SDCC_FACT_COM_B64, 'base64'));
    const r = await runCpmToolchain('sdcc-z80-cpm', com, {maxSteps: 5_000_000});
    assert.ok(r.terminated);
    assert.ok(r.screen.includes('8! = 40320'));
    // an unknown route, or non-bytes, is refused
    await assert.rejects(() => runCpmToolchain('nope', com), /unknown CP\/M toolchain/);
    await assert.rejects(() => runCpmToolchain('sdcc-z80-cpm', 'notbytes'), /produced \.COM bytes/);
});

// ---------------------------------------------------------------------------
// The 8.3 name a human title becomes.
//
// Found by driving the GUI, not by reading the code: importing a machine titled
// "CP/M 2.2 live" from the Machine Manager and clicking Run produced
//   error  not a valid 8.3 CP/M filename: CPM2.2LI.COM
// and the machine never booted. The old derivation stripped illegal characters
// but KEPT every dot, then appended '.COM' to the first eight of what was left
// — so any title carrying a dot of its own produced two.
test('a human title becomes a legal CP/M 8.3 name, dots and all', () => {
    // The case that broke the boot.
    assert.equal(cpmFileName('CP/M 2.2 live'), 'CPM22LIV.COM');

    // One dot, at most 8 before it and 3 after, uppercase A-Z0-9 only — for
    // every input, which is the property the inline version did not have.
    const legal = /^[A-Z0-9]{1,8}\.[A-Z0-9]{1,3}$/;
    for (const name of [
        'CP/M 2.2 live', 'bbcbasic.com', '', null, undefined, 'FOO', '.profile',
        'trailing.', 'my prog.dat', 'x.toolongext', 'v1.2.3 build', '...',
        'a'.repeat(40), '  ', '____', 'ünïcödé.cöm'
    ]) {
        assert.match(cpmFileName(name), legal, `${JSON.stringify(name)} is not 8.3`);
    }

    // A real extension survives; a tail too long to be one is part of the name.
    assert.equal(cpmFileName('bbcbasic.com'), 'BBCBASIC.COM');
    assert.equal(cpmFileName('my prog.dat'), 'MYPROG.DAT');
    assert.equal(cpmFileName('x.toolongext'), 'XTOOLONG.COM');
    assert.equal(cpmFileName('data', 'DAT'), 'DATA.DAT');
    // Nothing usable left → a name, never an empty one.
    assert.equal(cpmFileName('...'), 'PROG.COM');

    // What the FCB reader in this same module would read back is the same
    // shape it writes, which is why the two live together.
    assert.equal(cpmFileName('BBCBASIC.COM'), 'BBCBASIC.COM'.toUpperCase());
});

const READ_BUFFER_AT_0200 = Uint8Array.of(
    0x11, 0x00, 0x02,  // LD DE,0200h (input buffer)
    0x0e, 10,          // LD C,10 (Read Console Buffer)
    0xcd, 5, 0,        // CALL 5
    0x3e, 1,           // LD A,1 (returns here only after a completed read)
    0xc9               // RET
);

test('CP/M Ctrl-U and Ctrl-X clear buffered input without returning to the program', async () => {
    const bench = await createCpmZ80Bench({bytes: READ_BUFFER_AT_0200});
    const {mem, cpu} = bench.machine;
    mem[0x0200] = 32;
    bench.cpm.run(16);
    for (const [typed, echo] of [
        ['NO\x15', 'NO\b \b\b \b'],
        ['BAD\x18', 'NO\b \b\b \bBAD\b \b\b \b\b \b']
    ]) {
        bench.sendKeys(typed);
        bench.cpm.run(16);
        assert.equal(cpu.pc, BDOS);
        assert.equal(bench.report().stdout, echo);
    }
    bench.sendKeys('OK\r');
    assert.equal(bench.cpm.run(16).terminated, true);
    assert.deepEqual([...mem.subarray(0x0201, 0x0204)], [2, 0x4f, 0x4b]);
    assert.ok(bench.report().stdout.endsWith('OK\r\n'));
    assert.equal(cpu.a, 1);
});

test('CP/M Ctrl-C at the start of a buffered read warm boots the guest', async () => {
    const exits = [];
    const bench = await createCpmZ80Bench({bytes: READ_BUFFER_AT_0200, onExit: code => exits.push(code)});
    const {mem, cpu} = bench.machine;
    mem[0x0200] = 8;
    for (let i = 0; i < 16; i++) bench.step();
    assert.equal(cpu.pc, BDOS);

    bench.sendKeys('\x03');
    for (let i = 0; i < 16; i++) bench.step();
    assert.equal(bench.terminated, true);
    assert.equal(cpu.pc, BDOS, 'the transient program did not resume');
    assert.deepEqual(exits, [0]);
    assert.equal(bench.report().stdout, '');
});

test('CP/M sequential I/O cannot cross the 8 MiB random-record boundary', async () => {
    const fcb = fileFcb('LARGE   DAT');
    fcb[12] = 31;
    fcb[14] = 15;
    fcb[32] = 127; // the last addressable record (65535)
    const length = 8 * 1024 * 1024;
    const files = new Map([['LARGE.DAT', new Uint8Array(length)]]);
    const result = await runCpmFileCalls([21, 21, 36], files, fcb);
    assert.equal(files.get('LARGE.DAT').length, length);
    assert.equal(files.get('LARGE.DAT')[length - 128], 0x67, 'the last record is writable');
    assert.deepEqual([...result.fcb.slice(33)], [0, 0, 1], 'cursor stays at the end');

    const read = await runCpmFileCalls([20], files, result.fcb);
    assert.equal(read.status, 1, 'sequential read at the end returns EOF');
    const write = await runCpmFileCalls([21], files, result.fcb);
    assert.equal(write.status, 1, 'sequential write at the end returns disk full');
    assert.equal(files.get('LARGE.DAT').length, length);

    files.set('LARGE.DAT', new Uint8Array(length + 128));
    const oversized = await runCpmFileCalls([20], files, result.fcb);
    assert.equal(oversized.status, 1, 'the guest cannot read past the limit in an oversized host file');
    assert.equal(oversized.readback, 0x67, 'a failed read leaves DMA unchanged');
});

test('CP/M Open preserves the requested extent and record and reports its record count', async () => {
    const data = new Uint8Array(129 * 128 + 1);
    data[0] = 0x11;
    data[129 * 128] = 0x42;
    const files = new Map([['RESUME.DAT', data]]);
    const fcb = fileFcb('RESUME  DAT');
    fcb[12] = 1;    // extent starting at record 128
    fcb[15] = 99;   // stale extent count
    fcb[32] = 1;    // second record of the extent

    const opened = await runCpmFileCalls([15], files, fcb);
    assert.equal(opened.status, 0);
    assert.equal(opened.fcb[12], 1);
    assert.equal(opened.fcb[15], 2);
    assert.equal(opened.fcb[32], 1);

    const read = await runCpmFileCalls([15, 20], files, fcb);
    assert.equal(read.status, 0);
    assert.equal(read.readback, 0x42);
    assert.equal(read.fcb[32], 2);

    fcb[12] = 2;  // no directory entry for this extent
    const missing = await runCpmFileCalls([15], files, fcb);
    assert.equal(missing.status, 0xff);
    assert.deepEqual(missing.fcb, fcb);
});

test('CP/M Make initializes the extent and allocation fields of an empty file', async () => {
    const files = new Map();
    const fcb = fileFcb('NEW     DAT');
    fcb.fill(0x55, 12, 33);
    fcb.set([1, 2, 3], 33);
    const made = await runCpmFileCalls([22], files, fcb);
    assert.equal(made.status, 0);
    assert.deepEqual(made.fcb.subarray(12, 33), new Uint8Array(21));
    assert.deepEqual(made.fcb.subarray(33), fcb.subarray(33), 'the random record is caller-owned');
    assert.deepEqual(files.get('NEW.DAT'), new Uint8Array());
});

test('CP/M Get and Set IOBYTE share the page-zero byte with the guest', async () => {
    const bytes = Uint8Array.of(
        0x1e, 0xa5,        // LD E,A5h
        0x0e, 8,           // LD C,8 (Set IOBYTE)
        0xcd, 5, 0,        // CALL 5
        0x3a, 3, 0,        // LD A,(0003h)
        0x32, 0, 2,        // LD (0200h),A
        0x3e, 0x12,        // LD A,12h
        0x32, 3, 0,        // LD (0003h),A
        0x0e, 7,           // LD C,7 (Get IOBYTE)
        0xcd, 5, 0,        // CALL 5
        0xc9               // RET
    );
    const bench = await createCpmZ80Bench({bytes});
    assert.equal(bench.cpm.run(32).terminated, true);
    assert.equal(bench.machine.mem[0x0200], 0xa5, 'Set updates the guest byte');
    assert.equal(bench.machine.cpu.a, 0x12, 'Get observes the guest write');
    assert.equal(bench.machine.cpu.l, 0x12, 'BDOS also returns the byte in L');
});

test('CP/M Ctrl-E moves the console to a new line without submitting the buffer', async () => {
    const bench = await createCpmZ80Bench({bytes: READ_BUFFER_AT_0200});
    const {mem, cpu} = bench.machine;
    mem[0x0200] = 8;
    bench.sendKeys('AB\x05');
    bench.cpm.run(16);
    assert.equal(cpu.pc, BDOS);
    assert.equal(bench.report().stdout, 'AB\r\n');

    bench.sendKeys('C\r');
    assert.equal(bench.cpm.run(16).terminated, true);
    assert.deepEqual([...mem.subarray(0x0201, 0x0205)], [3, 0x41, 0x42, 0x43]);
    assert.equal(bench.report().stdout, 'AB\r\nC\r\n');
});

test('CP/M Ctrl-R redraws the edited line at the prompt column', async () => {
    const bytes = Uint8Array.of(
        0x1e, 0x3e,        // LD E,'>'
        0x0e, 2,           // LD C,2 (Console Output)
        0xcd, 5, 0,        // CALL 5
        ...READ_BUFFER_AT_0200
    );
    const bench = await createCpmZ80Bench({bytes});
    const {mem, cpu} = bench.machine;
    mem[0x0200] = 8;
    bench.sendKeys('XYZ\b\x12');
    bench.cpm.run(16);
    assert.equal(cpu.pc, BDOS);
    assert.equal(bench.report().stdout, '>XYZ\b \b#\r\n XY');

    bench.sendKeys('!\r');
    assert.equal(bench.cpm.run(16).terminated, true);
    assert.deepEqual([...mem.subarray(0x0201, 0x0205)], [3, 0x58, 0x59, 0x21]);
    assert.equal(bench.report().stdout, '>XYZ\b \b#\r\n XY!\r\n');
});

test('CP/M Console Output and Print String expand tabs without changing Direct Console Output', async () => {
    const bytes = Uint8Array.of(
        ...[0x41, 9, 0x42, 8, 9].flatMap(char => [0x1e, char, 0x0e, 2, 0xcd, 5, 0]),
        0x11, 0x00, 0x02,  // LD DE,0200h (message)
        0x0e, 9,           // LD C,9 (Print String)
        0xcd, 5, 0,        // CALL 5
        0x1e, 9,           // LD E,9 (TAB)
        0x0e, 6,           // LD C,6 (Direct Console I/O)
        0xcd, 5, 0,        // CALL 5
        0xc9               // RET
    );
    const bench = await createCpmZ80Bench({bytes});
    bench.machine.mem.set(new TextEncoder().encode('C\tD\r\n\tE$'), 0x0200);
    assert.equal(bench.cpm.run(64).terminated, true);
    const expected = 'A       B\b        C       D\r\n        E\t';
    const report = bench.report();
    assert.equal(report.stdout, expected);
    assert.equal(report.stdoutChars, expected.length);
});

test('CP/M wildcard Open resolves the first matching file with the requested extent', async () => {
    const first = new Uint8Array(128 * 128 + 1);
    first[128 * 128] = 0x42;
    const second = new Uint8Array(first.length);
    second[128 * 128] = 0x43;
    const files = new Map([
        ['HELP0.TXT', Uint8Array.of(0x41)], // matches the name but has no second extent
        ['HELP1.COM', second],             // matches the name but has the wrong type
        ['HELP2.TXT', first],
        ['HELP3.TXT', second]
    ]);
    const pattern = fileFcb('HELP?   TXT');
    pattern[0] = 1;    // explicit drive A
    pattern[12] = 1;   // second extent
    const read = await runCpmFileCalls([15, 20], files, pattern);
    assert.equal(read.status, 0);
    assert.equal(read.fcb[0], 1, 'Open preserves the drive');
    assert.equal(new TextDecoder().decode(read.fcb.subarray(1, 12)), 'HELP2   TXT');
    assert.equal(read.readback, 0x42);
    assert.equal(read.fcb[15], 1, 'Open reports the selected extent’s record count');

    pattern[0] = 2;
    const unmounted = await runCpmFileCalls([15], files, pattern);
    assert.equal(unmounted.status, 0xff);
    assert.deepEqual(unmounted.fcb, pattern);
});

test('CP/M Search First with a question-mark drive scans the mounted directory', async () => {
    const files = new Map([
        ['ONE.TXT', new Uint8Array(128 * 128 + 1)],
        ['TWO.COM', Uint8Array.of(0x42)]
    ]);
    const pattern = fileFcb('MISSING BIN');
    pattern[0] = 0x3f;
    pattern[12] = 7; // ignored along with name and type
    const entries = await runCpmDirectorySearch(files, pattern, [17, 18, 18, 18]);
    assert.deepEqual(entries.map(entry => entry && [
        new TextDecoder().decode(entry.subarray(1, 12)), entry[12]
    ]), [['ONE     TXT', 0], ['ONE     TXT', 1], ['TWO     COM', 0], null]);
});

test('CP/M exact directory extents do not alias extents in higher modules', async () => {
    const files = new Map([['LARGE.BIN', new Uint8Array(32 * 128 * 128 + 1)]]);
    const pattern = fileFcb('LARGE   BIN');
    pattern[14] = 1; // Search First resets S2 for a definite extent
    const entries = await runCpmDirectorySearch(files, pattern, [17, 18]);
    assert.deepEqual(entries.map(entry => entry && [entry[12], entry[14], entry[15]]), [[0, 0, 128], null]);
});

const callCpmBdos = fn => [0x0e, fn, 0xcd, 5, 0]; // LD C,fn; CALL 5
const cpmUserCode = code => [0x1e, code, ...callCpmBdos(32)]; // LD E,code; Set/Get User

test('CP/M user areas isolate same-named files and report the active user', async () => {
    const files = new Map([['SAME.DAT', Uint8Array.of(0x41)]]);
    const bytes = Uint8Array.of(
        ...cpmUserCode(1),
        ...cpmUserCode(0xff),
        0x32, 0x00, 0x03,  // LD (0300h),A (active user)
        0x11, 0x00, 0x02,  // LD DE,0200h (FCB)
        ...callCpmBdos(15),
        0x32, 0x01, 0x03,  // LD (0301h),A (Open in user 1)
        ...callCpmBdos(22),
        0x32, 0x02, 0x03,  // LD (0302h),A (Make in user 1)
        ...callCpmBdos(21),
        ...cpmUserCode(0),
        0x11, 0x00, 0x02,
        0xaf,              // XOR A
        0x32, 0x20, 0x02,  // LD (0220h),A (rewind CR)
        ...callCpmBdos(15),
        ...callCpmBdos(20),
        0x3a, 0x80, 0x00,  // LD A,(0080h) (original user-0 data)
        0x32, 0x03, 0x03,  // LD (0303h),A
        ...callCpmBdos(19), // delete the user-0 file
        ...cpmUserCode(1),
        0x11, 0x00, 0x02,
        0xaf,              // XOR A
        0x32, 0x20, 0x02,  // LD (0220h),A (rewind CR)
        ...callCpmBdos(15),
        ...callCpmBdos(20),
        0xc9
    );
    const bench = await createCpmZ80Bench({bytes, files});
    const {mem, cpu} = bench.machine;
    mem.set(fileFcb('SAME    DAT'), 0x0200);
    mem[0x0080] = 0x42;
    assert.equal(bench.cpm.run(128).terminated, true);
    assert.deepEqual([...mem.subarray(0x0300, 0x0304)], [1, 0xff, 0, 0x41]);
    assert.equal(cpu.a, 0, 'the user-1 read succeeds after deleting the user-0 file');
    assert.equal(mem[0x0080], 0x42);
    assert.equal(files.has('SAME.DAT'), false, 'the supplied host map represents user 0');
});

test('CP/M question-mark drive searches report entries from all user areas', async () => {
    const files = new Map([['SAME.DAT', Uint8Array.of(0x41)]]);
    const bytes = Uint8Array.of(
        ...cpmUserCode(1),
        0x11, 0x00, 0x02,  // LD DE,0200h (FCB)
        ...callCpmBdos(22),
        ...cpmUserCode(0),
        0x11, 0x00, 0x02,
        ...callCpmBdos(17),
        0x32, 0x00, 0x03,  // LD (0300h),A (regular search)
        ...callCpmBdos(18),
        0x32, 0x01, 0x03,  // LD (0301h),A (only user-0 entry)
        0x3e, 0x3f,        // LD A,'?'
        0x32, 0x00, 0x02,  // LD (0200h),A
        ...callCpmBdos(17),
        0x3a, 0x80, 0x00,  // LD A,(0080h) (first DMA entry's user)
        0x32, 0x02, 0x03,  // LD (0302h),A
        ...callCpmBdos(18),
        0x3a, 0x80, 0x00,  // LD A,(0080h) (second DMA entry's user)
        0x32, 0x03, 0x03,  // LD (0303h),A
        ...callCpmBdos(18),
        0xc9
    );
    const bench = await createCpmZ80Bench({bytes, files});
    const {mem, cpu} = bench.machine;
    mem.set(fileFcb('SAME    DAT'), 0x0200);
    assert.equal(bench.cpm.run(128).terminated, true);
    assert.deepEqual([...mem.subarray(0x0300, 0x0304)], [0, 0xff, 0, 1]);
    assert.equal(cpu.a, 0xff, 'the cross-user search finds exactly two entries');
});

test('CP/M Compute File Size honors wildcard matches and the guest record limit', async () => {
    const files = new Map([
        ['SIZE1.DAT', new Uint8Array(129)],
        ['SIZE2.DAT', new Uint8Array(257)],
        ['SIZE3.TXT', new Uint8Array(900)]
    ]);
    const result = await runCpmFileCalls([35], files, fileFcb('SIZE?   DAT'));
    assert.equal(result.status, 0);
    assert.deepEqual([...result.fcb.subarray(33)], [3, 0, 0], 'the largest matching file has three records');

    files.set('SIZE2.DAT', new Uint8Array(8 * 1024 * 1024 + 1));
    const oversized = await runCpmFileCalls([35], files, fileFcb('SIZE2   DAT'));
    assert.equal(oversized.status, 0);
    assert.deepEqual([...oversized.fcb.subarray(33)], [0, 0, 1], 'the size stops at 65536 accessible records');
});
