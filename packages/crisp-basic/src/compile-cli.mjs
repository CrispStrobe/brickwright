import {readFile, writeFile, mkdir, rename, rm} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {basename, dirname, extname, resolve, join} from 'node:path';
import {createHash, randomUUID} from 'node:crypto';
import {CompileError, compileSource} from './compiler/index.mjs';
import {buildCompiledC, listCompilerTargets, resolveCompilerTarget, validateCompilerOutputPaths} from './compiler-targets.mjs';
import {sourceFromFileBytes} from './file-source.mjs';

const HELP = `Usage: crispbasic compile program.bas [options]

Compile BBC BASIC's supported subset with CrispBASIC's own C code generators.
By default write program.c and build a native executable with GCC.
WASM targets also accept tokenized .bbc files.

  --target NAME       Compilation target (native by default)
  --list-targets      List compiler targets, toolchains and numeric profiles
  -o, --output PATH    Executable/firmware path; with --emit-c, the C file path
  --emit-c            Write target C without invoking a toolchain
  --assembler NAME    Select nmos6502, w65c02 or z80 for a compiled WASM application
  --debug             Include source debugger hooks for native POSIX, wasm32-wasi or wasm32-brickwright
  --emit-project      Export an Arduino SDK project ZIP without building firmware
  --allow-crisplib-crc8  Enable a CRC-8/SMBUS byte update with --emit-c and CrispLib
  --allow-crisplib-q8  Enable raw Q8.8 multiplication with --emit-c and CrispLib
  --allow-crisplib-ini  Enable bounded INI lookups with --emit-c and CrispLib
  --allow-crisplib-base64  Enable bounded Base64 decoding with --emit-c and CrispLib
  --allow-crisplib-base64-encode  Enable bounded Base64 encoding with --emit-c and CrispLib
  --allow-crisplib-hex-encode  Enable bounded lowercase hexadecimal encoding with --emit-c and CrispLib
  --allow-crisplib-json  Enable byte staging and token counts with --emit-c and CrispLib
  --allow-crisplib-hex   Enable FNclhexpair with --emit-c and the CrispLib decoder
  --allow-crisplib-prng  Enable FNclprngnext with --emit-c and the CrispLib provider
  --allow-crisplib-sort  Enable the signed ordering helper with --emit-c and the CrispLib provider
  --allow-crisplib-search  Enable indexed lower-bound helpers with --emit-c and the CrispLib provider
  --allow-crisplib-calendar  Enable Gregorian month lengths and date validation with --emit-c and CrispLib
  --allow-crisplib-ceildiv  Enable bounded ceiling division with --emit-c and CrispLib
  --allow-crisplib-gcd  Enable the greatest common divisor with --emit-c and CrispLib
  --allow-crisplib-isqrt  Enable bounded integer square root with --emit-c and CrispLib
  --allow-crisplib-bcd-decode  Enable packed BCD decoding with --emit-c and CrispLib
  --allow-crisplib-popcount16  Enable a population count of two octets with --emit-c and CrispLib
  --allow-crisplib-crc16  Enable FNclcrc16 with --emit-c and a separately linked CrispLib provider
  --allow-crisplib-circuit  Enable Circuit calls with portable-integer --emit-c and a board provider
  --crisplib-circuit-api PATH  Load CrispLib’s named Circuit API manifest
  --allow-file-io     Enable managed file channels for native C99 or compiled WASM
  --readable-menus    Improve contrast and redraws in the locked SDLIDE WASM build
  --numeric-profile NAME  native-bbcsdl, binary64, extended, or portable-integer
  --allow-native-graphics Opt in to the native pipe graphics host ABI on native C99
  --library-dir PATH  Link INSTALL @lib$ + "<name>" statically from this lib folder;
                      every file must match ide/libraries.lock.json byte for byte
  --cc PATH           Target C compiler executable (passed without a shell)
  --ack-em-package DIR  Build em44 or em22 with a verified Linux x86-64 ACK package
  --pico-sdk PATH     Pico SDK checkout; also accepts PICO_SDK_PATH
  --wasi-sysroot PATH WASI libc sysroot; also accepts WASI_SYSROOT
  --wasm-ld PATH      WebAssembly linker; also accepts WASM_LD
  --wasm-memory BYTES Fixed WebAssembly memory size (default 16777216)
  --platformio PATH   PlatformIO Core executable for SDK boards
  --build-dir PATH    Board toolchain build directory
  --timeout MS        Toolchain time limit (default 120000)
  --json              Machine-readable result and source diagnostics
  --help              Show this help

Generated C runs independently of the BBCSDL interpreter. Host capabilities such
as EVAL, indirection and SYS depend on the target and numeric profile.
File I/O is refused by default. --allow-file-io enables regular-file byte streams
and BBCSDL PRINT#/INPUT# records on native C99 and compiled WASM.
Compiled WASM file access requires an explicit workspace from its host.
Native graphics require --allow-native-graphics and a separate connected host.
The compiled native pipe runner supports Linux, macOS and Windows.
Firmware results are build-only until an actual simulator or hardware run.
`;

async function atomicWrite(path, text) {
    await mkdir(dirname(path), {recursive: true});
    const temporary = `${path}.${randomUUID()}.tmp`;
    try {
        await writeFile(temporary, text, {flag: 'wx'});
        await rename(temporary, path);
    } finally {
        await rm(temporary, {force: true});
    }
}

export async function runCompileCli(
    args,
    {writeOut = (text) => process.stdout.write(text), writeError = (text) => process.stderr.write(text)} = {}
) {
    let json = args.includes('--json');
    try {
        const {values, positionals} = parseArgs({
            args,
            strict: true,
            allowPositionals: true,
            options: {
                target: {type: 'string'},
                'list-targets': {type: 'boolean'},
                output: {type: 'string', short: 'o'},
                'emit-c': {type: 'boolean'},
                assembler: {type: 'string'},
                debug: {type: 'boolean'},
                'emit-project': {type: 'boolean'},
                'allow-file-io': {type: 'boolean'},
                'allow-crisplib-crc8': {type: 'boolean'},
                'allow-crisplib-q8': {type: 'boolean'},
                'allow-crisplib-ini': {type: 'boolean'},
                'allow-crisplib-base64': {type: 'boolean'},
                'allow-crisplib-base64-encode': {type: 'boolean'},
                'allow-crisplib-hex-encode': {type: 'boolean'},
                'allow-crisplib-json': {type: 'boolean'},
                'allow-crisplib-hex': {type: 'boolean'},
                'allow-crisplib-prng': {type: 'boolean'},
                'allow-crisplib-sort': {type: 'boolean'},
                'allow-crisplib-search': {type: 'boolean'},
                'allow-crisplib-calendar': {type: 'boolean'},
                'allow-crisplib-ceildiv': {type: 'boolean'},
                'allow-crisplib-gcd': {type: 'boolean'},
                'allow-crisplib-isqrt': {type: 'boolean'},
                'allow-crisplib-bcd-decode': {type: 'boolean'},
                'allow-crisplib-popcount16': {type: 'boolean'},
                'allow-crisplib-crc16': {type: 'boolean'},
                'allow-crisplib-circuit': {type: 'boolean'},
                'crisplib-circuit-api': {type: 'string'},
                cc: {type: 'string'},
                'ack-em-package': {type: 'string'},
                'numeric-profile': {type: 'string'},
                'allow-native-graphics': {type: 'boolean'},
                'library-dir': {type: 'string'},
                'pico-sdk': {type: 'string'},
                'wasi-sysroot': {type: 'string'},
                'wasm-ld': {type: 'string'},
                'wasm-memory': {type: 'string'},
                'readable-menus': {type: 'boolean'},
                platformio: {type: 'string'},
                'build-dir': {type: 'string'},
                timeout: {type: 'string'},
                json: {type: 'boolean'},
                help: {type: 'boolean'}
            }
        });
        json = !!values.json;
        if (values.help) {
            writeOut(HELP);
            return;
        }
        const crispLibFlags = ['crisplib-circuit-api', 'allow-crisplib-crc8', 'allow-crisplib-crc16', 'allow-crisplib-circuit', 'allow-crisplib-search', 'allow-crisplib-calendar', 'allow-crisplib-ceildiv', 'allow-crisplib-gcd', 'allow-crisplib-isqrt', 'allow-crisplib-bcd-decode', 'allow-crisplib-popcount16', 'allow-crisplib-sort',
            'allow-crisplib-prng', 'allow-crisplib-hex', 'allow-crisplib-json', 'allow-crisplib-ini', 'allow-crisplib-q8', 'allow-crisplib-base64', 'allow-crisplib-base64-encode', 'allow-crisplib-hex-encode'];
        if (values['list-targets']) {
            if (positionals.length) throw new Error('--list-targets does not accept a source file');
            for (const flag of ['assembler', 'debug', 'ack-em-package', 'wasm-memory', 'readable-menus', 'allow-file-io', 'allow-native-graphics', ...crispLibFlags]) {
                if (values[flag]) throw new Error(`--${flag} requires compilation of a source file`);
            }
            const result = {schemaVersion: 1, targets: listCompilerTargets()};
            writeOut(json ? `${JSON.stringify(result)}\n` : result.targets.map(t => `${t.id}\t${t.numericProfile}\t${t.toolchain}`).join('\n') + '\n');
            return result;
        }
        if (positionals.length !== 1) throw new Error('Expected one BASIC source file. Use compile --help.');
        for (const flag of crispLibFlags) {
            if (values[flag] && !values['emit-c'])
                throw new Error(`--${flag} requires --emit-c so the application can link its CrispLib provider`);
        }
        if (values['crisplib-circuit-api'] && !values['allow-crisplib-circuit'])
            throw new Error('--crisplib-circuit-api requires --allow-crisplib-circuit');
        const filename = resolve(positionals[0]);
        const targetRecord = resolveCompilerTarget(values.target || 'native');
        if (values['emit-c'] && values['emit-project']) throw new Error('--emit-c and --emit-project are mutually exclusive');
        if (values['emit-project'] && targetRecord.toolchain !== 'platformio-arduino') throw new Error('--emit-project is supported by Arduino SDK targets');
        const target =
            typeof targetRecord === 'string'
                ? targetRecord
                : targetRecord.id || targetRecord.name || targetRecord.target;
        if (values.assembler !== undefined && (!['nmos6502', 'w65c02', 'z80'].includes(values.assembler) ||
            !['wasm32-wasi', 'wasm32-brickwright'].includes(target) ||
            (values['numeric-profile'] !== undefined && values['numeric-profile'] !== 'binary64')))
            throw new Error('--assembler nmos6502, w65c02 or z80 requires wasm32-wasi or wasm32-brickwright with binary64');
        if (values['ack-em-package'] !== undefined) {
            if (!values['ack-em-package'] || !['em44', 'em22'].includes(target))
                throw new Error('--ack-em-package requires a matching EM44 or EM22 package directory and --target em44 or em22');
            if (values['emit-c']) throw new Error('--ack-em-package cannot be combined with --emit-c');
            if (values.cc !== undefined) throw new Error('--ack-em-package and --cc select different providers; choose one');
        }
        if (values['allow-file-io'] && (!['native', 'wasm32-wasi', 'wasm32-brickwright'].includes(target) || values['numeric-profile'] === 'portable-integer'))
            throw new Error('--allow-file-io requires native, wasm32-wasi or wasm32-brickwright with a C99 numeric profile');
        if (values['allow-native-graphics'] && (!['native', 'wasm32-wasi', 'wasm32-brickwright'].includes(target) || values['numeric-profile'] === 'portable-integer'))
            throw new Error('--allow-native-graphics requires --target native with a C99 numeric profile');
        if (values['readable-menus'] && (targetRecord.format !== 'wasm' || !values['allow-file-io'] || !values['library-dir']))
            throw new Error('--readable-menus requires a WASM target, --allow-file-io and --library-dir');
        const memoryBytes = values['wasm-memory'] === undefined ? undefined : Number(values['wasm-memory']);
        if (memoryBytes !== undefined) {
            if (targetRecord.format !== 'wasm' || values['emit-c'])
                throw new Error('--wasm-memory requires building a standalone WASM executable');
            if (!Number.isSafeInteger(memoryBytes) || memoryBytes < 262144 ||
                memoryBytes > 2147483648 || memoryBytes % 65536)
                throw new Error('--wasm-memory must be 256 KiB..2 GiB in 64 KiB pages');
        }
        const timeoutMs = values.timeout === undefined ? 120000 : Number(values.timeout);
        if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 3600000) {
            throw new Error('--timeout must be an integer from 1 to 3600000');
        }
        const stem = join(dirname(filename), basename(filename, extname(filename)));
        const suffix = targetRecord.extension || '';
        const output = resolve(values.output || `${stem}${values['emit-c'] ? '.c' : suffix}`);
        const cPath = values['emit-c'] ? output : `${suffix && output.endsWith(suffix) ? output.slice(0, -suffix.length) : output}.c`;
        if (filename === output || filename === cPath)
            throw new Error('Output would overwrite the BASIC source file.');
        if (!values['emit-c'] && output === cPath)
            throw new Error('Executable and C output paths must differ; use --emit-c for a .c output.');
        await validateCompilerOutputPaths({
            sourcePath: filename, generatedCPath: cPath, target, output,
            buildDirectory: values['build-dir'], emitCOnly: !!values['emit-c']
        });
        const raw = await readFile(filename);
        let source = sourceFromFileBytes(raw);
        if (values['readable-menus']) {
            const lock = JSON.parse(await readFile(new URL('../ide/upstream.lock.json', import.meta.url), 'utf8'));
            const entry = lock.bbcSDL.files.find(file => file.path === 'examples/tools/SDLIDE.bbc');
            if (!(source instanceof Uint8Array) || raw.length !== entry?.bytes ||
                createHash('sha256').update(raw).digest('hex') !== entry.sha256)
                throw new Error('--readable-menus requires the locked SDLIDE.bbc file');
            const {decodeInterpreterSource} = await import('./detokenize.mjs');
            const {fastSDLIDEMenus, readableSDLIDEMenus} = await import('./sdlide-menus.mjs');
            source = fastSDLIDEMenus(readableSDLIDEMenus(decodeInterpreterSource(source, {filename})), {browser: true});
        }
        const tokenized = source instanceof Uint8Array;
        if (tokenized && !['wasm32-wasi', 'wasm32-brickwright'].includes(target)) {
            throw new CompileError(
                'tokenized .bbc binaries use the interpreter format; supply plain-text .bas source to compile',
                null,
                filename,
                'invalid-source-type'
            );
        }
        const compile = tokenized ? (await import('./tokenized-compile.mjs')).compileTokenizedSource : compileSource;
        const compiled = compile(source, {
            allowCrispLibCRC8: values['allow-crisplib-crc8'] ?? false,
            allowCrispLibQ8: values['allow-crisplib-q8'] ?? false,
            allowCrispLibIni: values['allow-crisplib-ini'] ?? false,
            allowCrispLibBase64: values['allow-crisplib-base64'] ?? false,
            allowCrispLibBase64Encode: values['allow-crisplib-base64-encode'] ?? false,
            allowCrispLibHexEncode: values['allow-crisplib-hex-encode'] ?? false,
            allowCrispLibJson: values['allow-crisplib-json'] ?? false,
            allowCrispLibHex: values['allow-crisplib-hex'] ?? false,
            allowCrispLibPrng: values['allow-crisplib-prng'] ?? false,
            allowCrispLibSort: values['allow-crisplib-sort'] ?? false,
            allowCrispLibSearch: values['allow-crisplib-search'] ?? false,
            allowCrispLibCalendar: values['allow-crisplib-calendar'] ?? false,
            allowCrispLibCeildiv: values['allow-crisplib-ceildiv'] ?? false,
            allowCrispLibGcd: values['allow-crisplib-gcd'] ?? false,
            allowCrispLibIsqrt: values['allow-crisplib-isqrt'] ?? false,
            allowCrispLibBcdDecode: values['allow-crisplib-bcd-decode'] ?? false,
            allowCrispLibPopcount16: values['allow-crisplib-popcount16'] ?? false,
            allowCrispLibCRC16: values['allow-crisplib-crc16'] ?? false,
            allowCrispLibCircuit: values['allow-crisplib-circuit'] ?? false,
            circuitApi: values['crisplib-circuit-api']
                ? JSON.parse(await readFile(values['crisplib-circuit-api'], 'utf8')) : null,
            filename,
            target,
            allowFileIO: values['allow-file-io'] ?? false,
            assembler: values.assembler ?? null,
            debug: values.debug ?? false,
            allowNativeGraphics: values['allow-native-graphics'] ?? false,
            ...(values['numeric-profile'] ? {numericProfile: values['numeric-profile']} : {}),
            ...(values['library-dir'] ? {libraries: (await import('./library-lock.mjs')).loadLockedLibraries({directory: values['library-dir']})} : {})
        });
        await atomicWrite(cPath, compiled.c);
        let result = {
            schemaVersion: 1,
            status: 'emitted',
            target,
            source: filename,
            c: cPath,
            metadata: compiled.metadata,
            validation: {status: 'not-run', simulator: 'not-run', hardware: 'not-run'}
        };
        if (!values['emit-c']) {
            const build = await buildCompiledC({
                sourcePath: cPath,
                target,
                output,
                cc: values.cc,
                ackEmPackage: values['ack-em-package'],
                picoSdkPath: values['pico-sdk'],
                wasiSysroot: values['wasi-sysroot'],
                wasmLd: values['wasm-ld'],
                memoryBytes,
                platformio: values.platformio,
                emitProject: values['emit-project'],
                buildDirectory: values['build-dir'],
                timeoutMs
            });
            result = {...result, ...build, status: build.status || 'built', c: cPath};
        }
        if (json) writeOut(`${JSON.stringify(result)}\n`);
        else {
            const dialect = compiled.metadata.numericProfile === 'portable-integer' ? 'C89' : 'C99';
            writeOut(`Wrote ${dialect}: ${cPath}\n`);
            if (result.status === 'built') writeOut(`Built ${target}: ${output}\n`);
        }
        return result;
    } catch (error) {
        process.exitCode = 1;
        if (json)
            writeOut(
                `${JSON.stringify({
                    schemaVersion: 1,
                    status: 'error',
                    error: {
                        message: error.message,
                        code: error.code || 'compile-error',
                        filename: error.filename,
                        line: error.line,
                        column: error.column,
                        basicLine: error.basicLine,
                        diagnostics: error.diagnostics
                    }
                })}\n`
            );
        else writeError(`CrispBASIC: ${error.message}\n`);
        return null;
    }
}
