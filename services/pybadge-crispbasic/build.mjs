// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile, copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileSource} from '../../packages/crisp-basic/src/compiler/index.mjs';
import {buildSdkC} from '../../packages/crisp-basic/src/compiler-sdk-targets.mjs';
import {buildCompiledC, resolveCompilerTarget} from '../../packages/crisp-basic/src/compiler-targets.mjs';
import {AVR_BASIC_DEVICES} from '../../overlay/scratch-gui/src/lib/bw-debug/avr-basic-firmware.js';
import {withBasicLineMarkers} from '../../overlay/scratch-gui/src/lib/basic-source-lines.js';
import {hexToSegments} from 'bw-board/hex-app-region.js';
import {MICROBIT_TFT_PINS} from '../../overlay/scratch-gui/src/lib/bw-debug/microbit-tft-board.js';
import {basicSitesFromDecodedLines} from '../basic-firmware-lines.mjs';

const sdkFixture = fileURLToPath(new URL('./simulation-startup.cpp', import.meta.url));
async function stageTftDriver (project, driver) {
    for (const file of [driver, 'st7735-basic-vdu.h']) {
        await copyFile(fileURLToPath(new URL('./' + file, import.meta.url)), join(project, 'src', file));
    }
}

function runCompilerProcess (command, args, label, signal, env = undefined) {
    signal?.throwIfAborted();
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            detached: true, stdio: ['ignore', 'pipe', 'pipe'], ...(env ? {env} : {})
        });
        let log = '';
        let failure;
        const collect = chunk => { log = (log + chunk).slice(-12_000); };
        const stop = error => {
            failure = error;
            if (child.pid) {
                try { process.kill(-child.pid, 'SIGKILL'); }
                catch (killError) { if (killError.code !== 'ESRCH') child.kill('SIGKILL'); }
            }
        };
        const abort = () => stop(signal.reason);
        const timer = setTimeout(() => stop(new Error(`${label} timed out`)), 300_000);
        signal?.addEventListener('abort', abort, {once: true});
        child.stdout.on('data', collect);
        child.stderr.on('data', collect);
        child.once('error', error => { failure = error; });
        child.once('close', code => {
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            if (failure) reject(failure);
            else if (code !== 0) reject(new Error(`${label} failed. ${log.trim().split('\n').slice(-5).join('\n')}`));
            else resolve();
        });
    });
}

export async function buildPybadgeFirmware ({source, work, name = 'program', uart = true, tft = false, platformio = process.env.PLATFORMIO || 'pio', signal}) {
    const sourcePath = join(work, `${name}.c`);
    const compiled = compileSource(source, {target: 'pybadge', filename: `${name}.bas`}).c;
    await writeFile(sourcePath, compiled);
    const archive = join(work, `${name}.zip`);
    await buildSdkC({sourcePath, target: 'pybadge', output: archive, emitProject: true, signal});
    const project = join(work, name);
    await mkdir(project);
    execFileSync('unzip', ['-q', archive, '-d', project]);
    const binding = uart ? `bw-pybadge-source:${createHash('sha256').update(source).digest('hex')}` : null;
    if (uart) {
        // ZIP members have reproducible historical mtimes. A shared SCons
        // cache can treat a different program at that mtime as unchanged.
        await writeFile(join(project, 'src/program.c'),
            `${compiled}\nconst char bw_pybadge_source_binding[] = "${binding}";\n`);
        const configPath = join(project, 'platformio.ini');
        const config = await readFile(configPath, 'utf8');
        assert.match(config, /^build_flags =$/m);
        // The SDK links newlib-nano. Its real-number formatter is opt-in,
        // including the snprintf calls generated for BASIC PRINT.
        await writeFile(configPath, config.replace(/^build_flags =$/m,
            'build_flags =\n    -Wl,--undefined=bw_pybadge_source_binding\n    -Wl,-u,_printf_float'));
        const hostPath = join(project, 'src/host.cpp');
        const host = await readFile(hostPath, 'utf8');
        const usbWait = /#if CRISPBASIC_USB_CONSOLE\n[\s\S]*?^#endif\n/m;
        assert.match(host, usbWait);
        assert.match(host, /\bSerial\.begin\(115200\)/);
        const delay = 'extern "C" void crispbasic_sdk_delay(unsigned long ms) { delay(ms); }';
        assert.ok(host.includes(delay));
        const serialRead = '    while (!Serial.available()) yield();\n    return Serial.read();';
        assert.ok(host.includes(serialRead));
        // The simulator supplies a polled byte console through SERCOM5. Keep
        // RX interrupts disabled so an idle terminal need not be polled by
        // the engine every CPU cycle.
        const tftDeclaration = tft ? 'extern "C" void bw_pybadge_tft_vdu(unsigned char);\n' : '';
        const tftOutput = tft ? ' bw_pybadge_tft_vdu(byte);' : '';
        const simulatedHost = tftDeclaration + host.replace(usbWait, '')
            .replace('Serial.begin(115200);', 'Serial1.begin(115200);\n    SERCOM5->USART.INTENCLR.reg = 0xff;')
            .replace('Serial.write(byte);',
                'while (!SERCOM5->USART.INTFLAG.bit.DRE) {} SERCOM5->USART.DATA.reg = byte;' + tftOutput)
            .replace(serialRead, '    while (!SERCOM5->USART.INTFLAG.bit.RXC) __WFI();\n    return SERCOM5->USART.DATA.reg;')
            .replaceAll('    Serial.flush();\n', '')
            .replace('void loop(void) { delay(1); }', 'void loop(void) { __WFI(); }')
            .replace(delay, `extern "C" void crispbasic_sdk_delay(unsigned long ms) {
    const unsigned long start = millis();
    while (millis() - start < ms) __WFI();
}`);
        await writeFile(hostPath, simulatedHost);
        await copyFile(sdkFixture, join(project, 'src/simulation-startup.cpp'));
        if (tft) await stageTftDriver(project, 'pybadge-tft.cpp');
    }
    await runCompilerProcess(platformio, ['run', '--project-dir', project, '-j', '2'], 'PyBadge SDK build', signal);
    const elf = await readFile(join(project, '.pio/build/crispbasic/firmware.elf'));
    if (binding && !elf.includes(binding)) throw new Error('The PyBadge ELF does not match the requested BASIC source.');
    return elf;
}

/**
 * The micro:bit V2 HEX. With `lines`, the C carries `#line` markers for
 * editor.bas and the SDK build adds -g (the HEX is unchanged); the result is
 * then `{hex, lines}`, the BASIC line sites read from the ELF's DWARF.
 *
 * -g reaches PlatformIO through PLATFORMIO_BUILD_FLAGS, which it appends to
 * the project's build_flags: the vendored CrispBASIC builder stays as pinned.
 */
export async function buildMicrobitFirmware ({source, work, signal, lines = false, tft = false,
    objdump = (process.env.ARM_GNU_PREFIX || 'arm-none-eabi-') + 'objdump'}) {
    const target = 'microbit-v2';
    const sourcePath = join(work, 'program.c');
    const archive = join(work, 'firmware.zip');
    const c = compileSource(source, {target, filename: 'editor.bas'}).c;
    await writeFile(sourcePath, lines ? withBasicLineMarkers(c, {basicPath: 'editor.bas', cPath: 'program.c', stride: 0}) : c);
    const builder = fileURLToPath(new URL('../../packages/crisp-basic/scripts/build-sdk-target.py', import.meta.url));
    const env = lines ? {...process.env, PLATFORMIO_BUILD_FLAGS:
        [process.env.PLATFORMIO_BUILD_FLAGS, '-g'].filter(Boolean).join(' ')} : undefined;
    const platformio = process.env.PLATFORMIO || 'pio';
    await runCompilerProcess(process.env.PYTHON || 'python3', [builder, sourcePath, '--target', target,
        '-o', archive, '--timeout-ms', '290000', '--platformio', platformio, ...(tft ? ['--emit-project'] : [])],
    'micro:bit SDK build', signal, env);
    let hex;
    let elfPath = join(work, 'firmware.elf');
    if (tft) {
        const project = join(work, 'tft-project');
        await mkdir(project);
        execFileSync('unzip', ['-q', archive, '-d', project]);
        const hostPath = join(project, 'src/host.cpp');
        const host = await readFile(hostPath, 'utf8');
        const put = 'Serial.write(byte);';
        assert.equal(host.split(put).length, 2, 'The pinned SDK must retain its serial byte writer.');
        await writeFile(hostPath, 'extern "C" void bw_microbit_tft_vdu(unsigned char);\n' +
            host.replace(put, put + ' bw_microbit_tft_vdu(byte);'));
        await stageTftDriver(project, 'microbit-tft.cpp');
        await writeFile(join(project, 'src/microbit-tft-pins.h'),
            (tft === 'wired' ? '#define BW_MICROBIT_TFT_GPIO_SPI 1\n' : '') +
            Object.entries(MICROBIT_TFT_PINS).map(([name, {edge}]) => `constexpr unsigned ${name} = ${edge};\n`).join(''));
        await runCompilerProcess(platformio, ['run', '--project-dir', project, '-j', '2'], 'micro:bit TFT SDK build', signal, env);
        const image = join(project, '.pio/build/crispbasic/firmware');
        hex = await readFile(image + '.hex', 'utf8');
        elfPath = image + '.elf';
    } else {
        hex = execFileSync('unzip', ['-p', archive, 'firmware.hex'], {encoding: 'utf8', maxBuffer: 2 * 1024 * 1024});
    }
    if (!lines) return hex;
    const table = execFileSync(objdump, ['--dwarf=decodedline', elfPath],
        {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
    return {hex, lines: basicSitesFromDecodedLines(table, {file: 'editor.bas', segments: hexToSegments(hex)})};
}

/**
 * The AVR board HEX. With `lines`, the C carries `#line` markers for
 * editor.bas and avr-gcc adds -g (the HEX is unchanged); the result is then
 * `{hex, lines}`, the BASIC line sites read from the ELF's DWARF.
 *
 * -g comes from CrispBASIC's `debugLines` build option (CrispStrobe/crispbasic#130).
 * A pinned CrispBASIC without it ignores the option: the ELF then has no
 * BASIC rows, `lines` is empty, and Code runs the image without source stops.
 */
export async function buildAvrFirmware ({source, target, work, signal, lines = false,
    objdump = process.env.AVR_OBJDUMP || 'avr-objdump'}) {
    if (!AVR_BASIC_DEVICES.includes(target)) throw new Error('Unknown AVR BASIC target.');
    const sourcePath = join(work, 'program.c');
    const output = join(work, 'program.hex');
    const c = compileSource(source, {target, filename: 'editor.bas'}).c;
    await writeFile(sourcePath, lines ? withBasicLineMarkers(c, {basicPath: 'editor.bas', cPath: 'program.c', stride: 0}) : c);
    try {
        await buildCompiledC({sourcePath, target, output, cc: process.env.AVR_CC,
            objcopy: process.env.AVR_OBJCOPY, size: process.env.AVR_SIZE, timeoutMs: 20000, signal,
            ...(lines ? {debugLines: true} : {})});
    } catch (error) {
        const overflow = error.code === 'build-failed' &&
            /region `(text|data)' overflowed by (\d+) bytes?/.exec(error.stderr || '');
        if (!overflow) throw error;
        const {flashLimitBytes, staticRamLimitBytes} = resolveCompilerTarget(target);
        const limit = overflow[1] === 'text' ? `${flashLimitBytes} bytes of flash` :
            `${staticRamLimitBytes} bytes of static SRAM`;
        throw new Error(`${target} program exceeds its ${limit} budget. The image exceeds the hardware region by ${overflow[2]} bytes.`,
            {cause: error});
    }
    const hex = await readFile(output, 'utf8');
    if (!lines) return hex;
    const table = execFileSync(objdump, ['--dwarf=decodedline', join(work, 'program.elf')],
        {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
    return {hex, lines: basicSitesFromDecodedLines(table, {file: 'editor.bas', segments: hexToSegments(hex)})};
}
