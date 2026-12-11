#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Optional standalone benchmark only. Keep both gallery and tour pins
// intact while comparing the two implementations on the same ROM.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {compact, tightenKeywords} from './lib/electron-basic-ii-compact.mjs';
import {ports} from './probe-electron-basic-ii.mjs';
import {basicTape} from './lib/electron-basic-ii-tape.mjs';
import {runPrompts} from './probe-electron-memory.mjs';

// Each sample stores two printable 5-bit groups, high then low. Decode
// them as a 10-bit VDU y value without changing plot resolution.
// &70/71 x, &72 integer step, &73 remainder in sevenths, &74 count,
// &75 paced mode, &76 period in bytes, &77 low-byte temporary.
// The two exact integer zooms use a sentinel in &73. At +/- 7 days
// add the extra horizontal unit every seventh step, even after clipping.
const setup = `DEF PROCsetup
DIM code% 127,row% 66
FOR i%=0 TO 2 STEP 2:P%=code%
[OPT i%
STY &76:LDY #4
.loop% LDA #25:JSR &FFEE:TYA:JSR &FFEE
LDA &70:JSR &FFEE:LDA &71:JSR &FFEE
LDA row%,X:ASL A:ASL A:ASL A:ASL A:ASL A:STA &77
LDA row%+1,X:AND #31:ORA &77:JSR &FFEE
LDA row%,X:AND #31:LSR A:LSR A:LSR A:JSR &FFEE
LDA &75:BEQ fast%:TXA:PHA:LDA #19:JSR &FFF4:PLA:TAX
.fast% DEC &74:BEQ done%
INX:INX:CPX &76:BNE step%:LDX #0
.step% INC &73:LDA &73:CMP #7:BNE same%:LDA #0:STA &73:SEC:BCS add%
.same% CLC
.add% LDA &70:ADC &72:STA &70:BCC plot%:INC &71
.plot% LDY #5:JMP loop%
.done% RTS
]
NEXT
IF P%>code%+128 STOP
ENDPROC`;

// A date correction followed by H needs more stack than a plot alone.
// Remove optional keyword spaces in both controls and trials, leaving
// strings (including packed sine samples) and assembler lines intact.
function pack (lines) {
    return compact(lines).map(line => line.split(/("[^"]*")/).map((part, i) =>
        i % 2 ? part : tightenKeywords(part, true)).join(''));
}

export function waveEdition (edition) {
    assert.equal(edition.id, 'biorhythms');
    const lines = edition.lines.map(line => line.replace(/^\d+/, ''));
    const at = lines.findIndex(line => line.startsWith('IF aa%=1 wave$='));
    assert.ok(at > 0 && lines[at + 8] === 'NEXT' && lines[at + 9].startsWith('PROCdisc('));
    for (let i = 0; i < 3; i++) {
        const digits = lines[at + i].split('"')[1];
        assert.match(digits, /^\d+$/);
        assert.equal(digits.length, 3 * (23 + 5 * i));
        const table = digits.match(/.../g).map(v => String.fromCharCode(64 + (v >> 5), 64 + (v & 31))).join('');
        lines[at + i] = 'IF aa%=' + (i + 1) + ' $row%="' + table + '"';
    }
    const plot = [
        '!&70=640+ab%*540/k%', '?&72=540 DIV k%', '?&73=(ab%+7) MOD 7',
        'IF k%<>7 ?&73=128', '?&74=ae%-ab%+1:?&75=aq%', 'X%=2*((j%+ab%) MOD e%):Y%=2*e%:CALL code%'
    ];
    // Keep all branch targets valid until compact() renumbers the lines.
    lines.splice(at + 3, plot.length, ...plot);
    lines[4] += ':PROCsetup';
    const result = pack(lines).concat(setup.split('\n')).map((line, i) => i + 1 + line);
    return {...edition, lines: result};
}

async function journey (checkout, edition, tape) {
    const screens = [];
    const limits = [];
    let tokenized;
    const keys = 'ZZ1N30HQ';
    function* commands () {
        yield 'MODE 6';
        if (tape) assert.match((yield 'LOAD""').output, /BIORHYTHMS\s+00/);
        else for (const line of edition.lines) assert.equal((yield line).output, '>', line);
        const entered = yield 'RUN';
        assert.doesNotMatch(entered.output, / at line \d+/);
        const result = yield '';
        assert.doesNotMatch(result.output, / at line \d+/);
        assert.equal(screens.length, keys.length);
        assert.equal(result.himem, 0x3000);
        // At each limit, the visible interval is clipped to two days
        // on one side. Exercise the fractional x step and the original
        // optional one-frame delay after each point.
        for (const day of [2, 3652056]) {
            const clipped = yield 'PROCbc(0,' + day + '):k%=7:aq%=TRUE:PROCbe';
            assert.doesNotMatch(clipped.output, / at line \d+/);
            assert.match(clipped.output, />$/);
            limits.push(createHash('sha256').update(clipped.output, 'latin1').digest('hex'));
        }
    }
    await runPrompts(checkout, commands(), ({memory, top, frames, stack, free, output}) => {
        const bytes = (address, length) => Buffer.from(Array.from({length}, (_, i) => memory.readmem(address + i, true)));
        if (!tokenized) tokenized = bytes(0xe00, top - 0xe00);
        assert.ok(screens.length < keys.length && stack > free);
        screens.push({frames, gap: stack - free,
            display: createHash('sha256').update(bytes(0x3000, 20480)).digest('hex'),
            stream: createHash('sha256').update(output, 'latin1').digest('hex')});
        return keys.charCodeAt(screens.length - 1);
    }, null, tape);
    return {screens, tokenized, limits};
}

export async function benchmark (checkout, base) {
    const edition = waveEdition(base);
    const before = await journey(checkout, base);
    // Control for the existing BASIC line packer independently. This
    // comparison isolates the effect of replacing the per-day loop.
    const packed = await journey(checkout, {...base,
        lines: pack(base.lines.map(line => line.replace(/^\d+/, ''))).map((line, i) => i + 1 + line)});
    const after = await journey(checkout, edition);
    const tape = basicTape(base.id, after.tokenized);
    const replay = await journey(checkout, edition, tape);
    assert.deepEqual(replay.tokenized, after.tokenized);
    const signatures = run => [...run.screens.map(({display, stream}) => [display, stream]), run.limits];
    assert.deepEqual(signatures(packed), signatures(before));
    assert.deepEqual(signatures(after), signatures(before));
    assert.deepEqual(signatures(replay), signatures(before));
    for (const index of [0, 1, 2, 6]) {
        assert.ok(after.screens[index].frames < packed.screens[index].frames, 'Plot regression at ' + index);
    }
    const stats = run => ({bytes: run.tokenized.length, frames: run.screens.map(s => s.frames),
        freeAtKey: Math.min(...run.screens.map(s => s.gap))});
    return {edition, tape, report: {
        language: base.language, before: stats(before), packed: stats(packed), after: stats(after), replay: stats(replay)
    }};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values: {elkjs, out}} = parseArgs({options: {elkjs: {type: 'string'}, out: {type: 'string'}}});
    if (!elkjs) throw Error('Provide --elkjs with the pinned checkout');
    if (out) await mkdir(out);
    for (const original of await ports('biorhythms')) {
        const {edition, tape, report} = await benchmark(elkjs, original);
        if (out) {
            await writeFile(join(out, edition.name + '.bas'), edition.lines.join('\n') + '\n', {flag: 'wx'});
            await writeFile(join(out, edition.name + '.uef'), tape, {flag: 'wx'});
        }
        console.log(JSON.stringify(report));
    }
}
