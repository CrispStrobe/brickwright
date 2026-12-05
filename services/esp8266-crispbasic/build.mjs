// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdir, readFile, realpath, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {compileSource} from '../../packages/crisp-basic/src/compiler/index.mjs';

export const ESP8266_OPEN_RUNTIME = 'a241f9555b4666baed200efd7a2b42fd598648af';
const exec = promisify(execFile);
const abi = fileURLToPath(new URL('.', import.meta.url));
const flags = ['-Os', '-ffreestanding', '-mlongcalls', '-mtext-section-literals', '-ffunction-sections', '-fdata-sections'];

export async function buildEsp8266Basic ({source, work, signal, heapTest,
    runtimePath = process.env.BW_ESP8266_RUNTIME, compiler = process.env.XTENSA_CC}) {
    if (!runtimePath || !compiler) throw new Error('The ESP8266 simulator compiler requires BW_ESP8266_RUNTIME and XTENSA_CC.');
    const runtime = resolve(runtimePath);
    const cc = resolve(compiler);
    const buildDir = await realpath(work);
    const invoke = async (exe, args) => {
        try {
            const {stdout} = await exec(exe, args, {cwd: buildDir, encoding: 'utf8', signal,
                maxBuffer: 1024 * 1024, timeout: 20000, killSignal: 'SIGKILL'});
            return stdout.trim();
        } catch (error) {
            signal?.throwIfAborted();
            throw new Error(error.stderr?.trim() || error.message, {cause: error});
        }
    };
    const git = (...args) => invoke('git', ['-C', runtime, ...args]);
    assert.equal(await git('rev-parse', 'HEAD'), ESP8266_OPEN_RUNTIME, 'Use the pinned esp8266js runtime.');
    assert.equal(await git('status', '--porcelain', '--', 'firmware', 'tools'), '', 'The pinned runtime files have local changes.');
    const firmware = join(runtime, 'firmware');
    await mkdir(join(buildDir, 'irom-obj'));
    await writeFile(join(buildDir, 'program.c'), compileSource(source, {target: 'esp8266', filename: 'editor.bas'}).c);
    const includes = ['-I', firmware, '-I', join(firmware, 'arduino')];
    await invoke(cc, [...flags, '-c', join(firmware, 'runtime.c'), '-o', 'runtime.o']);
    await invoke(cc, [...flags, ...includes, '-Dmain=unused_sketch_main', '-c', join(firmware, 'arduino/arduino.c'),
        '-o', 'irom-obj/io.o']);
    const hostFlags = [...flags, '-Wall', '-Wextra', '-Werror'];
    await invoke(cc, [...hostFlags, ...includes, '-c', join(abi, 'host.c'), '-o', 'irom-obj/host.o']);
    await invoke(cc, [...hostFlags, '-c', join(abi, 'heap.c'), '-o', 'irom-obj/heap.o']);
    await invoke(cc, [...flags, '-c', 'program.c', '-o', 'irom-obj/program.o']);
    const objects = ['runtime.o', 'irom-obj/heap.o', 'irom-obj/host.o', 'irom-obj/io.o', 'irom-obj/program.o'];
    if (heapTest) {
        await invoke(cc, [...hostFlags, ...includes, '-c', heapTest, '-o', 'irom-obj/heap-contract.o']);
        objects.push('irom-obj/heap-contract.o');
    }
    // Keep the fork's boot and interrupt code in IRAM. With UART input and
    // binary64 formatting the C library's code exceeds that 32 KiB region.
    const linkerScript = await readFile(join(firmware, 'bw8266.ld'), 'utf8');
    const flashSection = '    *(.irom.literal .irom.text .irom.text.*)';
    assert.ok(linkerScript.includes(flashSection));
    const flashLibraries = ['libc.a', 'libm.a', 'libgcc.a'].map(lib => `    *${lib}:*(.literal .literal.* .text .text.*)`);
    await writeFile(join(buildDir, 'basic.ld'), linkerScript.replace(flashSection,
        [flashSection, ...flashLibraries].join('\n')));
    await invoke(cc, [...flags, '-nostartfiles', '-nostdlib', '-Wl,--gc-sections,-u,_printf_float,-Map=program.map',
        ...(heapTest ? ['-Wl,--wrap=crispbasic_sdk_main'] : []), '-L', firmware, '-T', 'basic.ld', ...objects,
        '-Wl,--start-group', '-lc', '-lm', '-lgcc', '-Wl,--end-group', '-o', 'program.elf']);
    const libraries = await Promise.all(['libc.a', 'libm.a', 'libgcc.a'].map(async name =>
        realpath(await invoke(cc, [`-print-file-name=${name}`]))));
    const map = await readFile(join(buildDir, 'program.map'), 'utf8');
    const inputs = await Promise.all([...map.matchAll(/^LOAD (.+)$/gm)].map(([, path]) => realpath(resolve(buildDir, path))));
    assert.deepEqual(new Set(inputs), new Set([...libraries, ...objects.map(path => join(buildDir, path))]),
        'Only the open runtime, host ABI, generated program, heap test and toolchain libraries may link.');
    const nm = await invoke(cc, ['-print-prog-name=nm']);
    const symbols = await invoke(nm, ['program.elf']);
    const bssEnd = Number.parseInt(/^([0-9a-f]+) [A-Za-z] _bss_end$/m.exec(symbols)?.[1], 16);
    assert.ok(bssEnd <= 0x3fffe000, 'Static RAM crosses the reserved stack boundary.');
    await invoke(process.execPath, [join(runtime, 'tools/elf2image.js'), 'program.elf', 'program.bin']);

    return readFile(join(buildDir, 'program.bin'));
}
