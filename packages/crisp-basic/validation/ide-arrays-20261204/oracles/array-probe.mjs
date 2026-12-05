// SPDX-License-Identifier: BSD-3-Clause
// Array aliasing probes: PTR(a()) =, PTR(a()), ^a() and arrays passed to
// PROC/FN (including RETURN parameters) on hosted memory profile 1. Every
// case prints values that do not depend on where either host put its heap:
// element values, descriptor bytes read back through indirection, address
// equalities and BASIC errors.
//
// Reference: CrispBASIC's native console host built from pinned BBCSDL
// 6c302988 (.build/crispbasic-native), driven by createNativeSession. The
// compiled side uses the crisp-host profile constants, as the W3 memory and
// W1b struct probes do.
//
// Usage: node array-probe.mjs reference
//        node array-probe.mjs compiled [--asan]
//        node array-probe.mjs compare
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir, platform, arch} from 'node:os';
import {join} from 'node:path';
import {compileSource, CompileError} from '../../../src/compiler/index.mjs';

const defines = ['-DCB_MEMORY_PAGE_OFFSET=UINT64_C(0x11300)', '-DCB_MEMORY_MAXIMUM_RAM=UINT64_C(0x2011300)'];
export const cases = [];
const add = (id, lines) => cases.push({id, lines, compare: true});
// Declared refusals: the compiled side refuses; the reference is recorded.
const refuse = (id, lines) => cases.push({id, lines, compare: false});
const trap = 'ON ERROR PRINT "error ";ERR;" ";REPORT$;" at ";ERL : END';
const setptr = 'DEF PROC_setptr(RETURN d{},p%%) : PTR(d{}) = p%% : ENDPROC';
// LOCAL needs a routine: run the body as PROCm.
const routine = lines => ['PROCm', 'END', 'DEF PROCm', ...lines, 'ENDPROC'];

// Two names sharing one array's storage.
add('alias-two-names', ['DIM a%(3) : a%() = 1, 2, 3, 4 : PROCq', 'END',
    'DEF PROCq : LOCAL b%() : PTR(b%()) = PTR(a%()) : PRINT b%(2), DIM(b%(), 1), PTR(b%()) = PTR(a%())',
    'b%(2) = 9 : PRINT a%(2) : a%(0) = 7 : PRINT b%(0), SUM(b%()) : ENDPROC']);
add('alias-strings', routine(['DIM a$(2) : a$() = "x", "y", "z" : LOCAL b$() : PTR(b$()) = PTR(a$())',
    'b$(1) += "!" : PRINT a$(1), b$(2) : a$(2) = "long string" : PRINT b$(2), LEN(b$(2))', 'p%% = PTR(b$())',
    'q%% = p%% + 5 : PRINT ?p%%, p%%!1, q%%!12']));
add('alias-real-2d', routine(['DIM a(2, 3) : a(1, 2) = 1.5 : a(2, 3) = -1/3 : LOCAL b() : PTR(b()) = PTR(a())',
    'PRINT b(1, 2), b(2, 3), DIM(b()), DIM(b(), 1), DIM(b(), 2)', 'p%% = PTR(b()) : PRINT ?p%%, p%%!1, p%%!5']));
// PTR() reads of the null and LOCAL markers; PTR() = of an unknown name.
add('ptr-markers', [trap, 'PROCq', 'END', 'DEF PROCq : LOCAL a%() : PRINT PTR(a%()) : PTR(a%()) = 0 : PRINT PTR(a%())',
    'DIM a%(2) : PRINT PTR(a%()) > 1 : ENDPROC']);
add('ptr-unknown-read', [trap, 'PRINT PTR(n%())']);
add('ptr-unknown-assign', [trap, 'PTR(n%()) = 0 : PRINT "assigned"']);
// Re-pointing to 0 makes the name undimensioned; DIM then allocates anew.
add('repoint-null-dim', [trap, 'DIM a%(2) : a%() = 5 : PTR(a%()) = 0 : DIM a%(4) : PRINT DIM(a%(), 1), SUM(a%())',
    'PTR(a%()) = 0 : PRINT a%(1)']);
add('repoint-null-dim-same', [trap, 'DIM a%(2) : a%() = 5 : p%% = PTR(a%()) : DIM a%(2) : PRINT SUM(a%()), PTR(a%()) = p%%',
    'DIM a%(3)']);
// dlglib 488: a LOCAL array re-pointed at a stored descriptor, DIMmed when
// the store is empty, and its address stored back; the data outlives the
// routine's LOCAL binding.
add('dlglib-488-idiom', ['DIM blk%% 16 : ]blk%% = 0', 'PROCtabs(3, 10) : PROCshow : PROCtabs(3, 20) : PROCshow', 'END',
    'DEF PROCtabs(N%, w%) : LOCAL col%(), I%', 'PTR(col%()) = ]blk%% : DIM col%(N%-1) : col%() = 0 : ]blk%% = PTR(col%())',
    'FOR I% = 0 TO N%-1 : col%(I%) = w% * (I% + 1) : NEXT : ENDPROC',
    'DEF PROCshow : LOCAL c%() : PTR(c%()) = ]blk%% : PRINT DIM(c%(), 1), c%(0), c%(1), c%(2) : ENDPROC']);
// dlglib 505-510 and 536-539: PRIVATE arrays re-pointed at a caller's
// array through a RETURN a%% parameter, and a selection array.
add('dlglib-setlistboxarray', ['DIM lb{array%%, num%, sel%%, cols%%}', 'DIM style$(3) : style$() = "a", "bb", "c" + CHR$9 + "d", "e"',
    'PROCset(style$(), 3) : PROCshow : style$(1) = "changed" : PROCset(style$(), 3) : PROCshow', 'PROCselect(2) : PROCselect(3) : PROCshow', 'END',
    'DEF PROCset(RETURN a%%, N%) : LOCAL a$(), I% : PRIVATE t$(), s&()', 'PRINT a%% = PTR(style$())',
    'PTR(a$()) = a%% : PTR(t$()) = lb.array%%', 'DIM t$(DIM(a$(), 1)) : t$() = ""',
    'FOR I% = 0 TO N% : t$(I%) = "[" + a$(I%) + "]" : NEXT : lb.array%% = PTR(t$()) : lb.num% = N%',
    'PTR(s&()) = lb.sel%% : DIM s&(DIM(a$(), 1)) : s&() = 0 : lb.sel%% = PTR(s&()) : ENDPROC',
    'DEF PROCselect(S%) : LOCAL s&() : PTR(s&()) = lb.sel%% : s&(S%) = 1 : ENDPROC',
    'DEF PROCshow : LOCAL a$(), s&(), I% : IF lb.array%% THEN PTR(a$()) = lb.array%%',
    'IF lb.sel%% THEN PTR(s&()) = lb.sel%%', 'FOR I% = 0 TO lb.num% : PRINT a$(I%); s&(I%); " "; : NEXT : PRINT : ENDPROC']);
// A RETURN scalar parameter given a whole array carries its descriptor
// pointer, and copies a changed pointer back to the array.
add('return-scalar-array', ['DIM a%(2), b%(5) : a%() = 1, 2, 3 : b%() = 9', 'PROCp(a%()) : PRINT DIM(a%(), 1), a%(0)',
    'PROCq(a%(), PTR(b%())) : PRINT DIM(a%(), 1), a%(0), PTR(a%()) = PTR(b%())', 'END',
    'DEF PROCp(RETURN p%%) : PRINT p%% <> 0 : ENDPROC', 'DEF PROCq(RETURN p%%, q%%) : p%% = q%% : ENDPROC']);
// Array parameters: a plain array formal re-pointed in the body leaves the
// caller unchanged; a RETURN array formal copies the new pointer back.
add('param-repoint', ['DIM a%(2), b%(4) : a%() = 1 : b%() = 2 : p%% = PTR(b%())', 'PROCplain(a%()) : PRINT DIM(a%(), 1), a%(0)',
    'PROCret(a%()) : PRINT DIM(a%(), 1), a%(0), PTR(a%()) = p%%', 'END',
    'DEF PROCplain(x%()) : PTR(x%()) = p%% : PRINT DIM(x%(), 1) : x%(0) = 8 : ENDPROC',
    'DEF PROCret(RETURN x%()) : PTR(x%()) = p%% : x%(1) = 6 : ENDPROC']);
add('param-alias-write', ['DIM a$(1) : a$() = "p", "q" : PROCw(a$()) : PRINT a$(0), a$(1)', 'END',
    'DEF PROCw(x$()) : LOCAL y$() : PTR(y$()) = PTR(x$()) : y$(0) = "w" : x$(1) += y$(0) : ENDPROC']);
// A descriptor built by hand in a DIM block (bbmain.c arrlen layout).
add('raw-descriptor', routine(['DIM blk%% 64 : ?blk%% = 1 : blk%%!1 = 5 : blk%%!5 = 11 : blk%%!9 = 22', 'LOCAL a%() : PTR(a%()) = blk%%',
    'PRINT DIM(a%(), 1), a%(0), a%(1), SUM(a%())', 'a%(4) = 44 : PRINT blk%%!21', 'blk%%!13 = 33 : PRINT a%(2)']));
add('raw-descriptor-2d', routine(['DIM blk%% 64 : ?blk%% = 2 : blk%%!1 = 2 : blk%%!5 = 3 : ?(blk%%+9) = 1 : ?(blk%%+14) = 7', 'LOCAL a&() : PTR(a&()) = blk%%',
    'PRINT DIM(a&()), DIM(a&(), 2), a&(0, 0), a&(1, 2)', 'a&(1, 1) = 9 : PRINT ?(blk%%+13)']));
// Data that outlives the LOCAL binding that created it (a heap DIM after
// PTR() = 0), read back through a pointer stored in a variable.
add('outlives-local', ['p%% = FNmake : PROCuse', 'END', 'DEF PROCuse : LOCAL b%() : PTR(b%()) = p%% : PRINT DIM(b%(), 1), b%(1), b%(3) : ENDPROC',
    'DEF FNmake : LOCAL a%() : PTR(a%()) = 0 : DIM a%(3) : a%() = 4, 5, 6, 7 : = PTR(a%())']);
add('outlives-local-strings', ['p%% = FNmake : PROCuse', 'END', 'DEF PROCuse : LOCAL b$() : PTR(b$()) = p%% : PRINT b$(0), b$(1), LEN(b$(2)) : ENDPROC',
    'DEF FNmake : LOCAL a$() : PTR(a$()) = 0 : DIM a$(2) : a$() = "one", "two", "" : = PTR(a$())']);
// ^a(): the address of the array's pointer slot (stringlib 104, 127).
add('slot-address', ['PRINT !^a$() : DIM a$(3) : PRINT !^a$() <> 0, ]^a$() = PTR(a$())', 'N% = 0 : IF !^a$() N% = DIM(a$(), 1) + 1',
    'PRINT N%, ^a$() = ^a$()', 'PROCs(a$()) : PRINT N%', 'END', 'DEF PROCs(b$()) : N% = 0 : IF !^b$() N% = DIM(b$(), 1) + 10',
    'ENDPROC']);
add('slot-follows-repoint', ['DIM a%(1), b%(2) : s%% = ^a%() : PRINT ]s%% = PTR(a%())', 'PTR(a%()) = PTR(b%()) : PRINT ]s%% = PTR(b%())',
    'PTR(a%()) = 0 : PRINT ]s%%']);
add('self-and-swap', ['DIM a%(2), b%(3) : a%() = 1, 2, 3 : b%() = 4 : PTR(a%()) = PTR(a%()) : PRINT SUM(a%())', 'PROCm', 'END',
    'DEF PROCm : LOCAL c%() : PTR(c%()) = PTR(a%()) : SWAP a%(), b%() : PRINT DIM(a%(), 1), DIM(c%(), 1), c%(2)',
    'c%(2) = 30 : PRINT b%(2), PTR(c%()) = PTR(b%()) : ENDPROC']);
add('fn-return-scalar', ['DIM a$(1), b$(4) : a$() = "a", "b" : b$() = "q"', 'n% = FNlen(a$(), PTR(b$())) : PRINT n%, DIM(a$(), 1), a$(4)', 'END',
    'DEF FNlen(RETURN p%%, q%%) : LOCAL t$() : PTR(t$()) = p%% : p%% = q%% : = DIM(t$(), 1) + LEN(t$(1))']);
add('repoint-in-loop', ['DIM a%(1), b%(1), c%(1) : a%() = 1 : b%() = 2 : c%() = 3 : DIM p%%(2) : p%%() = PTR(a%()), PTR(b%()), PTR(c%())',
    'PROCm', 'END', 'DEF PROCm : LOCAL x%(), i% : FOR i% = 0 TO 2 : PTR(x%()) = p%%(i%) : x%(1) += 10 * i% : PRINT x%(0), x%(1) : NEXT',
    'PRINT c%(1) : ENDPROC']);
// Errors.
add('return-scalar-local-marker', [trap, 'PROCm', 'END', 'DEF PROCm : LOCAL a%() : PROCp(a%()) : ENDPROC', 'DEF PROCp(RETURN p%%) : PRINT p%% : ENDPROC']);
add('return-scalar-int32', [trap, 'DIM a%(2) : PROCp(a%())', 'END', 'DEF PROCp(RETURN p%) : PRINT "in" : ENDPROC']);
add('return-scalar-string', [trap, 'DIM a%(2) : PROCp(a%())', 'END', 'DEF PROCp(RETURN p$) : PRINT "in" : ENDPROC']);
add('null-access', [trap, 'DIM a%(2) : PTR(a%()) = 0', 'PRINT a%(1)']);
add('redim-bad-shape', [trap, 'DIM a%(2) : PROCm', 'END', 'DEF PROCm : LOCAL b%() : PTR(b%()) = PTR(a%()) : DIM b%(2) : PRINT "same"', 'DIM b%(3)', 'ENDPROC']);
add('ptr-numeric-type', [trap, 'PROCm', 'END', 'DEF PROCm : LOCAL a%() : PTR(a%()) = "x" : ENDPROC']);
// dlglib 1161-1162 with the W1b struct views in the same routine.
add('dlglib-1161-view', ['DIM blk%% 64, a$(2), s&(2) : a$() = "x", "y", "z" : s&(1) = 1', 'DIM lb{array%%, sel%%}',
    'PROC_setptr(lb{}, blk%%) : lb.array%% = PTR(a$()) : lb.sel%% = PTR(s&())', 'PROClist(blk%%) : PRINT a$(2), s&(2)', 'END',
    'DEF PROClist(p%%) : LOCAL lb{}, a$(), s&() : DIM lb{array%%, sel%%}, a$(0), s&(0) : PROC_setptr(lb{}, p%%)',
    'IF lb.array%% THEN PTR(a$()) = lb.array%%', 'IF lb.sel%% THEN PTR(s&()) = lb.sel%%',
    'PRINT a$(1), s&(1), DIM(a$(), 1) : a$(2) = "w" : s&(2) = 3 : ENDPROC', setptr]);
// Declared refusals.
refuse('reinterpret-type', routine(['DIM a%(3) : LOCAL b&() : PTR(b&()) = PTR(a%()) : PRINT b&(0)']));
refuse('scalar-image', routine(['x% = 5 : y% = 7 : LOCAL a%() : PTR(a%()) = ^x% : PRINT "ok"']));
// Writes through the slot: a whole pointer re-points; stringlib 127's
// '!^a$() = 0' clears the low word, which DIM reads as undimensioned.
add('slot-write', ['DIM a%(3), b%(5) : b%() = 6 : ]^a%() = PTR(b%()) : PRINT DIM(a%(), 1), a%(5), PTR(a%()) = PTR(b%())',
    '!^a%() = 0 : DIM a%(1) : PRINT DIM(a%(), 1), a%(0), DIM(b%(), 1)']);
add('stringlib-split-idiom', ['PROCs(a$(), 3) : PRINT DIM(a$(), 1) : PROCs(a$(), 2) : PRINT DIM(a$(), 1) : PROCs(a$(), 6) : PRINT DIM(a$(), 1)', 'END',
    'DEF PROCs(RETURN a$(), I%) : LOCAL N% : IF !^a$() N% = DIM(a$(), 1) + 1', 'IF N% < I% THEN', 'IF N% a$() = ""', '!^a$() = 0',
    'DIM a$(I%-1)', 'ENDIF', 'a$(0) = STR$ I% : ENDPROC']);

const source = c => c.lines.join('\n') + '\n';
const normalize = text => text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
const out = name => new URL(`./${name}.json`, import.meta.url);
const [mode, option] = process.argv.slice(2);

if (mode === 'reference') {
    const {createNativeSession} = await import('../../../index.mjs');
    const results = [];
    for (const c of cases) {
        const text = source(c);
        const session = createNativeSession({timeoutMs: 10000});
        let r;
        try { r = await session.run(text, {filename: `array-${c.id}.bas`}); }
        catch (error) { r = {error: {message: String(error.message ?? error)}}; }
        finally { await session.dispose(); }
        const output = normalize(Buffer.from(r.output || []).toString('latin1'));
        results.push({id: c.id, source: text, status: r.status, exitCode: r.exitCode, output,
            ...(r.error?.kind === 'basic' ? {basicError: {code: r.error.code, message: r.error.message, line: r.error.line}}
                : r.error ? {error: r.error} : {})});
    }
    writeFileSync(out(`array-reference-crisp-${platform()}-${arch()}`), JSON.stringify({host: {platform: platform(), arch: arch()}, results}, null, 1) + '\n');
    console.log(JSON.stringify({reference: 'crisp', cases: results.length, basicErrors: results.filter(r => r.basicError).length}));
} else if (mode === 'compiled') {
    const asan = option === '--asan';
    const cc = process.env.CC || 'cc', results = [];
    const sanitize = asan ? '-fsanitize=address,undefined' : '-fsanitize=undefined';
    const directory = mkdtempSync(join(process.env.PROBE_TMP || tmpdir(), 'array-probe-'));
    try {
        for (const c of cases) {
            const text = source(c);
            let compiled;
            try { compiled = compileSource(text, {target: 'native', filename: `array-${c.id}.bas`}); }
            catch (error) {
                if (!(error instanceof CompileError)) throw error;
                results.push({id: c.id, source: text, refused: {code: error.code, message: error.message}});
                continue;
            }
            writeFileSync(join(directory, 'p.c'), compiled.c);
            const built = spawnSync(cc, ['-std=c99', '-pedantic-errors', '-O1', sanitize, '-fno-sanitize-recover=all',
                ...defines, join(directory, 'p.c'), '-lm', '-o', join(directory, 'p')], {encoding: 'utf8'});
            if (built.status !== 0) throw new Error(c.id + ': ' + built.stderr);
            const run = spawnSync(join(directory, 'p'), [], {timeout: 20000, env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
            const stderr = run.stderr.toString('latin1');
            const m = /^BASIC line (\d+): error (\d+): (.*)\n$/.exec(stderr);
            results.push({id: c.id, source: text, exitCode: run.status, output: normalize(run.stdout.toString('latin1')),
                ...(m ? {basicError: {code: Number(m[2]), message: m[3], line: Number(m[1])}} : stderr ? {stderr} : {})});
        }
    } finally { rmSync(directory, {recursive: true, force: true}); }
    const name = `array-compiled-crisp-host-${platform()}-${arch()}${asan ? '-asan' : ''}`;
    writeFileSync(out(name), JSON.stringify({host: {platform: platform(), arch: arch()}, cc, sanitize, defines, results}, null, 1) + '\n');
    console.log(JSON.stringify({name, cases: results.length, refused: results.filter(r => r.refused).length,
        basicErrors: results.filter(r => r.basicError).length, stderr: results.filter(r => r.stderr).length}));
} else if (mode === 'compare') {
    let mismatches = 0;
    const host = `${platform()}-${arch()}`;
    const declared = new Set(cases.filter(c => !c.compare).map(c => c.id));
    const reference = new Map(JSON.parse(readFileSync(out(`array-reference-crisp-${host}`))).results.map(r => [r.id, r]));
    const comparisons = [`array-compiled-crisp-host-${host}`, `array-compiled-crisp-host-${host}-asan`].map(name => {
        let compiled;
        try { compiled = JSON.parse(readFileSync(out(name))); } catch { return null; }
        const rows = compiled.results.map(c => {
            const r = reference.get(c.id);
            const row = {id: c.id, reference: {output: r.output, error: r.basicError ?? r.error ?? null},
                compiled: {output: c.output, error: c.basicError ?? c.refused ?? c.stderr ?? null, exitCode: c.exitCode}};
            if (declared.has(c.id)) {
                row.declared = 'refused';
                row.match = !!(c.refused || c.stderr);
                if (!row.match) { mismatches++; console.error('NOT REFUSED', name, c.id, JSON.stringify(row)); }
                return row;
            }
            const errorsMatch = !r.basicError === !c.basicError && (!r.basicError ||
                (r.basicError.message === c.basicError.message && r.basicError.line === c.basicError.line &&
                 (r.basicError.code === undefined || r.basicError.code === c.basicError.code)));
            row.match = !c.refused && !c.stderr && !r.error && r.output === c.output && errorsMatch;
            if (!row.match) { mismatches++; console.error('MISMATCH', name, c.id, JSON.stringify(row)); }
            return row;
        });
        return {compiled: name, reference: `crisp-${host}`, cases: rows.length, matched: rows.filter(r => r.match && !r.declared).length,
            declared: rows.filter(r => r.declared && r.match).length, rows};
    }).filter(Boolean);
    writeFileSync(out('array-comparison'), JSON.stringify({mismatches, comparisons}, null, 1) + '\n');
    console.log(JSON.stringify({mismatches, comparisons: comparisons.map(({compiled, reference, cases, matched, declared}) =>
        ({compiled, reference, cases, matched, declared}))}));
    if (mismatches) process.exitCode = 1;
}
