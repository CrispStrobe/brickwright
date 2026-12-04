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

const sdkFixture = fileURLToPath(new URL('./simulation-startup.cpp', import.meta.url));

function runCompilerProcess (command, args, label, signal) {
    signal?.throwIfAborted();
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            detached: true, stdio: ['ignore', 'pipe', 'pipe']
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

export async function buildPybadgeFirmware ({source, work, name = 'program', uart = true, platformio = process.env.PLATFORMIO || 'pio', signal}) {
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
        const simulatedHost = host.replace(usbWait, '')
            .replace('Serial.begin(115200);', 'Serial1.begin(115200);\n    SERCOM5->USART.INTENCLR.reg = 0xff;')
            .replace('Serial.write(byte);', 'while (!SERCOM5->USART.INTFLAG.bit.DRE) {} SERCOM5->USART.DATA.reg = byte;')
            .replace(serialRead, '    while (!SERCOM5->USART.INTFLAG.bit.RXC) __WFI();\n    return SERCOM5->USART.DATA.reg;')
            .replaceAll('    Serial.flush();\n', '')
            .replace('void loop(void) { delay(1); }', 'void loop(void) { __WFI(); }')
            .replace(delay, `extern "C" void crispbasic_sdk_delay(unsigned long ms) {
    const unsigned long start = millis();
    while (millis() - start < ms) __WFI();
}`);
        await writeFile(hostPath, simulatedHost);
        await copyFile(sdkFixture, join(project, 'src/simulation-startup.cpp'));
    }
    await runCompilerProcess(platformio, ['run', '--project-dir', project, '-j', '2'], 'PyBadge SDK build', signal);
    const elf = await readFile(join(project, '.pio/build/crispbasic/firmware.elf'));
    if (binding && !elf.includes(binding)) throw new Error('The PyBadge ELF does not match the requested BASIC source.');
    return elf;
}

export async function buildMicrobitFirmware ({source, work, signal}) {
    const target = 'microbit-v2';
    const sourcePath = join(work, 'program.c');
    const archive = join(work, 'firmware.zip');
    await writeFile(sourcePath, compileSource(source, {target, filename: 'editor.bas'}).c);
    const builder = fileURLToPath(new URL('../../packages/crisp-basic/scripts/build-sdk-target.py', import.meta.url));
    await runCompilerProcess(process.env.PYTHON || 'python3', [builder, sourcePath, '--target', target,
        '-o', archive, '--timeout-ms', '290000', '--platformio', process.env.PLATFORMIO || 'pio'], 'micro:bit SDK build', signal);
    return execFileSync('unzip', ['-p', archive, 'firmware.hex'], {encoding: 'utf8', maxBuffer: 2 * 1024 * 1024});
}

export async function buildAvrFirmware ({source, target, work, signal}) {
    if (!AVR_BASIC_DEVICES.includes(target)) throw new Error('Unknown AVR BASIC target.');
    const sourcePath = join(work, 'program.c');
    const output = join(work, 'program.hex');
    await writeFile(sourcePath, compileSource(source, {target, filename: 'editor.bas'}).c);
    try {
        await buildCompiledC({sourcePath, target, output, cc: process.env.AVR_CC,
            objcopy: process.env.AVR_OBJCOPY, size: process.env.AVR_SIZE, timeoutMs: 20000, signal});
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
    return readFile(output, 'utf8');
}
