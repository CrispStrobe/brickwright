// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {bootCrispBasic} from '../rom/cpc/test/harness.mjs';
import {checkZ80Assembly, z80ArrayCall, z80ArrayOutput} from './support/z80-oracle.mjs';

// Explicit integration suite. Missing machine or interpreter inputs fail the run.
const board = file => pathToFileURL(resolve(process.env.BW_BOARD, file));
const [com, ccpBdos, bios, {BbcZ80Runner}, {Z80Machine, CPM64K}, {createCpmSystem}] = await Promise.all([
    readFile(process.env.BBCZ80_COM), readFile(board('roms/cpm/cpm22-64k.bin')), readFile(board('roms/cpm/bios.bin')),
    import(board('src/bbc-z80-runner.js')), import(board('src/z80-machine.js')), import(board('src/cpm-system.js'))
]);

function inspectCpm(source) {
    let out = '';
    const sys = createCpmSystem({ccpBdos, bios, Z80Machine, CPM64K, files: {'BBCBASIC.COM': com},
        onSerial: byte => { out += String.fromCharCode(byte); }});
    function waitFor(prompt, mark) {
        for (let i = 0; i < 4_000_000; i++) {
            sys.step();
            if (out.length > mark && out.endsWith(prompt)) return;
        }
        throw new Error('CP/M prompt timeout. Last output ' + JSON.stringify(out.slice(-160)));
    }
    waitFor('A>', 0);
    for (const line of ['BBCBASIC', ...source.trim().split(/\r?\n/), 'RUN']) {
        const mark = out.length;
        sys.sendText(line + '\r');
        waitFor('>', mark);
        if (line === 'RUN') {
            const output = out.slice(mark, -1).replace(/^RUN\r?\n/, '');
            return {output, read: address => sys.machine.mem[address]};
        }
    }
}

async function inspectCpc(source) {
    const machine = await bootCrispBasic({capture: true});
    machine.run(50);
    const enter = line => {
        machine.feed(line + '\n');
        for (let i = 0; i < 400 && !machine.idle(); i++) machine.run(1);
        assert.ok(machine.idle(), 'CPC prompt timeout on ' + line);
    };
    for (const line of source.trim().split(/\r?\n/)) enter(line);
    machine.clearOut();
    enter('RUN');
    const output = Buffer.from(machine.out).toString('latin1').replace(/>$/, '');
    return {output, read: address => machine.M._bw_mem_read(machine.h, address)};
}

test('CP/M assembles all 696 canonical Z80 encodings', () => checkZ80Assembly(inspectCpm));
test('CPC assembles all 696 canonical Z80 encodings', () => checkZ80Assembly(inspectCpc));

const onCpm = source => inspectCpm(source).output;
const onCpc = async source => (await inspectCpc(source)).output;

function onRunner(source) {
    const runner = new BbcZ80Runner({com});
    runner.start(source, {maxSteps: 4_000_000});
    let result;
    do { result = runner.pump(); } while (!result.done);
    assert.equal(result.reason, 'ok');
    return runner.programOutput;
}

function onPortable(source) {
    const machine = createAssemblyInterpreter(source, {assembler: 'z80'});
    for (const event of machine.events) assert.ok(['basic', 'cpu'].includes(event.kind));
    return machine.snapshot().text;
}

for (const run of [onRunner, onCpm, onCpc, onPortable]) {
    test(run.name + ' / whole arrays share cells and expose the BBCZ80 dimensions and real bytes', async () => {
        assert.deepEqual((await run(z80ArrayCall)).trim().split(/\s+/).map(Number), z80ArrayOutput);
    });
    test(run.name + ' / IX descriptors alias a repeated integer and update a string, byte and array cell', async () => {
        const source = `10 DIM c% 63
20 DIM arr%(1)
30 n%=40:arr%(1)=5:octet&=9:s$="abc"
40 P%=c%
50 [OPT 2
60 LD L,(IX+2):LD H,(IX+3):INC (HL)
65 LD L,(IX+5):LD H,(IX+6):INC (HL)
70 LD L,(IX+8):LD H,(IX+9):LD (HL),1
80 LD L,(IX+11):LD H,(IX+12):INC (HL)
90 LD L,(IX+14):LD H,(IX+15):INC (HL)
100 RET
110 ]
120 CALL c%,n%,n%,s$,octet&,arr%(1)
130 PRINT n%
140 PRINT s$
150 PRINT octet&
160 PRINT arr%(1)
170 END`;
        assert.deepEqual((await run(source)).trim().split(/\s+/), ['42', 'a', '10', '6']);
    });
    test(run.name + ' / forward JR and both HL pairs contribute to USR', async () => {
        const source = `10 DIM code% 31
20 FOR pass%=0 TO 2 STEP 2
30 P%=code%
40 [OPT pass%
50 JR keep:LD HL,0:RET
60 .keep LD HL,&1234:EXX:LD HL,&2345:RET
70 ]
80 NEXT
90 PRINT ;USR(code%)
100 END`;
        assert.equal((await run(source)).trim(), String(0x23451234));
    });
    for (const n of [6, 9]) {
        for (const name of ['multiply', 'table']) {
            test(`${run.name} / ${name} with n%=${n}`, async () => {
                const file = new URL(`../examples/assembler/z80/${name}.bas`, import.meta.url);
                const source = (await readFile(file, 'utf8')).replace('n%=6', 'n%=' + n);
                const output = await run(source);
                const expected = name === 'multiply' ? [7 * n] : Array.from({length: 8}, (_, i) => (i + 1) * n);
                assert.deepEqual(output.trim().split(/\r?\n/).map(line => line.trim()), expected.map(String));

                // Repeat on a fresh machine. The extra BASIC lines can move
                // table%, so check LD HL against the buffer in this same run.
                const table = name === 'table';
                const probe = source.replace(/\d+ END\s*$/, [
                    ...(table ? ['180 PRINT ;table%'] : []),
                    '190 FOR i%=0 TO ' + (table ? 12 : 15),
                    '200 PRINT ;code%?i%', '210 NEXT', '220 END'
                ].join('\n'));
                const lines = (await run(probe)).trim().split(/\r?\n/).map(line => line.trim());
                assert.deepEqual(lines.splice(0, expected.length), expected.map(String));
                const address = table ? Number(lines.shift()) : 0;
                if (table) assert.ok(Number.isInteger(address) && address > 0 && address <= 65535);
                // SDASZ80 encodings, with the data address in little-endian order.
                const bytes = table ?
                    [0x21, address & 255, address >> 8, 6, 8, 0xaf, 0xc6, n, 0x77, 0x23, 0x10, 0xfa, 0xc9] :
                    [6, n, 0x21, 0, 0, 0x11, 7, 0, 0x19, 0x10, 0xfd, 0xd9, 0x21, 0, 0, 0xc9];
                assert.deepEqual(lines, bytes.map(String));
            });
        }
    }
}
