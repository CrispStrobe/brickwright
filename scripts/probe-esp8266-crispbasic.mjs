// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, realpath, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {packageSourceRoot} from '../test/helpers/package-source.mjs';

const [runtimeDir, compiler] = process.argv.slice(2);
assert.ok(runtimeDir && compiler, 'Pass an esp8266js checkout and the path to xtensa-lx106-elf-gcc.');
const runtime = resolve(runtimeDir);
const cc = resolve(compiler);
const pin = 'a241f9555b4666baed200efd7a2b42fd598648af';
const git = (...args) => execFileSync('git', ['-C', runtime, ...args], {encoding: 'utf8'}).trim();
assert.equal(git('rev-parse', 'HEAD'), pin);
assert.equal(git('status', '--porcelain', '--', 'firmware', 'tools'), '');

const firmware = join(runtime, 'firmware');
const abi = fileURLToPath(new URL('../services/esp8266-crispbasic/', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'esp8266-crispbasic-'));
const invoke = (exe, args) => execFileSync(exe, args, {cwd: buildDir, encoding: 'utf8', timeout: 30000}).trim();
const flags = ['-Os', '-ffreestanding', '-mlongcalls', '-mtext-section-literals', '-ffunction-sections', '-fdata-sections'];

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
    await mkdir(join(buildDir, 'irom-obj'));
    await writeFile(join(buildDir, 'program.c'), compileSource(source, {target: 'esp8266'}).c);
    const includes = ['-I', firmware, '-I', join(firmware, 'arduino')];
    invoke(cc, [...flags, '-c', join(firmware, 'runtime.c'), '-o', 'runtime.o']);
    invoke(cc, [...flags, ...includes, '-Dmain=unused_sketch_main', '-c', join(firmware, 'arduino/arduino.c'),
        '-o', 'irom-obj/io.o']);
    const hostFlags = [...flags, '-Wall', '-Wextra', '-Werror'];
    invoke(cc, [...hostFlags, ...includes, '-c', join(abi, 'host.c'), '-o', 'irom-obj/host.o']);
    invoke(cc, [...hostFlags, '-c', join(abi, 'heap.c'), '-o', 'irom-obj/heap.o']);
    invoke(cc, [...flags, '-c', 'program.c', '-o', 'irom-obj/program.o']);
    const heapTest = fileURLToPath(new URL('../test/fixtures/esp8266-crispbasic/heap-contract.c', import.meta.url));
    invoke(cc, [...hostFlags, ...includes, '-c', heapTest, '-o', 'irom-obj/heap-contract.o']);
    const objects = ['runtime.o', 'irom-obj/heap.o', 'irom-obj/host.o', 'irom-obj/io.o', 'irom-obj/program.o',
        'irom-obj/heap-contract.o'];
    // Keep the fork's boot and interrupt code in IRAM. With UART input and
    // binary64 formatting the C library's code exceeds that 32 KiB region.
    const linkerScript = await readFile(join(firmware, 'bw8266.ld'), 'utf8');
    const flashSection = '    *(.irom.literal .irom.text .irom.text.*)';
    assert.ok(linkerScript.includes(flashSection));
    const flashLibraries = ['libc.a', 'libm.a', 'libgcc.a'].map(lib => `    *${lib}:*(.literal .literal.* .text .text.*)`);
    await writeFile(join(buildDir, 'basic.ld'), linkerScript.replace(flashSection,
        [flashSection, ...flashLibraries].join('\n')));
    invoke(cc, [...flags, '-nostartfiles', '-nostdlib', '-Wl,--gc-sections,-u,_printf_float,-Map=program.map',
        '-Wl,--wrap=crispbasic_sdk_main', '-L', firmware, '-T', 'basic.ld', ...objects,
        '-Wl,--start-group', '-lc', '-lm', '-lgcc', '-Wl,--end-group', '-o', 'program.elf']);
    const libraries = await Promise.all(['libc.a', 'libm.a', 'libgcc.a'].map(name =>
        realpath(invoke(cc, [`-print-file-name=${name}`]))));
    const map = await readFile(join(buildDir, 'program.map'), 'utf8');
    const inputs = await Promise.all([...map.matchAll(/^LOAD (.+)$/gm)].map(([, path]) => realpath(resolve(buildDir, path))));
    assert.deepEqual(new Set(inputs), new Set([...libraries, ...objects.map(path => join(buildDir, path))]),
        'Only the open runtime, host ABI, generated program, heap test and toolchain libraries may link.');
    const nm = invoke(cc, ['-print-prog-name=nm']);
    const symbols = invoke(nm, ['program.elf']);
    const bssEnd = Number.parseInt(/^([0-9a-f]+) [A-Za-z] _bss_end$/m.exec(symbols)?.[1], 16);
    assert.ok(bssEnd <= 0x3fffe000, 'Static RAM crosses the reserved stack boundary.');
    invoke(process.execPath, [join(runtime, 'tools/elf2image.js'), 'program.elf', 'program.bin']);

    const image = new Uint8Array(await readFile(join(buildDir, 'program.bin')));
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
    console.log(JSON.stringify({runtime: pin, compiler: invoke(cc, ['--version']).split('\n')[0],
        serial: firstRun, gpio2: edges.map(edge => edge.high), pulseMs, restarted: true,
        bytes: image.length, sha256: createHash('sha256').update(image).digest('hex')}, null, 2));
} finally {
    await rm(buildDir, {recursive: true, force: true});
}
