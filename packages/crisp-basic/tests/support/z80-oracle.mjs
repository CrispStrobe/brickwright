// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {disasmZ80} from '../../src/assembler/bw-board/z80-disasm.js';

// Enumerate canonical opcode positions without consulting the encoder or the
// editor. Exclude ignored prefixes, ED aliases, SLL, index halves and indexed
// CB forms with an extra register destination.
function pages() {
    const all = Array.from({length: 256}, (_, i) => i);
    const main = all.filter(op => ![0xcb, 0xdd, 0xed, 0xfd].includes(op));
    const cb = all.filter(op => op < 0x30 || op >= 0x38);
    const ed = [
        0x40, 0x41, 0x42, 0x43, 0x44, 0x45, 0x46, 0x47, 0x48, 0x49, 0x4a, 0x4b, 0x4d, 0x4f,
        0x50, 0x51, 0x52, 0x53, 0x56, 0x57, 0x58, 0x59, 0x5a, 0x5b, 0x5e, 0x5f,
        0x60, 0x61, 0x62, 0x67, 0x68, 0x69, 0x6a, 0x6f, 0x72, 0x73, 0x78, 0x79, 0x7a, 0x7b,
        0xa0, 0xa1, 0xa2, 0xa3, 0xa8, 0xa9, 0xaa, 0xab, 0xb0, 0xb1, 0xb2, 0xb3, 0xb8, 0xb9, 0xba, 0xbb
    ];
    const index = [
        0x09, 0x19, 0x21, 0x22, 0x23, 0x29, 0x2a, 0x2b, 0x34, 0x35, 0x36, 0x39,
        0x46, 0x4e, 0x56, 0x5e, 0x66, 0x6e, 0x70, 0x71, 0x72, 0x73, 0x74, 0x75, 0x77, 0x7e,
        0x86, 0x8e, 0x96, 0x9e, 0xa6, 0xae, 0xb6, 0xbe, 0xe1, 0xe3, 0xe5, 0xe9, 0xf9
    ];
    const result = [main.map(op => [op]), cb.map(op => [0xcb, op]), ed.map(op => [0xed, op])];
    for (const prefix of [0xdd, 0xfd]) {
        result.push(index.map(op => [prefix, op]));
        result.push(cb.filter(op => (op & 7) === 6).map(op => [prefix, 0xcb, 0xf9, op]));
    }
    return result;
}

function instruction(opcodes) {
    const image = [...opcodes, 0xa5, 0x34];
    const {text, bytes} = disasmZ80(address => image[address], 0);
    // DIM allocates at different addresses on each machine. Adjust relative
    // destinations using P% while keeping the expected displacement byte $A5.
    const source = /^(JR|DJNZ) /.test(text)
        ? text.replace(/\$[0-9A-F]+$/, 'P%-89') : text.replaceAll('$', '&');
    return {source, bytes};
}

function checkImage(output, read, batch, host) {
    const addresses = output.trim().split(/\s+/).map(Number);
    assert.equal(addresses.length, 2, host + ' output: ' + output);
    const [start, end] = addresses;
    assert.ok(Number.isInteger(start) && start > 0 && end <= 65536, host + ' output: ' + output);
    let pc = start;
    for (const {source, bytes} of batch) {
        assert.deepEqual(Array.from({length: bytes.length}, (_, i) => read(pc + i)), bytes, host + ' / ' + source);
        pc += bytes.length;
    }
    assert.equal(pc, end, host + ' final P%');
}

export function z80OpcodeRows() {
    const groups = pages();
    assert.deepEqual(groups.map(group => group.length), [252, 248, 56, 39, 31, 39, 31]);
    const rows = groups.flat().map(instruction);
    assert.equal(new Set(rows.map(row => row.bytes.join(','))).size, 696);
    assert.equal(rows.reduce((n, row) => n + row.bytes.length, 0), 1416);

    return rows;
}

export async function checkZ80Assembly(run) {
    const rows = z80OpcodeRows();
    // Assemble only. The guest cannot execute HALT or service I/O. Batches
    // bound the resident interpreter's line storage and per-run step budget.
    for (let index = 0; index < rows.length; index += 64) {
        const batch = rows.slice(index, index + 64);
        const source = ['DIM code% 255', 'FOR pass%=0 TO 2 STEP 2', 'P%=code%', '[OPT pass%',
            ...batch.map(row => row.source), ']', 'NEXT', 'PRINT ;code%', 'PRINT ;P%', 'END']
            .map((line, i) => (i + 1) * 10 + ' ' + line).join('\n');
        const {output, read} = await run(source);
        checkImage(output, read, batch, run.name);
    }
}

// All four environments can run this same numbered source. The first
// argument aliases the last cell of the second and fourth arguments.
// Use the array descriptor to reach the rank, both sizes and first cell.
export const z80ArrayCall = `10 DIM code% 127,buf% 15
20 DIM grid(1,2)
30 grid(0,0)=3.625:grid(1,2)=-1.25:n=-13
40 P%=code%
50 [OPT 2
60 LD A,(IX+1):LD (buf%),A
70 LD A,(IX+4):LD (buf%+1),A
80 LD L,(IX+5):LD H,(IX+6):LD E,(HL):INC HL:LD D,(HL)
90 EX DE,HL:LD DE,buf%+2:LD BC,10:LDIR
100 LD L,(IX+2):LD H,(IX+3):LD DE,3:ADD HL,DE
110 LD A,(HL):XOR &80:LD (HL),A
120 LD L,(IX+8):LD H,(IX+9):INC (HL)
130 LD L,(IX+11):LD H,(IX+12):LD E,(HL):INC HL:LD D,(HL)
140 EX DE,HL:LD DE,8:ADD HL,DE:LD A,(HL):XOR &80:LD (HL),A
150 RET
160 ]
170 CALL code%,grid(1,2),grid(),n,grid()
180 FOR i%=0 TO 11
190 PRINT ;buf%?i%
200 NEXT
210 PRINT ;grid(0,0)
220 PRINT ;grid(1,2)
230 PRINT ;n
240 END`;

export const z80ArrayOutput = [5, 69, 2, 2, 0, 3, 0, 0, 0, 0, 104, 129, -3.625, 1.25, -12];
