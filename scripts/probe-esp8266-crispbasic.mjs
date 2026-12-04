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
const host = fileURLToPath(new URL('../test/fixtures/esp8266-crispbasic/host.c', import.meta.url));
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
END
`;
    await mkdir(join(buildDir, 'irom-obj'));
    await writeFile(join(buildDir, 'program.c'), compileSource(source, {target: 'esp8266'}).c);
    const includes = ['-I', firmware, '-I', join(firmware, 'arduino')];
    invoke(cc, [...flags, '-c', join(firmware, 'runtime.c'), '-o', 'runtime.o']);
    invoke(cc, [...flags, ...includes, '-Dmain=unused_sketch_main', '-c', join(firmware, 'arduino/arduino.c'),
        '-o', 'irom-obj/io.o']);
    invoke(cc, [...flags, ...includes, '-c', host, '-o', 'irom-obj/host.o']);
    invoke(cc, [...flags, '-c', 'program.c', '-o', 'irom-obj/program.o']);
    const objects = ['runtime.o', 'irom-obj/host.o', 'irom-obj/io.o', 'irom-obj/program.o'];
    invoke(cc, [...flags, '-nostartfiles', '-nostdlib', '-Wl,--gc-sections,-u,_printf_float,-Map=program.map',
        '-L', firmware, '-T', join(firmware, 'bw8266.ld'), ...objects,
        '-Wl,--start-group', '-lc', '-lm', '-lgcc', '-Wl,--end-group', '-o', 'program.elf']);
    const libraries = await Promise.all(['libc.a', 'libm.a', 'libgcc.a'].map(name =>
        realpath(invoke(cc, [`-print-file-name=${name}`]))));
    const map = await readFile(join(buildDir, 'program.map'), 'utf8');
    const inputs = await Promise.all([...map.matchAll(/^LOAD (.+)$/gm)].map(([, path]) => realpath(resolve(buildDir, path))));
    assert.deepEqual(new Set(inputs), new Set([...libraries, ...objects.map(path => join(buildDir, path))]),
        'Only the open runtime, generated program, test host and toolchain libraries may link.');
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
    adapter.advanceNs(10_000_000);
    assert.deepEqual(serial.trim().split(/\r?\n/).map(line => line.trim()), ['42', '4.25', 'HIGH']);
    assert.equal(edges.at(-1).high, true);
    adapter.advanceNs(30_000_000);
    assert.deepEqual(serial.trim().split(/\r?\n/).map(line => line.trim()), ['42', '4.25', 'HIGH', 'LOW']);
    assert.deepEqual(edges.map(edge => edge.high), [false, true, false]);
    const pulseMs = Number(edges[2].at - edges[1].at) / 1e6;
    assert.ok(pulseMs >= 19.9 && pulseMs <= 20.2, `GPIO2 pulse lasted ${pulseMs} ms`);
    console.log(JSON.stringify({runtime: pin, compiler: invoke(cc, ['--version']).split('\n')[0],
        serial: serial.trim().split(/\r?\n/).map(line => line.trim()), gpio2: edges.map(edge => edge.high), pulseMs,
        bytes: image.length, sha256: createHash('sha256').update(image).digest('hex')}, null, 2));
} finally {
    await rm(buildDir, {recursive: true, force: true});
}
