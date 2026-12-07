// SPDX-License-Identifier: BSD-3-Clause
// PAGE/HIMEM probes for hosted memory profile 1. Every case prints only
// values relative to PAGE or to the reservation base B, because absolute
// addresses are host-assigned in the reference and in compiled programs.
// `@OFFSET@` is the PAGE offset: &11300 in both console hosts (bbccon.h),
// &31C00 in the SDL interpreter (bbcsdl.h). Hex literals stay within eight
// digits: by default the reference keeps only their low 32 bits.
//
// References, built from pinned BBCSDL 6c302988 (crisp on Linux x64 only,
// console on Linux x64 and macOS arm64):
//   crisp   - CrispBASIC's native console host; its main() sets MaximumRAM to
//             DEFAULT_RAM (native/crispbasic.c), so HIMEM cannot exceed it.
//   console - the unmodified console interpreter (console/linux/makefile),
//             MaximumRAM &100000000. The program is typed into immediate mode,
//             so the reference's own tokenizer reads it.
// Compiled variants, with the profile constants of the reference they meet:
//   crisp-host  -DCB_MEMORY_PAGE_OFFSET=&11300 -DCB_MEMORY_MAXIMUM_RAM=&2011300
//   console     -DCB_MEMORY_PAGE_OFFSET=&11300
//   sdl         the default SDL profile, compared with the console reference
//
// Usage: node himem-probe.mjs reference crisp
//        node himem-probe.mjs reference console /path/to/bbcbasic
//        node himem-probe.mjs compiled crisp-host|console|sdl
//        node himem-probe.mjs compare <compiled-json-name>...
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir, platform, arch} from 'node:os';
import {join} from 'node:path';
import {compileSource, CompileError} from '../../../src/compiler/index.mjs';

const VARIANTS = {
    'crisp-host': {offset: '&11300', reference: 'crisp', defines: ['-DCB_MEMORY_PAGE_OFFSET=UINT64_C(0x11300)',
        '-DCB_MEMORY_MAXIMUM_RAM=UINT64_C(0x2011300)']},
    console: {offset: '&11300', reference: 'console', defines: ['-DCB_MEMORY_PAGE_OFFSET=UINT64_C(0x11300)']},
    sdl: {offset: '&31C00', reference: 'console', defines: []}
};
export const cases = [];
// Comparable cases: the compiled program must reproduce the reference bytes.
const add = (id, lines) => cases.push({id, lines, compare: true});
// Declared divergences: both sides are recorded, equality is not expected.
const diverge = (id, lines, referenceOnly = []) => cases.push({id, lines, referenceOnly, compare: false});
const show = 'PRINT HIMEM-PAGE';
const base = 'B = PAGE - @OFFSET@';

add('initial', [show]);
add('sdlide-line-17', ['HIMEM = PAGE + &1000000', show]);
add('sdlide-line-17-compact', ['HIMEM=PAGE+&1000000:PRINT HIMEM-PAGE']);
for (let k = -5; k <= 7; k++) add(`align-${k}`, [`HIMEM = PAGE + &1000000 + (${k})`, show]);
add('raise-above-default', ['HIMEM = PAGE + &3000000', show]);
add('lower-raise-lower', ['HIMEM = PAGE + &1000000', show, 'HIMEM = PAGE + &4000000', show, 'HIMEM = PAGE + &800000', show]);
add('self', ['HIMEM = HIMEM', show, 'HIMEM = HIMEM - 4', show, 'HIMEM = HIMEM + 6', show]);
// B + MAXIMUM_RAM is in range. With MAXIMUM_RAM = 2^32 the 32-bit heapptr
// offset then wraps, so HIMEM reads back as B, unless the address's low 32
// bits are zero: oshwm returns them as a heapptr, and zero means failure.
// That depends on the host-assigned base, which the case prints first.
for (const [name, limit] of [['crisp', '&2011300'], ['console', '4294967296']]) {
    add(`upper-${name}-exact`, [base, `PRINT (B + ${limit}) MOD 4294967296 = 0`, `HIMEM = B + ${limit}`, 'PRINT HIMEM - B']);
    for (const k of [1, 2, 3]) add(`upper-${name}-align-${k}`, [base, `HIMEM = B + ${limit} + ${k}`, 'PRINT HIMEM - B']);
    add(`upper-${name}-below`, [base, `HIMEM = B + ${limit} - 4`, 'PRINT HIMEM - B']);
    add(`upper-${name}-over`, [base, 'PRINT "a"', `HIMEM = B + ${limit} + 4`, 'PRINT "b"']);
}
add('upper-far', ['PRINT "a"', 'HIMEM = 2^62', 'PRINT "b"']);
add('lower-far', ['PRINT "a"', 'HIMEM = -2^62', 'PRINT "b"']);
add('hex-wraps', ['HIMEM = PAGE + &1000000', 'PRINT "a"', 'HIMEM = &FFFFFFFC', 'PRINT "b"']);
for (const [name, value] of [['zero', '0'], ['minus-one', '-1'], ['minus-four', '-4'], ['true', 'TRUE'], ['false', 'FALSE'],
    ['page', 'PAGE'], ['page-508', 'PAGE + 508'], ['page-511', 'PAGE + 511'], ['below-base', 'B - 4'], ['base', 'B']])
    add(`no-room-${name}`, [base, 'PRINT "a"', `HIMEM = ${value}`, 'PRINT "b"']);
add('no-room-not-trappable', ['ON ERROR PRINT "trapped":END', 'HIMEM = 0', 'PRINT "b"']);
add('no-room-keeps-old', ['HIMEM = PAGE + &1000000', 'ON ERROR PRINT "trapped":END', 'HIMEM = 4', 'PRINT "b"']);
add('no-room-in-proc', ['PROCh(&100000)', show, 'PROCh(0)', 'END', 'DEF PROCh(n)', 'LOCAL x', 'HIMEM = PAGE + n', 'ENDPROC']);
add('real-truncates', ['HIMEM = PAGE + 16777216.75', show, 'HIMEM = PAGE + 16777219.5', show, 'HIMEM = PAGE + 2^24', show]);
add('real-negative', ['HIMEM = PAGE + &1000000', 'HIMEM = HIMEM - 0.5', show]);
add('real-too-big', ['ON ERROR PRINT ERR;" ";REPORT$;" ";ERL:END', 'HIMEM = 1E30']);
add('string-mismatch', ['ON ERROR PRINT ERR;" ";REPORT$;" ";ERL:END', 'HIMEM = "x"']);
add('string-mismatch-untrapped', ['PRINT "a"', 'HIMEM = "x"']);
add('side-effect-before-check', ['HIMEM = FNs', 'END', 'DEF FNs', 'PRINT "s"', '=0']);
add('page-stable', ['p%% = PAGE', 'HIMEM = PAGE + &1000000', 'PRINT PAGE - p%%', 'HIMEM = PAGE + &3000000', 'PRINT PAGE - p%%']);
add('if-then-else', ['IF 1 THEN HIMEM = PAGE + &100000 ELSE HIMEM = PAGE + &200000', show,
    'IF 0 THEN HIMEM = PAGE + &100000 ELSE HIMEM = PAGE + &200000', show]);
add('compare', ['x%% = HIMEM', 'PRINT x%% > PAGE, HIMEM > PAGE, PAGE < HIMEM, x%% = HIMEM, PAGE = PAGE']);
add('compare-sdlide-4702', ['HIMEM = PAGE + &1000000', 'link%% = PAGE + 16', 'IF link%% < PAGE OR link%% > HIMEM PRINT "free" ELSE PRINT "keep"',
    'link%% = HIMEM + 4', 'IF link%% < PAGE OR link%% > HIMEM PRINT "free" ELSE PRINT "keep"',
    'link%% = PAGE - 4', 'IF link%% < PAGE OR link%% > HIMEM PRINT "free" ELSE PRINT "keep"']);
add('int32-difference', ['A% = HIMEM - PAGE', 'PRINT A%', 'PRINT ~(HIMEM-PAGE)']);
add('lowercase-names', ['himem = 5', 'page = 7', 'PRINT himem, page', show]);
add('loop', ['FOR i% = 1 TO 3', 'HIMEM = PAGE + i% * &100000', show, 'NEXT']);
// The compiled program keeps its storage outside the reserved range (END
// equals PAGE), so these reference "No room" results are not reproduced.
diverge('low-request', ['HIMEM = PAGE + 512', show, 'HIMEM = PAGE + &1000', show], ['PRINT END - PAGE']);
diverge('heap-below-himem', ['HIMEM = PAGE + &100000', 'DIM big%(400000)', 'PRINT "dim ok"']);

const source = (c, offset, variant) => [...(variant === 'reference' ? c.referenceOnly ?? [] : []), ...c.lines]
    .map(line => line.replaceAll('@OFFSET@', offset)).join('\n') + '\n';
const normalize = text => text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
const out = name => new URL(`./${name}.json`, import.meta.url);
const [mode, which, extra] = process.argv.slice(2);

// The unmodified console echoes typed lines after a '>' prompt. Program
// output is everything between the echoed RUN and the final prompt; an
// untrapped error ends it with "\n<message> at line <n>\n".
function consoleRun(binary, text) {
    const lines = text.replace(/\n$/, '').split('\n').map((line, index) => `${index + 1} ${line}`);
    const run = spawnSync(binary, [], {input: lines.join('\n') + '\nRUN\nQUIT\n', timeout: 10000});
    const all = normalize(run.stdout.toString('latin1'));
    const begin = all.indexOf('>RUN\n'), finish = all.lastIndexOf('>QUIT');
    if (begin < 0 || finish < begin) return {error: {message: 'unexpected console transcript'}, transcript: all};
    let output = all.slice(begin + 5, finish), error;
    const m = /\n([^\n]*) at line (\d+)\n$/.exec(output);
    if (m) { error = {message: m[1], line: Number(m[2])}; output = output.slice(0, m.index); }
    return {exitCode: run.status, output, ...(error ? {basicError: error} : {})};
}

if (mode === 'reference') {
    const results = [];
    for (const c of cases) {
        const text = source(c, '&11300', 'reference');
        if (which === 'console') { results.push({id: c.id, compare: c.compare, source: text, ...consoleRun(extra, text)}); continue; }
        if (which !== 'crisp') throw new Error('reference must be crisp or console');
        const {createNativeSession} = await import('../../../index.mjs');
        const session = createNativeSession({timeoutMs: 10000});
        let r;
        try { r = await session.run(text, {filename: `himem-${c.id}.bas`}); }
        catch (error) { r = {error: {message: String(error.message ?? error)}}; }
        finally { await session.dispose(); }
        const output = normalize(Buffer.from(r.output || []).toString('latin1'));
        results.push({id: c.id, compare: c.compare, source: text, status: r.status, exitCode: r.exitCode, output,
            ...(r.error?.kind === 'basic' ? {basicError: {code: r.error.code, message: r.error.message, line: r.error.line}}
                : r.error ? {error: r.error} : {})});
    }
    writeFileSync(out(`reference-${which}-${platform()}-${arch()}`), JSON.stringify({host: {platform: platform(), arch: arch()}, results}, null, 1) + '\n');
    console.log(JSON.stringify({reference: which, cases: results.length, basicErrors: results.filter(r => r.basicError).length,
        failures: results.filter(r => r.error).length}));
} else if (mode === 'compiled') {
    const variant = VARIANTS[which];
    if (!variant) throw new Error('variant must be crisp-host, console or sdl');
    const cc = process.env.CC || 'cc', results = [];
    const directory = mkdtempSync(join(process.env.PROBE_TMP || tmpdir(), 'himem-probe-'));
    try {
        for (const c of cases) {
            const text = source(c, variant.offset, 'compiled');
            let compiled;
            try { compiled = compileSource(text, {target: 'native', filename: `himem-${c.id}.bas`}); }
            catch (error) {
                if (!(error instanceof CompileError)) throw error;
                results.push({id: c.id, compare: c.compare, source: text, refused: {code: error.code, message: error.message}});
                continue;
            }
            writeFileSync(join(directory, 'p.c'), compiled.c);
            const built = spawnSync(cc, ['-std=c99', '-pedantic-errors', '-O1', '-fsanitize=undefined', '-fno-sanitize-recover=all',
                ...variant.defines, join(directory, 'p.c'), '-lm', '-o', join(directory, 'p')], {encoding: 'utf8'});
            if (built.status !== 0) throw new Error(c.id + ': ' + built.stderr);
            const run = spawnSync(join(directory, 'p'), [], {timeout: 10000});
            const stderr = run.stderr.toString('latin1');
            // BASIC errors print as "error E: message". An untrapped run-time
            // type failure keeps the runtime's internal text; cb_try_trap_fail
            // maps "number required" to error 6, Type mismatch, when trapped.
            const m = /^BASIC line (\d+): error (\d+): (.*)\n$/.exec(stderr);
            const typed = /^BASIC line (\d+): number required\n$/.exec(stderr);
            results.push({id: c.id, compare: c.compare, source: text, exitCode: run.status,
                output: normalize(run.stdout.toString('latin1')),
                ...(m ? {basicError: {code: Number(m[2]), message: m[3], line: Number(m[1])}}
                    : typed ? {basicError: {code: 6, message: 'Type mismatch', line: Number(typed[1]), runtimeText: 'number required'}}
                    : stderr ? {stderr} : {})});
        }
    } finally { rmSync(directory, {recursive: true, force: true}); }
    const name = `compiled-${which}-${platform()}-${arch()}`;
    writeFileSync(out(name), JSON.stringify({host: {platform: platform(), arch: arch()}, cc, variant: which,
        defines: variant.defines, results}, null, 1) + '\n');
    console.log(JSON.stringify({name, cases: results.length, refused: results.filter(r => r.refused).length,
        basicErrors: results.filter(r => r.basicError).length}));
} else if (mode === 'compare') {
    let mismatches = 0;
    const comparisons = process.argv.slice(3).map(name => {
        const compiled = JSON.parse(readFileSync(out(name)));
        const referenceName = VARIANTS[compiled.variant].reference;
        const host = `${compiled.host.platform}-${compiled.host.arch}`;
        const reference = new Map(JSON.parse(readFileSync(out(`reference-${referenceName}-${host}`))).results.map(r => [r.id, r]));
        const rows = compiled.results.map(c => {
            const r = reference.get(c.id);
            const row = {id: c.id, compare: c.compare, reference: {output: r.output, error: r.basicError ?? r.error ?? null},
                compiled: {output: c.output, error: c.basicError ?? c.refused ?? c.stderr ?? null, exitCode: c.exitCode}};
            if (c.compare) {
                // Codes are compared where the reference reports one (the crisp
                // host); the console reports message and line only. Fatal error
                // 0 is reported as 512 by both the crisp host and compiled code.
                const errorsMatch = !r.basicError === !c.basicError && (!r.basicError ||
                    (r.basicError.message === c.basicError.message && r.basicError.line === c.basicError.line &&
                     (r.basicError.code === undefined || r.basicError.code === c.basicError.code)));
                row.match = !c.refused && !c.stderr && !r.error && r.output === c.output && errorsMatch;
                if (!row.match) { mismatches++; console.error('MISMATCH', name, c.id, JSON.stringify(row)); }
            }
            return row;
        });
        return {compiled: name, reference: `${referenceName}-${host}`, cases: rows.length, compared: rows.filter(r => r.compare).length,
            matched: rows.filter(r => r.match).length, rows};
    });
    writeFileSync(out('comparison'), JSON.stringify({mismatches, comparisons}, null, 1) + '\n');
    console.log(JSON.stringify({mismatches, comparisons: comparisons.map(({compiled, reference, cases, compared, matched}) =>
        ({compiled, reference, cases, compared, matched}))}));
    if (mismatches) process.exitCode = 1;
} else throw new Error('usage: himem-probe.mjs reference crisp | reference console BIN | compiled crisp-host|console|sdl | compare NAME...');
