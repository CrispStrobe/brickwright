// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {buildEsp8266Basic, ESP8266_OPEN_RUNTIME} from '../services/esp8266-crispbasic/build.mjs';
import {packageSourceRoot} from '../test/helpers/package-source.mjs';

const [runtimeDir, compiler] = process.argv.slice(2);
assert.ok(runtimeDir && compiler, 'Pass an esp8266js checkout and the path to xtensa-lx106-elf-gcc.');
const buildDir = await mkdtemp(join(tmpdir(), 'esp8266-crispbasic-'));

try {
    const source = `PROCpinMode(2,"output")
X%=40
PRINT X%+2
PRINT 4.25
PROCdigitalWrite(2,1)
PRINT "HIGH"
PROCdelay(20)
PROCdigitalWrite(2,0)
PRINT "LOW"
INPUT LINE "Type a line";A$
PRINT ;LEN(A$);":";LEFT$(A$,5);":";RIGHT$(A$,5)
FOR I%=1 TO 2400
    B$=STRING$(128+I% MOD 509,"X")
    C$=LEFT$(B$,LEN(B$)-17)
NEXT I%
PRINT "HEAP OK"
B$=STRING$(100000,"X")
PRINT "UNEXPECTED"
END
`;
    const image = new Uint8Array(await buildEsp8266Basic({source, work: buildDir, runtimePath: runtimeDir, compiler,
        heapTest: fileURLToPath(new URL('../test/fixtures/esp8266-crispbasic/heap-contract.c', import.meta.url))}));
    const {createDebugTarget} = await import(pathToFileURL(join(packageSourceRoot('bw-board'), 'index.js')).href);
    const edges = [];
    let now = 0n;
    const board = {
        advanceTo(time) { now = time; },
        setPin(name, mode, high) {
            if (name === 'GPIO2' && mode === 'pushpull') edges.push({high, at: now});
        }
    };
    const {adapter} = await createDebugTarget('esp8266', {board, image});
    let serial = '';
    adapter.onSerial(byte => { serial += String.fromCharCode(byte); });
    const serialLines = () => serial.trim().split(/\r?\n/).map(line => line.trim());
    const bootSerial = ['42', '4.25', 'HIGH', 'LOW', 'Type a line?'];
    const advanceToOutput = (text, slices) => {
        for (let i = 0; i < slices && !serial.includes(text); ++i) adapter.advanceNs(1_000_000);
        assert.ok(serial.includes(text), `Expected ${JSON.stringify(text)} in ${JSON.stringify(serial)}`);
    };
    advanceToOutput('HIGH\r\n', 40);
    assert.deepEqual(serialLines(), bootSerial.slice(0, 3));
    assert.equal(edges.at(-1).high, true);
    advanceToOutput('Type a line? ', 40);
    assert.deepEqual(serialLines(), bootSerial);
    assert.deepEqual(edges.map(edge => edge.high), [false, true, false]);
    const pulseMs = Number(edges[2].at - edges[1].at) / 1e6;
    assert.ok(pulseMs >= 19.9 && pulseMs <= 20.2, `GPIO2 pulse lasted ${pulseMs} ms`);
    const type = line => adapter.sendSerial(Buffer.from(line + '\r\n', 'ascii'));
    type('alpha ' + 'x'.repeat(49) + ' omega');
    for (let i = 0; i < 80 && !serial.includes('out of memory'); ++i) adapter.advanceNs(10_000_000);
    assert.equal(adapter.fault, null);
    assert.deepEqual(serialLines().slice(5, 7), ['61:alpha:omega', 'HEAP OK']);
    assert.match(serialLines().at(-1), /^BASIC line \d+: out of memory$/);
    assert.doesNotMatch(serial, /UNEXPECTED/);
    const firstRun = serialLines();

    serial = '';
    edges.length = 0;
    adapter.resetToProgram();
    advanceToOutput('Type a line? ', 80);
    assert.deepEqual(serialLines(), bootSerial);
    type('again');
    advanceToOutput('5:again:again\r\n', 10);
    assert.equal(adapter.fault, null);
    assert.equal(serialLines()[5], '5:again:again');
    console.log(JSON.stringify({runtime: ESP8266_OPEN_RUNTIME, compiler: execFileSync(compiler, ['--version'], {encoding: 'utf8'}).split('\n')[0],
        serial: firstRun, gpio2: edges.map(edge => edge.high), pulseMs, restarted: true,
        bytes: image.length, sha256: createHash('sha256').update(image).digest('hex')}, null, 2));
} finally {
    await rm(buildDir, {recursive: true, force: true});
}
