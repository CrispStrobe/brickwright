#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Local research only. No emulator, ROM, tape or original application is
// supplied. Test the project's current numbered ASCII listings on BASIC II.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {constants, createContext, runInContext} from 'node:vm';
import {asciiText, starterEditions} from './probe-electron-profiles.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const names = ['elkjs', 'processor', 'display', 'tape', 'keyboard', 'sheila', 'memory', 'sound',
    'js-unzip', 'uef_file'].map(name => name + '.js');

async function boot (checkout) {
    const [os, basic, ...files] = await Promise.all(['os.rom', 'basic.rom', ...names]
        .map(name => readFile(join(checkout, name))));
    assert.equal(sha(Buffer.concat(files)), '31160f93e4d4bb5a4a0ea4fbfa362cec5e6a8069da1d963048b43d1a2217f107',
        'Expected dmcoles/elkjs ff123355407f79a91f808e31222dcca5d51ea87f');
    assert.equal(sha(os), 'b63f851d79498f598999d923b7c9f62e2525c34f0b9cd2d4b328b89d622dcda4');
    assert.equal(sha(basic), '45bd55dc0f6f0f8f1fe9e2481de7def206565eec8f600ba3068b849ca4132079');
    const media = {'./os.rom': os, './basic.rom': basic};
    let tick;
    const context = createContext(constants.DONT_CONTEXTIFY);
    Object.assign(context, {
        performance,
        setTimeout: callback => { tick = callback; },
        document: {getElementById: () => ({getContext: () => ({
            createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)}),
            putImageData () {}
        })})},
        XMLHttpRequest: class {
            open (method, file) {
                assert.ok(Object.hasOwn(media, file));
                this.response = media[file];
            }
            send () { this.onload(); }
        }
    });
    context.window = context;
    files.forEach((file, i) => runInContext(file.toString('utf8'), context, {filename: names[i]}));
    const {ElkJs} = context;
    let cpu, memory, sheila;
    const makeProcessor = ElkJs.Processor;
    ElkJs.Processor = options => {
        memory = options.memory;
        sheila = options.sheila;
        cpu = makeProcessor(options);
        return cpu;
    };
    const machine = ElkJs('screen');
    const mount = tape => {
        media['./starter.uef'] = Uint8Array.from(tape).buffer;
        machine.setAutoLoad(false);
        machine.setLoadSpeed(2);
        machine.openFile('./starter.uef');
    };
    return {cpu, memory, mount, sheila, advance: () => tick()};
}

// Drive OSWORD 0 (line editor) at the 6502 call boundary. This accelerates
// entry and preserves case. Tokenization, program insertion, execution and
// all allocations still happen in the unmodified BASIC II ROM.
export async function runPrompts (checkout, commands, play, sound, tape, recorder) {
    const {cpu, memory, mount, sheila, advance} = await boot(checkout);
    if (tape) mount(tape);
    const read = memory.readmem;
    const word = address => read(address, true) + 256 * read(address + 1, true);
    let output = '';
    let stackAtOutput = 0;
    let writeChar;
    let input;
    let frames = 0;
    let result;
    let running = false;
    let recording = false;
    memory.readmem = (address, direct) => {
        if (address !== 0xfff1 && address !== writeChar && !(play && (address === 0xffe0 || address === 0xfff4)) &&
            !(recorder && (address === 0xffce || address === 0xffd4))) return read(address, direct);
        const regs = cpu.makeSnapshotData();
        if (regs[6] + 256 * regs[7] !== address) return read(address, direct);
        // ElkJS has tape input only. A test may capture OSFIND output
        // and OSBPUT at the MOS entry points. Input always uses the ROM.
        if (recorder && running && (address === 0xffce || address === 0xffd4)) {
            if (address === 0xffce && regs[1] === 128) {
                const at = regs[3] + 256 * regs[4];
                let name = '';
                while (name.length < 11 && read(at + name.length, true) !== 13) {
                    name += String.fromCharCode(read(at + name.length, true));
                }
                recorder.open(name);
                recording = true;
                regs[1] = 3;
            } else if (recording && regs[4] === 3 && address === 0xffd4) recorder.write(regs[1]);
            else if (recording && regs[4] === 3 && regs[1] === 0) {
                recorder.close();
                recording = false;
            } else return read(address, direct);
            regs[2] &= ~1;
            cpu.loadSnapshot(regs, 1);
            return 0x60;
        }
        if (address === writeChar) {
            output += String.fromCharCode(regs[1]);
            stackAtOutput = Math.max(stackAtOutput, word(6) - word(4));
            return read(address, direct);
        }
        // During an optional port check, supply GET and positive INKEY
        // reads at OSRDCH and OSBYTE 129. Leave other OS services alone.
        if (address === 0xffe0 || address === 0xfff4) {
            const timed = address === 0xfff4;
            if (result?.done || !running || (timed && (regs[1] !== 129 || regs[4] !== 0))) return read(address, direct);
            const code = play({output, frames, memory, mount, timed, stack: word(4), free: word(2), top: word(0x12)});
            if (code === undefined) return read(address, direct);
            frames = 0;
            regs[timed ? 3 : 1] = code;
            if (timed) regs[4] = 0;
            regs[2] &= ~1;
            cpu.loadSnapshot(regs, 1);
            return 0x60;
        }
        if (sound && running && regs[1] === 7) {
            const address = regs[3] + 256 * regs[4];
            sound(Array.from({length: 4}, (_, i) => word(address + 2 * i) << 16 >> 16));
        }
        if (regs[1] !== 0 || result?.done) return read(address, direct);
        writeChar = word(0x20e); // WRCHV
        frames = 0;
        result = commands.next({
            output, stackAtOutput, memory, lomem: word(0), free: word(2), himem: word(6), top: word(0x12)
        });
        if (result.done) return read(address, direct);
        input = result.value;
        if (play && input === 'RUN') running = true;
        output = '';
        stackAtOutput = 0;
        const control = regs[3] + 256 * regs[4];
        const buffer = word(control);
        assert.match(input, /^[ -~]*$/);
        assert.ok(input.length <= read(control + 2, true), 'Too long for OSWORD 0: ' + input);
        for (let i = 0; i < input.length; i++) memory.writemem(buffer + i, input.charCodeAt(i));
        memory.writemem(buffer + input.length, 13);
        regs[4] = input.length; // Y
        regs[2] &= ~1; // clear carry
        cpu.loadSnapshot(regs, 1);
        return 0x60; // RTS in place of the OSWORD entry jump for this call only
    };
    let tapeFrames = 0;
    while (!result?.done) {
        // The motor can also be active during CHAIN from a running program.
        const loading = tape && (input === 'LOAD""' || sheila.tapeMotor);
        if (!frames) tapeFrames = 0;
        if (loading) tapeFrames++;
        if (++frames - tapeFrames > (running ? (recorder?.frameBudget ?? 2500) : 500) || tapeFrames > 16000) {
            throw Error('No prompt after ' + (input ?? 'boot') + ' ' + output.slice(-120));
        }
        // While inserting numbered lines we only need CPU execution.
        // Advance a normal frame during boot and for interactive commands.
        if (running || !input || !/^\d/.test(input)) advance();
        else for (let row = 0; row < 312; row++) cpu.runCode();
    }
    return result.value;
}

// Only the slim generator's uppercase keywords, lowercase identifiers and
// literal array extents. Ignore examples inside quoted learner prompts.
export function inventory (numbered) {
    const ascii = asciiText(numbered);
    assert.match(ascii, /^[ -~\n]+$/);
    const lines = ascii.split('\n');
    const code = ascii.replace(/^\d+ REM .*|"(?:[^"\n]|"")*"|(?:PROC|FN|@)[a-z]+[%$]?/gm, ' ');
    const arrays = [];
    for (const [, list] of code.matchAll(/\bDIM\b([^:\n]*)/g)) {
        const declarations = list.trim().split(/(?<=\)),/);
        for (const item of declarations) {
            const match = /^([a-z]+[%$]?)\((\d+(?:,\d+)*)\)$/.exec(item);
            assert.ok(match, 'Expected literal slim array bounds: ' + item);
            const [, name, bounds] = match;
            const dimensions = bounds.split(',').map(Number);
            const elements = dimensions.reduce((n, bound) => n * (1 + bound), 1);
            const bytes = elements * (/[%$]$/.test(name) ? 4 : 5);
            arrays.push({item, name, bytes});
        }
    }
    const words = new Set(code.match(/[a-z][a-zA-Z0-9]*[%$]?\(?/g));
    const scalars = [...words].filter(word => !word.endsWith('('));
    assert.deepEqual([...words].filter(word => word.endsWith('(')).sort(), arrays.map(a => a.name + '(').sort());
    assert.equal(lines[3], '4 DEF PROCmain');
    assert.match(lines[4], /^5 LOCAL [a-z%$,]+$/);
    assert.equal(code.match(/\bMODE\b/g)?.length, 1);
    const mode = Number(code.match(/\bMODE ([19])$/m)[1]);
    return {lines, sha256: sha(ascii), mode, arrays, scalars, payload: arrays.reduce((n, a) => n + a.bytes, 0)};
}

function* prompt (line) {
    const state = yield line;
    assert.equal(state.output, '>', line + ': ' + JSON.stringify(state.output));
    return state;
}

function* calibration () {
    const modes = [];
    for (const mode of [1, 4, 5, 6]) {
        yield 'MODE ' + mode;
        const {output, lomem, top, free, himem} = yield 'PRINT PAGE,TOP,LOMEM,HIMEM';
        const [page, printedTop, printedLomem, printedHimem] = output.match(/\d+/g).map(Number);
        assert.deepEqual([printedTop, printedLomem, printedHimem], [top, lomem, himem]);
        assert.equal(free, page + 2);
        modes.push({mode, page, himem, screen: 32768 - himem, available: himem - page});
    }
    // A% is a resident integer, so asking for the next free address does
    // not allocate another name. Check the size of a four-byte string and its variable.
    const filled = yield* prompt('s$="ABCD"');
    assert.equal(filled.free - filled.lomem, 12);
    const {output} = yield 'DIM A% -1:PRINT A%';
    assert.equal(Number(output.match(/\d+/)[0]), filled.free);
    yield* prompt('NEW');
    return modes;
}

function* allocations ({arrays, scalars, lines}) {
    // TURTLE alone exceeds the whole machine. Measure each DIM separately
    // in a clean workspace, then tally the deltas, including descriptors.
    let arrayBytes = 0;
    for (const {item, bytes} of arrays) {
        const before = yield* prompt('CLEAR');
        const after = yield* prompt('DIM ' + item);
        const delta = after.free - before.free;
        assert.ok(delta > bytes, item);
        arrayBytes += delta;
    }
    const before = yield* prompt('CLEAR');
    let after = before;
    for (const variable of scalars) {
        after = yield* prompt(variable + (variable.endsWith('$') ? '=""' : '=0'));
    }
    // Sample the BASIC stack under the actual entry procedure's LOCAL list.
    // This includes PRINT's effects and does not model a complete call tree.
    yield* prompt('NEW');
    for (const line of [...lines.slice(1, 5), '6 PRINT "HERE"', '7 ENDPROC']) yield* prompt(line);
    const {output, stackAtOutput} = yield 'RUN';
    assert.equal(output, 'HERE\n\r>');
    assert.ok(stackAtOutput > 0);
    yield* prompt('NEW');
    return {arrayBytes, scalarBytes: after.free - before.free, stackSample: stackAtOutput};
}

function* measure (listing, page) {
    const {lines} = listing;
    let partial = 0;
    let firstRefusal = null;
    for (const line of lines) {
        const {output, top} = yield line;
        if (output === '>') continue;
        assert.equal(output, '\n\rLINE space\n\r>', line + ' ' + JSON.stringify(output));
        assert.equal(firstRefusal, null);
        firstRefusal = Number(line.split(' ')[0]);
        // Count the two-byte CR FF terminator only once if the listing
        // had to be tokenized in two workspaces.
        partial = top - page - 2;
        yield* prompt('NEW');
        yield* prompt(line);
    }
    const {output, top, lomem} = yield 'PRINT TOP-PAGE';
    assert.equal(Number(output.match(/\d+/)[0]), top - page);
    assert.equal(top, lomem);
    const programBytes = partial + top - page;
    const result = {programBytes, firstRefusal};
    if (!firstRefusal) {
        const run = yield 'RUN';
        result.startup = run.output.replace(/[\x00-\x1f]/g, '').replace(/>$/, '');
        result.heapAtReturn = run.free - run.lomem;
        assert.match(result.startup, / at line \d+$/);
        if (result.startup === 'Bad MODE at line 6' && programBytes < 8704) {
            assert.equal(lines[5], '6 MODE 1');
            yield* prompt('2 MODE 1:PROCmain');
            yield* prompt('6 REM');
            const moved = yield 'RUN';
            result.modeFirst = moved.output.replace(/^\x16\x01/, '').trim().replace(/\s*>$/, '');
        }
    }
    yield* prompt('NEW');
    yield 'MODE 6';
    return result;
}

function* collect (listings) {
    const modes = yield* calibration();
    const records = [];
    for (const {id, language, numbered} of listings) {
        const item = inventory(numbered);
        const memory = yield* allocations(item);
        const measured = yield* measure(item, modes[0].page);
        records.push({id, language, sha256: item.sha256, mode: item.mode, lines: item.lines.length,
            payload: item.payload, ...memory, ...measured});
    }
    return {modes, records};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values} = parseArgs({options: {elkjs: {type: 'string'}}});
    const listings = await starterEditions();
    const report = values.elkjs ? await runPrompts(values.elkjs, collect(listings)) : {
        records: listings.map(({id, language, numbered}) => {
            const {sha256, mode, lines, payload, arrays, scalars} = inventory(numbered);
            return {id, language, sha256, mode, lines: lines.length, payload, arrays: arrays.length, scalars: scalars.length};
        })
    };
    console.log(JSON.stringify(report, null, 2));
}
