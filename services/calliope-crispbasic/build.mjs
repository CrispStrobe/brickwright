// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {hexToSegments, S110_APP_BASE} from 'bw-board/hex-app-region.js';
import {basicSitesFromDecodedLines} from '../basic-firmware-lines.mjs';

const exec = promisify(execFile);
const host = fileURLToPath(new URL('.', import.meta.url));

/**
 * Link a generated C99 unit against the Calliope mini 1.x LabWired host.
 * With `lines`, `c` carries `#line` markers for `basicFile` and the build adds
 * `-g`; the image is unchanged and `lines` returns the BASIC line sites.
 */
export async function buildCalliopeMiniV1({c, work, signal, lines = false, basicFile = 'editor.bas',
    prefix = process.env.ARM_GNU_PREFIX || 'arm-none-eabi-'}) {
    const directory = resolve(work);
    const toolchainPrefix = /[\\/]/.test(prefix) ? resolve(prefix) : prefix;
    const invoke = async (tool, args, maxBuffer = 1024 * 1024) => {
        try {
            return await exec(toolchainPrefix + tool, args, {cwd: directory, signal, timeout: 60_000,
                maxBuffer, killSignal: 'SIGKILL'});
        } catch (error) {
            signal?.throwIfAborted();
            throw new Error(error.stderr?.trim() || error.message, {cause: error});
        }
    };
    await writeFile(join(directory, 'program.c'), c);
    const {stdout} = await invoke('gcc', ['--version']);
    const toolchain = stdout.split('\n')[0];
    await invoke('gcc', ['-mcpu=cortex-m0', '-mthumb', '-Os', '-ffunction-sections', '-fdata-sections', '-nostartfiles',
        ...(lines ? ['-g'] : []), '--specs=nano.specs', '--specs=nosys.specs', '-Wl,--gc-sections,-u,_printf_float', '-T', join(host, 'model.ld'),
        join(host, 'host.c'), 'program.c', '-lm', '-o', 'program.elf']);
    await invoke('objcopy', ['-O', 'ihex', 'program.elf', 'program.hex']);
    const hex = await readFile(join(directory, 'program.hex'), 'utf8');
    const segments = hexToSegments(hex);
    const vector = segments[0];
    assert.equal(vector?.addr, S110_APP_BASE, 'Application must start at the nRF51 S110 application base');
    assert.ok(vector.data.length >= 16, 'Application has no reset and exception vectors');
    assert.ok(segments.every(({addr, data}) => addr >= S110_APP_BASE && addr + data.length <= 0x3c000),
        'Application must leave the SoftDevice and bootloader regions clear');
    const vectors = new DataView(vector.data.buffer, vector.data.byteOffset, vector.data.byteLength);
    assert.equal(vectors.getUint32(0, true), 0x20004000, 'Application stack must start at the top of nRF51 RAM');
    const reset = vectors.getUint32(4, true);
    assert.ok((reset & 1) && segments.some(({addr, data}) => reset - 1 >= addr && reset < addr + data.length),
        'Thumb reset vector must point into the emitted image');
    if (!lines) return {hex, toolchain};
    const {stdout: table} = await invoke('objdump', ['--dwarf=decodedline', 'program.elf'], 64 * 1024 * 1024);
    return {hex, toolchain, lines: basicSitesFromDecodedLines(table, {file: basicFile, segments})};
}
