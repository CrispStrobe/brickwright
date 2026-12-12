// SPDX-License-Identifier: BSD-3-Clause
/**
 * The compiler service's native Cowgol request, run on WebAssembly tools.
 *
 * The native pipeline returns the compiler service response shape so callers
 * can validate either route with the same checks. CP/M uses Cowgol's own
 * assemblers and verifies their memory layout against the generated COM image.
 *
 * It owns no I/O. `runTool(tool, argv, files)` executes one isolated tool
 * instance (runtime.js provides it over Emscripten MEMFS) and resolves to
 * `{status, stdout: Uint8Array, stderr: Uint8Array, files: Map<path, Uint8Array>}`.
 */

import {COWGOL_CIRCUIT_HEADERS} from './circuit-headers.js';
import {normalizeCpcZ80Source} from './cpc-asm-syntax.js';

export const MAX_SOURCE_BYTES = 1_000_000;
export const MAX_ARTIFACT_BYTES = 4 * 1024 * 1024;
const LOG_LIMIT = 65536;

/** Paths the tools see; the service strips its equivalent private roots. */
export const WORK = '/work';
export const BUNDLE = '/bundle';
export const COWGOL_EM_HEADERS = Object.freeze({em22: ' mes 2,2,2\n', em44: ' mes 2,4,4\n'});

/** Native targets only. cgen/RV32/AVR need a C cross toolchain (see BUILD-INFO.md). */
export const NATIVE_TARGETS = Object.freeze({
    em22: {family: 'em22', format: 'em', extension: 'e'},
    em44: {family: 'em44', format: 'em', extension: 'e'},
    'z80-cpm': {family: 'cpmz', format: 'bin', extension: 'com', origin: 0x100},
    'i8080-cpm': {family: 'cpm', format: 'bin', extension: 'com', origin: 0x100},
    dos: {family: 'msdos', format: 'bin', extension: 'exe'},
    eater6502: {family: 'eater6502', format: 'bin', extension: 'bin', origin: 0x8000}
});
const ALIASES = {'cowgol-z80-cpm': 'z80-cpm', '8080-cpm': 'i8080-cpm', 'cowgol-8080-cpm': 'i8080-cpm', 'i8086-dos': 'dos'};
const INCLUDES = ['cowgol.coh', 'strings.coh', 'malloc.coh', 'file.coh', 'argv.coh', 'brickwright.coh'];
/** Tools per family; names match the service bundle's bin/ entries. */
export const FAMILY_TOOLS = Object.freeze({
    em22: {cowfe: 'cowfe-em22', cowbe: 'cowbe-em22', cowlink: 'cowlink-em22', assemblers: []},
    em44: {cowfe: 'cowfe-em44', cowbe: 'cowbe-em44', cowlink: 'cowlink-em44', assemblers: []},
    cpmz: {cowfe: 'cowfe-16bit', cowbe: 'cowbe-z80', cowlink: 'cowlink-ncpmz', assemblers: ['cowasm-z80']},
    cpm: {cowfe: 'cowfe-16bit', cowbe: 'cowbe-8080', cowlink: 'cowlink-ncpm', assemblers: ['cowasm-8080']},
    msdos: {cowfe: 'cowfe-16bit', cowbe: 'cowbe-8086', cowlink: 'cowlink-msdos', assemblers: ['nasm', 'djlink']},
    eater6502: {cowfe: 'cowfe-6502', cowbe: 'cowbe-65c02-rom', cowlink: 'cowlink-eater6502', assemblers: ['64tass']}
});
/** Hand-written Z80 assembly through cowasm-z80 alone (see assembleZ80Native). */
export const Z80_ASM_TARGET = 'z80-asm';
export const toolsForTarget = target => {
    if (String(target).toLowerCase() === Z80_ASM_TARGET) return ['cowasm-z80'];
    const spec = NATIVE_TARGETS[ALIASES[String(target).toLowerCase()] || String(target).toLowerCase()];
    if (!spec) return [];
    const tools = FAMILY_TOOLS[spec.family];
    return [...new Set([tools.cowfe, tools.cowbe, tools.cowlink, ...tools.assemblers])];
};

// Python's str.isspace() / re `\s` set for str patterns (not JavaScript's).
const WS = '\\t\\n\\v\\f\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
const isPyWhitespace = text => new RegExp(`^[${WS}]+$`, 'u').test(text);
const TOKENS = () => new RegExp(
    `#[^\\n]*|[${WS}]+|"(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|@?[A-Za-z_][A-Za-z_0-9]*|.`, 'gsu');

const utf8 = new TextEncoder();
const lineOf = (source, index) => {
    let line = 1;
    for (let i = 0; i < index; i++) if (source.charCodeAt(i) === 10) line++;
    return line;
};

/** `reject_source`: size, NUL, inline assembly and the trusted-header list. */
export function rejectSource (source, family, circuit = false) {
    if (utf8.encode(source).length > MAX_SOURCE_BYTES) return {success: false, stage: 'source', error: 'Cowgol source too large'};
    if (source.includes('\0')) return {success: false, stage: 'source', error: 'Cowgol source cannot contain NUL'};
    const tokens = [...source.matchAll(TOKENS())].filter(m => !isPyWhitespace(m[0]) && !m[0].startsWith('#'));
    let allowed = ['riscv32', 'eater6502', 'avr'].includes(family) ? INCLUDES.filter(n => n !== 'file.coh') : INCLUDES;
    if (circuit && (family === 'em22' || family === 'em44')) allowed = [...allowed, 'circuit.coh', 'peripherals.coh'];
    for (let index = 0; index < tokens.length; index++) {
        const word = tokens[index][0].toLowerCase();
        let error = null;
        if (['@asm', '@extern', 'extern'].includes(word)) {
            error = 'inline assembly and external symbol directives are unavailable in hosted Cowgol; use the local compiler';
        } else if (word === 'include') {
            const name = index + 1 < tokens.length ? tokens[index + 1][0] : '';
            const terminator = index + 2 < tokens.length ? tokens[index + 2][0] : '';
            if (!allowed.map(item => `"${item}"`).includes(name) || terminator !== ';') {
                error = 'Cowgol includes must name one trusted bundled header: ' + [...allowed].sort().join(', ');
            }
        }
        if (error) return {success: false, stage: 'source', line: lineOf(source, tokens[index].index), error};
    }
    return null;
}

/** Python's `int(..., 16)`-style formatting helpers for the memory strings. */
const hex = (value, width) => '$' + value.toString(16).toUpperCase().padStart(width, '0');

class CompileError extends Error {}

/** Validate the owned assembler's layout against the COM image and CP/M ceiling. */
export function cpmMemory (layout, image, architecture) {
    const {TOP: top, WS: ws, LOMEM: lomem} = layout?.symbols || {};
    if (![top, ws, lomem].every(Number.isSafeInteger)) {
        throw new CompileError('Cowgol CP/M assembly is missing its memory layout symbols');
    }
    const stack = image[1] | (image[2] << 8);
    if (layout.schemaVersion !== 1 || layout.architecture !== architecture || layout.origin !== 0x100 ||
        image.length < 3 || image[0] !== 0x31 || layout.imageSize !== image.length ||
        layout.imageEnd !== top || top !== 0x100 + image.length || layout.initialSP !== stack ||
        stack !== ws || ws !== top + 128 || layout.stackBytes !== 128 ||
        lomem < ws || layout.workspaceBytes !== lomem - ws) {
        throw new CompileError('Cowgol CP/M assembly has an inconsistent code/stack/workspace layout');
    }
    if (lomem > 0xd000) throw new CompileError('Cowgol CP/M code, stack and static workspace exceed the $0100–$CFFF area');
    return {top, ws, lomem};
}

function parseCpmLayout (bytes) {
    if (!bytes) throw new CompileError('Cowgol CP/M assembly produced no layout metadata');
    try { return JSON.parse(strictText(bytes)); }
    catch { throw new CompileError('Cowgol CP/M assembly produced invalid layout metadata'); }
}

const EATER_NAMES = ['LOMEM', 'eater_workspace_end', 'eater_zp_end', 'eater_code_end',
    'eater_data_load', 'eater_data_size', 'eater_reset', 'eater_irq', 'eater_halt'];

/** `eater_memory`: the 64tass label file against the ROM contract. */
export function eaterMemory (labels, artifact) {
    const pattern = new RegExp(`^[ \\t\\n\\r\\f\\v]*(${EATER_NAMES.join('|')})[ \\t\\n\\r\\f\\v]*=[ \\t\\n\\r\\f\\v]*(\\$[0-9a-f]+|[0-9]+)[ \\t\\n\\r\\f\\v]*$`, 'gim');
    const matches = [...labels.matchAll(pattern)];
    const values = {};
    for (const [, name, value] of matches) {
        values[name.toLowerCase()] = value.startsWith('$') ? parseInt(value.slice(1), 16) : parseInt(value, 10);
    }
    if (matches.length !== EATER_NAMES.length ||
        Object.keys(values).sort().join() !== EATER_NAMES.map(n => n.toLowerCase()).sort().join()) {
        throw new CompileError('Cowgol EATER6502 assembly is missing its memory layout symbols');
    }
    if (artifact.length !== 32768) throw new CompileError('Cowgol EATER6502 must produce an exact 32 KiB ROM');
    const v = values;
    if (!(0x200 <= v.eater_workspace_end && v.eater_workspace_end <= v.lomem && v.lomem <= 0x3ff8 &&
        v.eater_zp_end >= 0 && v.eater_zp_end <= 0x100)) {
        throw new CompileError('Cowgol EATER6502 workspace/data exceed RAM $0200–$3FF7 or zero page');
    }
    if (!(v.eater_reset === 0x8000 &&
        v.eater_halt > 0x8000 && v.eater_halt < v.eater_data_load &&
        v.eater_irq > 0x8000 && v.eater_irq < v.eater_data_load &&
        v.eater_data_load <= v.eater_code_end && v.eater_code_end <= 0xfffa &&
        v.eater_data_size === v.lomem - v.eater_workspace_end &&
        v.eater_data_load + v.eater_data_size === v.eater_code_end)) {
        throw new CompileError('Cowgol EATER6502 has an inconsistent ROM/data relocation layout');
    }
    const word = offset => artifact[offset] | (artifact[offset + 1] << 8);
    if (word(0x7ffa) !== v.eater_irq || word(0x7ffc) !== 0x8000 || word(0x7ffe) !== v.eater_irq) {
        throw new CompileError('Cowgol EATER6502 ROM hardware vectors do not match its executable code');
    }
    if (artifact[v.eater_halt - 0x8000] !== 0xdb) throw new CompileError('Cowgol EATER6502 ROM is missing its STP exit instruction');
    if (artifact[v.eater_irq - 0x8000] !== 0x40) throw new CompileError('Cowgol EATER6502 ROM is missing its RTI interrupt handler');
    return values;
}

const base64 = bytes => {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
};
/** Python `bytes.decode('utf-8', 'replace')` of at most LOG_LIMIT bytes. */
const logText = bytes => new TextDecoder('utf-8', {fatal: false}).decode(bytes.subarray(0, LOG_LIMIT));
const strictText = bytes => {
    try { return new TextDecoder('utf-8', {fatal: true}).decode(bytes); } catch {
        throw new CompileError("'utf-8' codec can't decode the tool output");
    }
};
const concat = (a, b) => {
    const out = new Uint8Array(a.length + b.length);
    out.set(a);
    out.set(b, a.length);
    return out;
};

/**
 * @param {{code: string, target: string, format: string, options?: string[], defines?: object,
 *          disassemble?: boolean, symbols?: boolean, lines?: boolean}} req
 *   `lines`: EM line information (cowfe -g) for ACK's em_int line stops, EM
 *   targets only. A toolchain whose cowfe predates -g refuses it with
 *   stage 'options' and `unsupported`, so a caller can build without it.
 * @param {{runTool: Function, commit: string}} toolchain
 */
export async function buildCowgolNative (req, toolchain) {
    const requested = String(req.target || '');
    const target = ALIASES[requested.toLowerCase()] || requested.toLowerCase();
    const spec = Object.prototype.hasOwnProperty.call(NATIVE_TARGETS, target) ? NATIVE_TARGETS[target] : null;
    if (!spec) return {success: false, stage: 'target', unsupported: true, error: `Offline Cowgol has no target ${JSON.stringify(requested)}`};
    if (req.format !== spec.format) return {success: false, stage: 'target', error: `Cowgol target ${target} requires format '${spec.format}'`};
    if ((req.options && req.options.length) || (req.defines && Object.keys(req.defines).length)) {
        return {success: false, stage: 'options', error: 'hosted Cowgol accepts no custom options or defines'};
    }
    if (req.disassemble || req.symbols) return {success: false, stage: 'options', error: 'Cowgol debug symbols and disassembly are not available yet'};
    const family = spec.family;
    const emHeader = COWGOL_EM_HEADERS[family];
    if (req.lines !== undefined && typeof req.lines !== 'boolean') {
        return {success: false, stage: 'options', error: 'lines must be a boolean'};
    }
    const lines = req.lines === true;
    if (lines && !emHeader) {
        return {success: false, stage: 'options', unsupported: true, error: `Cowgol line information needs an EM target, not ${target}`};
    }
    const circuit = req.circuit === true && Boolean(emHeader);
    const refusal = rejectSource(String(req.code), family, circuit);
    if (refusal) return refusal;
    const tools = FAMILY_TOOLS[family];
    const logs = [];
    const run = async (tool, command, argv, files, outputs) => {
        const result = await toolchain.runTool(tool, [`${BUNDLE}/bin/${command}`, ...argv], files, outputs);
        // stdout and stderr shared one file in the service: stderr is
        // unbuffered and stdout block-buffered, so stderr bytes land first.
        let text = logText(concat(result.stderr, result.stdout));
        for (const root of [WORK, BUNDLE]) text = text.split(root + '/').join('');
        logs.push(text);
        if (result.status) throw new CompileError(`${command} exited with status ${result.status}`);
        for (const path of outputs) {
            if (!result.files.get(path)?.length) throw new CompileError(`${command} produced no ${path.split('/').pop()}`);
        }
        return result.files;
    };
    const source = utf8.encode(req.code);
    const work = name => `${WORK}/${name}`;
    try {
        const common = emHeader ? `${family}/common/` : '';
        const includePaths = [`-I${BUNDLE}/rt/${common}`, `-I${BUNDLE}/rt/${family}/`];
        const sources = {[work('main.cow')]: source};
        if (circuit) {
            includePaths.push(`-I${WORK}`);
            sources[work('circuit.coh')] = utf8.encode(COWGOL_CIRCUIT_HEADERS[family]);
            sources[work('peripherals.coh')] = utf8.encode(COWGOL_CIRCUIT_HEADERS.peripherals);
        }
        let out;
        try {
            out = await run(tools.cowfe, `cowfe-${family}`,
                [...(lines ? ['-g'] : []), ...includePaths, work('main.cow'), work('main.cob')],
                sources, [work('main.cob')]);
        } catch (error) {
            // A cowfe without -g prints its usage line and stops before reading the source.
            if (lines && /syntax error: cowfe \[-I/.test(logs.at(-1) || '')) {
                return {success: false, stage: 'options', unsupported: true,
                    error: 'This Cowgol toolchain has no line information (cowfe -g)', log: logs.join('')};
            }
            throw error;
        }
        out = await run(tools.cowbe, `cowbe-${family}`, [work('main.cob'), work('main.coo')],
            {[work('main.cob')]: out.get(work('main.cob'))}, [work('main.coo')]);
        const assembly = work(emHeader ? 'main.e' :
            (family === 'msdos' || family === 'eater6502' ? 'main.asm' : 'main.z80'));
        out = await run(tools.cowlink, `cowlink-${family}`,
            ['-o', assembly, work('main.coo'), `${BUNDLE}/rt/${family}/cowgol.coo`],
            // rt/ (headers and cowgol.coo) is mounted read-only in every instance.
            {[work('main.coo')]: out.get(work('main.coo'))}, [assembly]);
        const asmBytes = out.get(assembly);
        if (emHeader) {
            if (asmBytes.length > MAX_ARTIFACT_BYTES || !strictText(asmBytes).startsWith(emHeader)) {
                throw new CompileError(`Cowgol ${family.toUpperCase()} linker returned an invalid module.`);
            }
            return {success: true, base64: base64(asmBytes), filename: 'main.e', bytes: asmBytes.length,
                log: logs.join(''), language: 'cowgol', target, format: spec.format,
                toolchain: `cowgol-${family}`, compiler_commit: toolchain.commit, artifact_kind: 'source'};
        }
        const output = work(`main.${spec.extension}`);
        let artifact = null;
        let memoryLayout = null;
        if (family === 'msdos') {
            out = await run('nasm', 'nasm', ['-f', 'obj', '-o', work('main.obj'), assembly],
                {[assembly]: asmBytes}, [work('main.obj')]);
            out = await run('djlink', 'djlink', ['-o', output, work('main.obj')],
                {[work('main.obj')]: out.get(work('main.obj'))}, [output]);
            artifact = out.get(output) || null;
        } else if (family === 'eater6502') {
            out = await run('64tass', '64tass', ['--quiet', '--long-branch', '--ascii', '--case-sensitive',
                '--nostart', '--labels', work('main.labels'), '-o', output, assembly],
            {[assembly]: asmBytes}, [output, work('main.labels')]);
            artifact = out.get(output) || null;
            if (!artifact || artifact.length !== 32768) throw new CompileError('Cowgol EATER6502 must produce an exact 32 KiB ROM');
            const labels = out.get(work('main.labels'));
            if (!labels) throw new CompileError(`[Errno 2] No such file or directory: '${work('main.labels')}'`);
            memoryLayout = eaterMemory(strictText(labels), artifact);
        } else {
            const assembler = tools.assemblers[0];
            const layout = work('layout.json');
            out = await run(assembler, assembler, [assembly, '-o', output, '-m', layout, '-l', work('main.lst')],
                {[assembly]: asmBytes}, [output, layout]);
            artifact = out.get(output);
            if (!artifact) throw new CompileError('Cowgol CP/M assembly produced no COM image');
            memoryLayout = cpmMemory(parseCpmLayout(out.get(layout)), artifact, family === 'cpmz' ? 'z80' : 'i8080');
        }
        const maximum = spec.origin === 0x100 ? 0xcf00 : family === 'eater6502' ? 32768 : MAX_ARTIFACT_BYTES;
        if (!artifact || !(artifact.length > 0 && artifact.length <= maximum)) {
            throw new CompileError(`Cowgol output is empty or exceeds ${maximum} bytes for ${target}`);
        }
        if (family === 'msdos' && (artifact[0] !== 0x4d || artifact[1] !== 0x5a)) {
            throw new CompileError('Cowgol DOS linker did not produce an MZ executable');
        }
        const response = {success: true, base64: base64(artifact), filename: `main.${spec.extension}`,
            bytes: artifact.length, log: logs.join(''), language: 'cowgol', target, format: spec.format,
            toolchain: `cowgol-${family}`, compiler_commit: toolchain.commit, artifact_kind: 'executable'};
        if (spec.origin === 0x100) {
            response.origin = spec.origin;
            response.memory_end = memoryLayout.lomem;
            response.memory = `CP/M image ${artifact.length} bytes, stack 128 bytes, ` +
                `static workspace ${memoryLayout.lomem - memoryLayout.ws} bytes; ` +
                `end ${hex(memoryLayout.lomem, 4)} (limit $D000)`;
        }
        if (family === 'eater6502') {
            Object.assign(response, {origin: 0x8000, entry: 0x8000, mcu: 'w65c02', memory_end: memoryLayout.lomem,
                memory_layout: memoryLayout,
                memory: `EATER6502 ROM 32768 bytes; code/data end ${hex(memoryLayout.eater_code_end, 4)}; ` +
                    `RAM end ${hex(memoryLayout.lomem, 4)} (limit $3FF8); ` +
                    `zero-page end ${hex(memoryLayout.eater_zp_end, 2)}`});
        }
        return response;
    } catch (error) {
        if (error instanceof CompileError || error?.name === 'CowgolToolError') {
            return {success: false, stage: 'compile', error: error.message, log: logs.join('')};
        }
        throw error;
    }
}

/** Source text as the 8-bit bytes an assembler reads: Latin-1, anything else `?`. */
const latin1 = text => Uint8Array.from(text, ch => (ch.codePointAt(0) < 256 ? ch.codePointAt(0) : 0x3f));

/**
 * Assemble one hand-written Z80 listing with Cowgol's assembler (cowasm-z80).
 *
 * `syntax: 'cpc'` (the default) first reads Amstrad CPC assembler spellings
 * (`&C000`, `#C000`, `$C000`, `%1010`, `&`/`|`/`<<` operators; see
 * cpc-asm-syntax.js), so Maxam/WinAPE/rasm listings assemble unchanged;
 * `syntax: 'cowasm'` passes the text through as it is. The result is the
 * flat image cowasm writes (from the first ORG), with the listing as `log`.
 *
 * @param {{code: string, syntax?: 'cpc'|'cowasm'}} req
 * @param {{runTool: Function, commit: string}} toolchain
 */
export async function assembleZ80Native (req, toolchain) {
    const code = String(req.code ?? '');
    const syntax = req.syntax === undefined ? 'cpc' : req.syntax;
    if (!['cpc', 'cowasm'].includes(syntax)) return {success: false, stage: 'options', error: `unknown Z80 syntax ${JSON.stringify(syntax)}`};
    if (code.length > MAX_SOURCE_BYTES) return {success: false, stage: 'source', error: 'Z80 source too large'};
    if (code.includes('\0')) return {success: false, stage: 'source', error: 'Z80 source cannot contain NUL'};
    const normalized = syntax === 'cpc' ? normalizeCpcZ80Source(code) : {source: code, rewrites: 0};
    const work = name => `${WORK}/${name}`;
    const result = await toolchain.runTool('cowasm-z80', [`${BUNDLE}/bin/cowasm-z80`, work('main.z80'),
        '-o', work('main.bin'), '-l', work('main.lst')], {[work('main.z80')]: latin1(normalized.source)},
    [work('main.bin'), work('main.lst')]);
    let log = logText(concat(result.stderr, result.stdout));
    for (const root of [WORK, BUNDLE]) log = log.split(root + '/').join('');
    const listing = result.files.get(work('main.lst'));
    const common = {language: Z80_ASM_TARGET, syntax, rewrites: normalized.rewrites, toolchain: 'cowasm-z80',
        compiler_commit: toolchain.commit};
    const image = result.files.get(work('main.bin'));
    if (result.status || !image) {
        return {success: false, stage: 'assemble', error: log.trim().split('\n').find(l => /error/i.test(l)) ||
            `cowasm-z80 exited with status ${result.status}`, log, ...common};
    }
    if (image.length > MAX_ARTIFACT_BYTES) return {success: false, stage: 'assemble', error: 'Z80 image too large', log, ...common};
    return {success: true, base64: base64(image), filename: 'main.bin', bytes: image.length,
        log: listing ? logText(listing) : log, artifact_kind: 'image', ...common};
}
