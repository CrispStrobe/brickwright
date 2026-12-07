// SPDX-License-Identifier: BSD-3-Clause
// Authored C -> SDCC (real WASM stages) -> relocated listing -> debug info ->
// the real emu8051 debug target. Proves source breakpoints and source steps on
// the machine that runs the image, against a program whose control flow makes
// "advance to the next text line" wrong.
import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

import {compileWithToolchain} from '../overlay/scratch-gui/src/lib/sdcc-wasm/compiler.js';
import {createSourceDebugInfo, sdccSourceDebugInfo, sdccListingRows, sitesFromRows, sourceDigest, sdccDataSymbols,
    sdccLocalSymbols, readSdccLocals, walkSdccFrames, readSdccCallStack}
    from '../overlay/scratch-gui/src/lib/code-debug-info.js';
import {createSourceStep} from '../overlay/scratch-gui/src/lib/code-source-stepper.js';
import {createMcs51SourceMachine} from '../overlay/scratch-gui/src/lib/bw-debug/mcs51-source-machine.js';
import {createSourceDebugController} from '../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js';
import {load8051Hex} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import emu from '../overlay/scratch-gui/src/lib/emu8051/emu8051.js';
import {importPackageSource} from './helpers/package-source.mjs';

const distUrl = new URL('../overlay/scratch-gui/src/lib/sdcc-wasm/dist/', import.meta.url);
const TOOLCHAIN = existsSync(fileURLToPath(new URL('sdcc.js', distUrl)));
const skip = TOOLCHAIN ? false : 'the GPL SDCC toolchain is not present (not tracked here; fetched from its own origin)';
const require = createRequire(import.meta.url);

async function toolchain () {
    const factory = async name => {
        const source = await readFile(new URL(`${name}.js`, distUrl), 'utf8');
        const module = {exports: {}};
        const filename = fileURLToPath(new URL(`${name}.js`, distUrl));
        Function('module', 'exports', 'require', '__filename', '__dirname',
            source.replace(/export default createSDCC;\s*$/, ''))(module, module.exports, require, filename, dirname(filename));
        return module.exports;
    };
    const packed = JSON.parse(await readFile(new URL('runtime.json', distUrl), 'utf8'));
    return {
        factories: await Promise.all(['cc1', 'sdcc', 'sdas8051', 'sdld'].map(factory)),
        runtime: new Map(Object.entries(packed.files).map(([name, data]) => [name, Uint8Array.from(Buffer.from(data, 'base64'))])),
        resolve: name => pathToFileURL(fileURLToPath(new URL(name, distUrl))).href
    };
}

// Line numbers are part of the contract; keep them in the comments.
const LESSON = [
    '#include <8051.h>',                                        // 1
    'unsigned char count;',                                     // 2
    '',                                                         // 3
    'void tick(void) {',                                        // 4
    '    count++;',                                             // 5
    '}',                                                        // 6
    '',                                                         // 7
    'void main(void) {',                                        // 8
    '    unsigned char i;',                                     // 9
    '    P1 = 0;',                                              // 10
    '    for (i = 0; i < 2; i++) {',                            // 11
    '        P1 ^= 0x01;',                                      // 12
    '        tick();',                                          // 13
    '    }',                                                    // 14
    '    while (1) {',                                          // 15
    '        if (count & 1) P1 |= 0x02; else P1 &= ~0x02;',     // 16
    '        count++;',                                         // 17
    '    }',                                                    // 18
    '}',                                                        // 19
    ''
].join('\n');

const sourceIdentity = text => ({id: 'code-document-1', digest: sourceDigest(text)});

async function lesson (program = LESSON) {
    const out = await compileWithToolchain(program, {target: 'stc12c5a60s2', disassemble: true}, await toolchain());
    assert.equal(out.success, true, out.error);
    const info = sdccSourceDebugInfo(out.listing, {source: sourceIdentity(program), imageText: out.hex});
    const {createEmu8051Adapter, createEmu8051DebugTarget, BoardImpl} = await importPackageSource('bw-board/index.js');
    const core = await emu();
    const adapter = createEmu8051Adapter(core, {fosc: 11059200, part: 'stc12c5a60s2'});
    const board = new BoardImpl();
    board.setNetlist([], []);
    board.setPower(true);
    adapter.attachBoard(board);
    assert.equal(load8051Hex(core, out.hex), 0);
    const target = createEmu8051DebugTarget(core, {clockHz: 11059200});
    target.reset();
    const machine = createMcs51SourceMachine(target);
    const p1 = () => target.readMem('sfr', 0x90, 1)[0];
    const step = (unit, call = 'into') => {
        const engine = createSourceStep({info, machine, unit, call});
        let result = engine.advance(500);
        for (let n = 0; n < 10000 && !result.done; n++) result = engine.advance(500);
        assert.equal(result.done, true, 'the source step did not land');
        return result;
    };
    const runToLine = line => {
        const binding = info.resolveLine(line);
        const handles = binding.sites.map(site => target.setBreakpoint({kind: 'code', addr: site.start}));
        target.run();
        for (let n = 0; n < 1000 && target.state() === 'running'; n++) target.runFor(1_000_000);
        handles.forEach(handle => target.clearBreakpoint(handle));
        return binding;
    };
    const close = () => { target.detach(); adapter.destroy(); };
    return {out, info, target, machine, p1, step, runToLine, close};
}

test('SDCC listing rows become disjoint stopping sites per authored line', {skip, timeout: 60000}, async () => {
    const {out, info, close} = await lesson();
    try {
        // Equate and label rows are not code; the vector table is not line 4.
        const rows = sdccListingRows(out.listing.asm);
        assert.ok(rows.every(row => row.size >= 1 && row.addr >= 0x40), 'vector table attributed to C');
        assert.deepEqual(info.resolveLine(15).status, 'adjusted', 'while (1) emits only a label');
        assert.equal(info.resolveLine(15).line, 16);
        assert.equal(info.resolveLine(8).line, 10, 'a function header binds to its first statement');
        assert.equal(info.resolveLine(11).sites.length, 2, 'for header: initialisation and increment/test');
        assert.equal(info.resolveLine(3).status, 'adjusted');
        assert.equal(info.resolveLine(1000).status, 'unbound');
        for (const line of [5, 10, 12, 13, 16, 17]) assert.equal(info.resolveLine(line).status, 'bound', `line ${line}`);
        // A stop inside a statement's code is attributed, but not "about to run".
        const site = info.resolveLine(16).sites[0];
        assert.equal(info.locate(site.start).exact, true);
        assert.equal(info.locate(site.start + 2).exact, false);
        assert.equal(info.locate(site.start + 2).line, 16);
        assert.equal(info.locate(0), null, 'the reset vector is unmapped runtime code');
        assert.equal(info.describes(sourceIdentity(LESSON)), true);
        assert.equal(info.describes(sourceIdentity(LESSON.replace('P1 = 0;', 'P1 = 1;'))), false);
    } finally {
        close();
    }
});

test('breakpoint, step line and the port latch agree on the real 8051', {skip, timeout: 60000}, async () => {
    const {out, info, target, machine, p1, step, runToLine, close} = await lesson();
    try {
        const binding = runToLine(12);
        assert.equal(binding.status, 'bound');
        let at = info.locate(machine.pc());
        assert.deepEqual([at.line, at.exact], [12, true], 'the breakpoint stops before P1 ^= 0x01 runs');
        assert.equal(p1() & 1, 0, 'the toggle has not run yet');

        let result = step('line');
        assert.equal(result.reason, 'step');
        assert.equal(result.location.line, 13);
        assert.equal(p1() & 1, 1, 'one line step retired exactly the port write');

        // Into an authored callee, then out to the caller mid-statement.
        result = step('line');
        assert.deepEqual([result.location.line, result.location.exact], [5, true]);
        result = step('line', 'out');
        assert.equal(result.reason, 'return');
        assert.deepEqual([result.location.line, result.location.exact], [13, false]);

        // The loop goes BACK to the for header, then the body again: a stepper
        // that compares text line numbers or assumes fall-through fails here.
        assert.equal(step('line').location.line, 11);
        assert.equal(step('line').location.line, 12);
        assert.equal(step('line').location.line, 13);
        result = step('line', 'over');
        assert.equal(result.location.line, 11, 'tick() completed natively; no stop on line 5');
        // The listing locates the global; its live value is the two ticks so far.
        const count = sdccDataSymbols(out.listing.asm).find(symbol => symbol.name === 'count');
        assert.deepEqual([count.space, count.size], ['iram', 1]);
        assert.equal(target.readMem(count.space, count.addr, 1)[0], 2);
        // Loop exit, then the while body. SDCC attributes the loop's backward
        // jump to main's closing brace (line 19), so that is a real stop; the
        // label-only `while (1)` line never is.
        const visited = [];
        for (let n = 0; n < 6; n++) visited.push(step('line', 'over').location.line);
        assert.deepEqual(visited, [16, 17, 19, 16, 17, 19]);
    } finally {
        close();
    }
});

test('statement steps enter an authored callee and report its return mid-statement', {skip, timeout: 60000}, async () => {
    const {step, runToLine, close} = await lesson();
    try {
        runToLine(10);
        const stops = [];
        for (let n = 0; n < 7; n++) {
            const {reason, location} = step('statement');
            stops.push(`${location.line}${location.exact ? '' : '~'}:${reason}`);
        }
        // `~` marks a stop inside a statement: after tick() returns, line 13
        // still has to pop its saved register before the for increment runs.
        assert.deepEqual(stops, ['11:step', '12:step', '13:step', '5:step', '6:step', '13~:return', '11:step']);
    } finally {
        close();
    }
});

test('the controller binds breakpoints before start and names every stop', {skip, timeout: 60000}, async () => {
    const {info, target, machine, p1, close} = await lesson();
    const queue = [];
    let changes = 0;
    const controller = createSourceDebugController({info, target, machine, budget: 50,
        schedule: callback => queue.push(callback), onChange: () => changes++});
    const drain = () => { for (let n = 0; n < 100000 && queue.length; n++) queue.shift()(); };
    const runUntilHalt = () => {
        target.run();
        for (let n = 0; n < 1000 && target.state() === 'running'; n++) target.runFor(1_000_000);
    };
    // What the runner sees when the session reports a halt.
    let lastWhy = null;
    target.onHalt(why => { lastWhy = why; });
    try {
        // Line 10 runs exactly once, right after reset: bound before the run.
        const bindings = controller.setBreakpoints([10, 15, 400]);
        assert.deepEqual(bindings.map(b => [b.requested, b.status, b.line]),
            [[10, 'bound', 10], [15, 'adjusted', 16], [400, 'unbound', null]]);
        runUntilHalt();
        const first = controller.noteHalt(lastWhy);
        assert.deepEqual([first.reason, controller.location().line, controller.location().exact], ['breakpoint', 10, true]);

        // A source step is asynchronous and bounded; Code sees one stop.
        assert.equal(controller.step('line'), undefined);
        assert.equal(controller.busy, true);
        assert.match(controller.step('line').unsupported, /already in progress/);
        drain();
        assert.equal(controller.busy, false);
        assert.equal(controller.stop.reason, 'step');
        assert.ok(controller.stop.id > first.id, 'each stop has a new identity');
        assert.equal(controller.location().line, 11);

        // Run to a line: temporary breakpoints are removed once reached.
        controller.setBreakpoints([]);
        assert.equal(controller.armRunTo(12).accepted, true);
        runUntilHalt();
        assert.equal(controller.noteHalt(lastWhy).reason, 'run-to');
        assert.deepEqual([controller.location().line, p1() & 1], [12, 0]);
        assert.equal(controller.armRunTo(1000).accepted, false);

        // Pause during a step reports where execution really is.
        controller.step('line-over');
        queue.length = 0;
        const paused = controller.cancel();
        assert.equal(paused.reason, 'pause');
        assert.equal(controller.snapshot(true).stop.reason, 'pause');
        assert.equal(controller.snapshot(false).location, null, 'no location while running');
        assert.ok(changes >= 3);
    } finally {
        controller.dispose();
        close();
    }
});

test('a location is withheld when live code no longer matches the listing', {skip, timeout: 60000}, async () => {
    const {info, target, machine, runToLine, close} = await lesson();
    const controller = createSourceDebugController({info, target, machine, schedule: () => {}});
    try {
        runToLine(12);
        const site = info.resolveLine(12).sites[0];
        assert.ok(site.bytes?.length >= 1, 'the SDCC listing carries the site bytes');
        assert.deepEqual([controller.location().line, controller.location().diverged], [12, undefined]);
        // Rewrite the statement's opcode in code memory, as a self-modifying
        // program or an IAP flash write could. The arrow must not stay.
        target.writeMem('code', site.start, Uint8Array.of(site.bytes[0] ^ 0xff));
        const after = controller.location();
        assert.deepEqual([after.line, after.diverged, after.pc], [null, true, site.start]);
        target.writeMem('code', site.start, Uint8Array.of(site.bytes[0]));
        assert.equal(controller.location().line, 12, 'restoring the bytes restores the location');
    } finally {
        controller.dispose();
        close();
    }
});

test('a source map is refused without exact source and image identity', () => {
    assert.throws(() => createSourceDebugInfo({source: {id: 'x'}, image: {digest: 'y'}, sites: []}), /source identity/);
    assert.throws(() => createSourceDebugInfo({source: {id: 'x', digest: 'd'}, sites: []}), /image/);
    const info = createSourceDebugInfo({source: {id: 'x', digest: 'd'}, image: {digest: 'i'},
        sites: sitesFromRows([{addr: 0x10, size: 2, path: 'main.c', file: 'main.c', line: 3},
            {addr: 0x12, size: 1, path: 'main.c', file: 'main.c', line: 3},
            {addr: 0x13, size: 3, path: 'lib.c', file: 'lib.c', line: 3}]),
        isAuthored: path => path === 'main.c'});
    assert.equal(info.sites.length, 2, 'contiguous rows of one line form one site');
    assert.equal(info.locate(0x13).origin, 'other');
    assert.deepEqual(info.lines, [3]);
});

// Locals live where SDCC put them: a register of the active bank or a data
// label. Line numbers are part of the contract; keep them in the comments.
const LOCALS = [
    '#include <8051.h>',                                        // 1
    'int total;',                                               // 2
    '',                                                         // 3
    'int add(int a, unsigned char b) {',                        // 4
    '    int sum = a + b;',                                     // 5
    '    total += sum;',                                        // 6
    '    return sum;',                                          // 7
    '}',                                                        // 8
    '',                                                         // 9
    'void main(void) {',                                        // 10
    '    unsigned char i;',                                     // 11
    '    int acc = -5;',                                        // 12
    '    long big = -70000;',                                   // 13
    '    for (i = 0; i < 3; i++) {',                            // 14
    '        acc = add(acc, i);',                               // 15
    '        big += acc;',                                      // 16
    '        P1 = (unsigned char)big;',                         // 17
    '    }',                                                    // 18
    '    while (1) {}',                                         // 19
    '}',                                                        // 20
    ''
].join('\n');

test('locals of the stopped C function decode from their own homes on the real 8051', {skip, timeout: 60000}, async () => {
    const {out, info, target, runToLine, close} = await lesson(LOCALS);
    try {
        const table = sdccLocalSymbols(out.listing.asm, {source: LOCALS});
        assert.deepEqual(table.map(fn => fn.function), ['add', 'main']);
        // Parameters and locals with a data label are not globals.
        assert.deepEqual(sdccDataSymbols(out.listing.asm).map(symbol => symbol.name), ['total']);
        const read = () => {
            const regs = target.regs();
            const view = readSdccLocals(table, {pc: regs.pc, regs,
                readMem: (space, addr, size) => target.readMem(space, addr, size)});
            return view && {function: view.function,
                ...Object.fromEntries(view.variables.map(local => [local.name, local.value]))};
        };
        runToLine(16);
        assert.deepEqual(read(), {function: 'main', i: 0, acc: -5, big: -70000});
        runToLine(16);
        assert.deepEqual(read(), {function: 'main', i: 1, acc: -4, big: -70005});
        runToLine(6);
        const inAdd = read();
        assert.equal(inAdd.function, 'add');
        assert.equal(inAdd.b, 2, 'the memory parameter of the third call');
        assert.equal(target.readMem('iram', table[0].locals.find(local => local.name === 'b').addr, 1)[0], 2);
        runToLine(16);
        assert.deepEqual(read(), {function: 'main', i: 2, acc: -2, big: -70009});
    } finally {
        close();
    }
});

// Recursion: no call is in tail position, so every activation of depth()
// returns to an LCALL of depth. Lines are the contract.
const FRAMES = [
    '#include <8051.h>',                                        // 1
    'unsigned char deepest;',                                   // 2
    '',                                                         // 3
    'void leaf(unsigned char n) {',                             // 4
    '    deepest = n;',                                         // 5
    '}',                                                        // 6
    '',                                                         // 7
    'void depth(unsigned char n) {',                            // 8
    '    if (n == 0) { leaf(42); deepest++; return; }',         // 9
    '    depth(n - 1);',                                        // 10
    '    deepest++;',                                           // 11
    '}',                                                        // 12
    'void main(void) {',                                        // 13
    '    volatile long marker = -3;',                           // 14
    '    depth(2);',                                            // 15
    '    P1 = (unsigned char)marker;',                          // 16
    '    while (1) {}',                                         // 17
    '}',                                                        // 18
    ''
].join('\n');

test('caller frames are walked through verified calls, recursion included, on the real 8051', {skip, timeout: 60000}, async () => {
    const {out, info, target, runToLine, close} = await lesson(FRAMES);
    try {
        const table = sdccLocalSymbols(out.listing.asm, {source: FRAMES});
        runToLine(5);
        const regs = target.regs();
        const readMem = (space, addr, size) => target.readMem(space, addr, size);
        const frames = walkSdccFrames(table, {pc: regs.pc, sp: regs.sp, readMem});
        assert.deepEqual(frames.map(frame => [frame.function, info.locate(frame.callAt).line, frame.elided]),
            [['depth', 9, false], ['depth', 10, false], ['depth', 10, false], ['main', 15, false]]);
        const main = readSdccLocals(table, {pc: frames[3].callAt, regs, readMem, caller: true});
        assert.equal(main.variables.find(local => local.name === 'marker').value, -3,
            'a caller keeps its memory locals');
        const stack = readSdccCallStack(table, {pc: regs.pc, regs, readMem, info});
        assert.equal(stack.function, 'leaf');
        assert.deepEqual(stack.frames.map(frame => [frame.function, frame.line]),
            [['depth', 9], ['depth', 10], ['depth', 10], ['main', 15]]);
        assert.deepEqual(stack.frames[3].variables.find(local => local.name === 'marker'),
            {name: 'marker', home: 'memory', value: -3, where: main.variables.find(local => local.name === 'marker').where});
        // Outer depth() activations share the innermost one's memory: not shown as theirs.
        for (const frame of stack.frames.slice(1, 3)) {
            assert.ok(frame.variables.every(local => local.home !== 'memory'), JSON.stringify(frame.variables));
        }
    } finally {
        close();
    }
});

test('a call SDCC compiled as a tail jump leaves no frame, and the walk says so', {skip, timeout: 60000}, async () => {
    // leaf(42) and depth(n - 1) end their functions: SDCC emits LJMP, so
    // leaf returns straight into main and no depth activation is on the stack.
    const program = FRAMES.replace('leaf(42); deepest++; return;', 'leaf(42); return;')
        .replace('    deepest++;\n}\nvoid main', '\n}\nvoid main');
    const {out, info, target, runToLine, close} = await lesson(program);
    try {
        assert.match(out.listing.asm, /ljmp\s+_leaf/);
        const table = sdccLocalSymbols(out.listing.asm, {source: program});
        runToLine(5);
        const regs = target.regs();
        const frames = walkSdccFrames(table, {pc: regs.pc, sp: regs.sp,
            readMem: (space, addr, size) => target.readMem(space, addr, size)});
        assert.deepEqual(frames.map(frame => [frame.function, info.locate(frame.callAt).line, frame.elided]),
            [['main', 15, true]]);
    } finally {
        close();
    }
});

test('a caller keeps a register local by the pushes before its call, on the real 8051', {skip, timeout: 60000}, async () => {
    // Every byte of marker is used after depth(2), so SDCC keeps it in
    // registers and pushes them around the call (measured: R4-R7).
    const program = FRAMES.replace('    volatile long marker = -3;', '    long marker = (long)deepest - 3;')
        .replace('    P1 = (unsigned char)marker;', '    P1 = (unsigned char)(marker >> 16); P2 = (unsigned char)marker;');
    const {out, target, runToLine, close} = await lesson(program);
    try {
        const table = sdccLocalSymbols(out.listing.asm, {source: program});
        assert.equal(table.find(fn => fn.function === 'main').locals[0].home, 'registers');
        runToLine(5);
        const regs = target.regs();
        const stack = readSdccCallStack(table, {pc: regs.pc, regs,
            readMem: (space, addr, size) => target.readMem(space, addr, size)});
        const main = stack.frames.at(-1);
        assert.equal(main.function, 'main');
        assert.deepEqual(main.variables.find(local => local.name === 'marker'),
            {name: 'marker', home: 'registers', value: -3, where: 'R4:R5:R6:R7', saved: true});
    } finally {
        close();
    }
});

// A reentrant function keeps a local whose address is taken on its own
// stack frame, addressed from _bp; every activation has its own copy.
const REENTRANT = [
    '#include <8051.h>',                                        // 1
    'unsigned char deepest;',                                   // 2
    '',                                                         // 3
    'void bump(long *p) { *p += 1; }',                          // 4
    '',                                                         // 5
    'int fact(int n) __reentrant {',                            // 6
    '    long big = -7;',                                       // 7
    '    int r;',                                               // 8
    '    if (n <= 1) { deepest = 1; return 1; }',               // 9
    '    big -= n;',                                            // 10
    '    bump(&big);',                                          // 11
    '    r = n * fact(n - 1);',                                 // 12
    '    P1 = (unsigned char)big;',                             // 13
    '    return r;',                                            // 14
    '}',                                                        // 15
    '',                                                         // 16
    'void main(void) {',                                        // 17
    '    P2 = (unsigned char)fact(4);',                         // 18
    '    while (1) {}',                                         // 19
    '}',                                                        // 20
    ''
].join('\n');

test('each activation of a reentrant function reads its own stack locals on the real 8051', {skip, timeout: 60000}, async () => {
    const {out, info, target, runToLine, close} = await lesson(REENTRANT);
    try {
        const table = sdccLocalSymbols(out.listing.asm, {source: REENTRANT});
        const fact = table.find(fn => fn.function === 'fact');
        assert.ok(fact.frame, 'fact sets up a _bp frame');
        assert.deepEqual(fact.locals.find(local => local.name === 'big'),
            {name: 'big', home: 'stack', offset: 1, size: 4, type: {signed: true, float: false}});
        const read = () => {
            const regs = target.regs();
            return readSdccCallStack(table, {pc: regs.pc, regs, info,
                readMem: (space, addr, size) => target.readMem(space, addr, size)});
        };
        const bigOf = variables => variables.find(local => local.name === 'big')?.value;
        // Inside the third bump, from fact(2) before it adds: fact(4) went
        // -11 -> -10, fact(3) -10 -> -9, fact(2) holds -9.
        runToLine(4);
        runToLine(4);
        runToLine(4);
        const inBump = read();
        assert.equal(inBump.function, 'bump');
        assert.deepEqual(inBump.frames.map(frame => [frame.function, frame.line, bigOf(frame.variables)]),
            [['fact', 11, -9], ['fact', 12, -9], ['fact', 12, -10], ['main', 18, undefined]]);
        // At the base case, every waiting activation keeps its own big, bumped once.
        runToLine(9);
        const base = read();
        assert.equal(base.function, 'fact');
        assert.equal(bigOf(base.variables), -7, 'the base activation has run only its initialiser');
        assert.deepEqual(base.frames.map(frame => [frame.function, frame.line, bigOf(frame.variables)]),
            [['fact', 12, -8], ['fact', 12, -9], ['fact', 12, -10], ['main', 18, undefined]]);
    } finally {
        close();
    }
});
