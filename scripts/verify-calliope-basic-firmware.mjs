#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildCalliopeMiniV1} from '../services/calliope-crispbasic/build.mjs';
import {runBoards} from './lib/makecode-run-boards.mjs';

const [output, compilerEntry] = process.argv.slice(2);
assert.ok(output, 'Pass a new directory for the qualification outputs');
const work = resolve(output);
await mkdir(work);
const {compileSource} = await import(compilerEntry ? pathToFileURL(resolve(compilerEntry)).href
    : new URL('../packages/crisp-basic/src/compiler/index.mjs', import.meta.url).href);
const target = compilerEntry ? 'calliope-mini-v1' : 'microbit-v2';
const samplePins = compilerEntry ? [0, 1, 2, 22] : undefined;
const blink = `FOR P% = 0 TO 3
PROCpinMode(P%,"output")
PROCdigitalWrite(P%,1)
PRINT ;FNdigitalRead(P%)
PROCdelay(10)
PROCdigitalToggle(P%)
PRINT ;FNdigitalRead(P%)
PROCdelay(10)
NEXT P%
PROCpinMode(0,"input-pullup")
PRINT ;FNdigitalRead(0)
PROCdelay(10)
PROCpinMode(0,"input")
PRINT ;FNdigitalRead(0)
PROCdelay(10)
`;
const source = `${samplePins ? blink : ''}FOR I% = 1 TO 3
PRINT "CALLIOPE "; I%
NEXT I%
START% = FNmillis
PROCdelay(50)
PRINT ;"Elapsed ms: "; FNmillis - START%
PRINT 4.25
INPUT LINE "Type a line";A$
PRINT "RECEIVED ";A$
END
`;

// The bundled SDK compiler still supports the UART-only fixture. Pass a
// compiler with the Calliope source target to qualify its GPIO as well.
await writeFile(join(work, 'program.bas'), source);
const {hex, toolchain} = await buildCalliopeMiniV1({c: compileSource(source, {target, filename: 'program.bas'}).c, work});
const gpio = [];
const {boards: [result]} = await runBoards({
    boards: [{name: 'BASIC', target: 'calliopemini', hex, samplePins,
        serialInput: {fromMs: samplePins ? 250 : 100, bytes: new TextEncoder().encode('Calliope mini 1.x\r')}}],
    seconds: samplePins ? 0.4 : 0.2,
    onEvent(event) {
        if (event.type === 'gpio') gpio.push(event);
    },
    sliceMs: samplePins ? 1 : 5,
    sharedAir: false
});
assert.equal(result.model, 'calliope-mini-v1');
assert.equal(result.fault, null);
const lines = result.serial.trim().split(/\r?\n/).map(line => line.trim());
if (samplePins) {
    assert.deepEqual(lines.splice(0, 10), ['1', '0', '1', '0', '1', '0', '1', '0', '1', '0']);
    assert.deepEqual(gpio.map(({pin, high}) => [pin, high]),
        [...samplePins, 0].flatMap(pin => [[pin, true], [pin, false]]));
    for (let index = 0; index < gpio.length; index += 2) {
        const pulseMs = (gpio[index + 1].t - gpio[index].t) * 1000;
        assert.ok(pulseMs >= 9 && pulseMs <= 13, `GPIO ${gpio[index].pin}: ${pulseMs} ms pulse`);
    }
}
const [first, second, third, timing, real, ...remaining] = lines;
assert.deepEqual([first, second, third, real, ...remaining], ['CALLIOPE 1', 'CALLIOPE 2', 'CALLIOPE 3', '4.25',
    'Type a line?', 'RECEIVED Calliope mini 1.x']);
assert.match(timing, /^Elapsed ms: \d+$/);
const delayMs = Number(timing.split(': ')[1]);
assert.ok(delayMs >= 45 && delayMs <= 60, `50 ms guest delay measured as ${delayMs} ms`);

const receipt = {
    toolchain, compilerTarget: target, board: result.model, gpio, serial: result.serial, delayMs, fault: result.fault,
    hexSha256: createHash('sha256').update(hex).digest('hex')
};
await writeFile(join(work, 'qualification.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt, null, 2));
