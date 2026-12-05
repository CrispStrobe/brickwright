// SPDX-License-Identifier: BSD-3-Clause
// Struct-view probes (W1b): structures used as values, PTR(s{}), PTR(s{}) =,
// RETURN s{} and several formats laid over the same bytes, as dlglib's
// PROC_setptr and SDLIDE's compare do. Every case prints values that do not
// depend on where either host put its heap: member values, bytes read back
// through indirection, and BASIC errors.
//
// Reference: CrispBASIC's native console host built from pinned BBCSDL
// 6c302988 (.build/crispbasic-native), driven by createNativeSession. The
// compiled side uses the crisp-host profile constants, as the W3 memory
// probe does (validation/ide-memory-20261204/oracles/memory-probe.mjs).
//
// Usage: node struct-probe.mjs reference
//        node struct-probe.mjs compiled [--asan]
//        node struct-probe.mjs compare
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir, platform, arch} from 'node:os';
import {join} from 'node:path';
import {compileSource, CompileError} from '../../../src/compiler/index.mjs';

const defines = ['-DCB_MEMORY_PAGE_OFFSET=UINT64_C(0x11300)', '-DCB_MEMORY_MAXIMUM_RAM=UINT64_C(0x2011300)'];
export const cases = [];
const add = (id, lines) => cases.push({id, lines});
const trap = 'ON ERROR PRINT "error ";ERR;" ";REPORT$;" at ";ERL : END';
const setptr = 'DEF PROC_setptr(RETURN d{},p%%) : PTR(d{}) = p%% : ENDPROC';
const chars = (address, n) => `FOR i% = 0 TO ${n - 1} : PRINT CHR$(?(PAGE - !340 + !(${address}) + i%)); : NEXT : PRINT`;

// A structure's value is its data pointer; its bytes follow bbexec.c
// structure(): & 1, % 4, # 8, variant 10, %% 8, $ 8, no padding.
add('value-and-ptr', ['DIM s{a%,b&,c#,d%%,e,f$}', 'PRINT s{} = PTR(s{}), DIM(s{})',
    's.a% = &12345678 : s.b& = 200 : s.c# = 2.5 : s.d%% = -2 : s.e = 1/3 : s.f$ = "hello"',
    'p%% = s{} : PRINT ~!p%%, ?(p%%+4), ~!(p%%+5), ~!(p%%+9), ~!(p%%+13), ~!(p%%+17)',
    'PRINT ~!(p%%+21), ~!(p%%+25), ?(p%%+29), ?(p%%+30), p%%!35', chars('p%%+31', 5)]);
add('bytes-write-through', ['DIM s{a%,b&,c#,f$}', 'p%% = s{}', '!p%% = 77 : ?(p%%+4) = 9 : PRINT s.a%, s.b&',
    '!(p%%+5) = 0 : !(p%%+9) = &40040000 : PRINT s.c#', 's.f$ = "abc" : ?(PAGE - !340 + !(p%%+13)) = 65 : PRINT s.f$',
    's.a% += 1 : PRINT !p%%']);
// dlglib: two formats over one DIM block, re-pointed through RETURN d{}.
add('dlglib-overlay', ['DIM ctl{x%,y%,link%%,text$}, lb{x%,y%,link%%,text$,num%,sel%%}',
    'DIM p%% DIM(lb{}) + 2 : p%% = (p%% + 3) AND -4', 'PROC_setptr(lb{}, p%%)',
    'lb.x% = 10 : lb.num% = 5 : lb.text$ = "item"', 'PROC_setptr(ctl{}, p%%)', 'PRINT ctl.x%, ctl.text$, lb{} = ctl{}, lb{} = p%%',
    'ctl.y% = 20 : ctl.text$ = "changed"', 'PRINT lb.y%, lb.text$, lb.num%', 'PRINT !p%%, p%%!4, p%%!(DIM(ctl{}))',
    'lb.text$ += "!" : PRINT ctl.text$', 'END', setptr]);
// SDLIDE compare: a linked list of blocks walked by re-pointing.
add('linked-list', ['DIM e{link%%, v%}, a{} = e{}, b{} = e{}', 'start%% = 0',
    'FOR i% = 1 TO 5 : DIM n%% DIM(e{}) : PROC_setptr(a{}, n%%) : a.link%% = start%% : a.v% = i% * 10 : start%% = n%% : NEXT',
    'PROC_setptr(a{}, start%%)', 'WHILE a{} : PRINT a.v%; : PROC_setptr(a{}, a.link%%) : ENDWHILE : PRINT',
    'REM reverse the pointers', 'PROC_setptr(a{}, start%%) : PROC_setptr(b{}, 0)',
    'WHILE a{} : n%% = a.link%% : a.link%% = b{} : PROC_setptr(b{}, a{}) : PROC_setptr(a{}, n%%) : ENDWHILE',
    'WHILE b{} : PRINT b.v%; : PROC_setptr(b{}, b.link%%) : ENDWHILE : PRINT', 'END', setptr]);
// dlglib 1160: a nested structure's value is its offset in the parent.
add('nested-offset', ['DIM sb{l%,t%}, lb{x%,y&,sb{} = sb{},z%}', 'PRINT lb.sb{}, DIM(lb{})',
    'DIM p%% DIM(lb{}) : PROC_setptr(lb{}, p%%) : PROC_setptr(sb{}, lb{} + lb.sb{})', 'sb.t% = 9 : lb.z% = 4 : lb.sb.l% = 3',
    'PRINT lb.sb.t%, sb.l%, p%%!5, p%%!9, p%%!13', 'END', setptr]);
add('copy-into-view', ['DIM e{a%, b#}, t{} = e{}', 't.a% = 6 : t.b# = 1.5', 'DIM p%% DIM(e{}) : PROC_setptr(e{}, p%%)',
    'e{} = t{} : PRINT !p%%, e.b#', 't{} = e{} : e.a% = 1 : PRINT t.a%, e.a%', 'END', setptr]);
add('plain-ptr-assign', ['DIM e{a%, b%}, f{} = e{}', 'e.a% = 1 : e.b% = 2', 'PTR(f{}) = PTR(e{}) : PRINT f.a%, f.b%',
    'f.b% = 7 : PRINT e.b%', 'PTR(f{}) = e{} + 4 : PRINT f.a%']);
add('local-struct-view', ['DIM p%% 16 : !p%% = 11 : p%%!4 = 22', 'PROCv : PRINT !p%%, p%%!4', 'END',
    'DEF PROCv : LOCAL q{} : DIM q{a%,b%} : PTR(q{}) = p%% : PRINT q.a%, q.b% : q.b% = 33 : ENDPROC']);
add('null-view-error', [trap, 'DIM e{link%%, v%}', 'PROC_setptr(e{}, 0) : PRINT e{}', 'PRINT e.v%', 'END', setptr]);
add('dim-undimensioned', [trap, 'PROCq', 'END', 'DEF PROCq : LOCAL q{} : PRINT DIM(q{}) : ENDPROC']);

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
        try { r = await session.run(text, {filename: `struct-${c.id}.bas`}); }
        catch (error) { r = {error: {message: String(error.message ?? error)}}; }
        finally { await session.dispose(); }
        const output = normalize(Buffer.from(r.output || []).toString('latin1'));
        results.push({id: c.id, source: text, status: r.status, exitCode: r.exitCode, output,
            ...(r.error?.kind === 'basic' ? {basicError: {code: r.error.code, message: r.error.message, line: r.error.line}}
                : r.error ? {error: r.error} : {})});
    }
    writeFileSync(out(`struct-reference-crisp-${platform()}-${arch()}`), JSON.stringify({host: {platform: platform(), arch: arch()}, results}, null, 1) + '\n');
    console.log(JSON.stringify({reference: 'crisp', cases: results.length, basicErrors: results.filter(r => r.basicError).length}));
} else if (mode === 'compiled') {
    const asan = option === '--asan';
    const cc = process.env.CC || 'cc', results = [];
    const sanitize = asan ? '-fsanitize=address,undefined' : '-fsanitize=undefined';
    const directory = mkdtempSync(join(process.env.PROBE_TMP || tmpdir(), 'struct-probe-'));
    try {
        for (const c of cases) {
            const text = source(c);
            let compiled;
            try { compiled = compileSource(text, {target: 'native', filename: `struct-${c.id}.bas`}); }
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
    const name = `struct-compiled-crisp-host-${platform()}-${arch()}${asan ? '-asan' : ''}`;
    writeFileSync(out(name), JSON.stringify({host: {platform: platform(), arch: arch()}, cc, sanitize, defines, results}, null, 1) + '\n');
    console.log(JSON.stringify({name, cases: results.length, refused: results.filter(r => r.refused).length,
        basicErrors: results.filter(r => r.basicError).length, stderr: results.filter(r => r.stderr).length}));
} else if (mode === 'compare') {
    let mismatches = 0;
    const host = `${platform()}-${arch()}`;
    const reference = new Map(JSON.parse(readFileSync(out(`struct-reference-crisp-${host}`))).results.map(r => [r.id, r]));
    const comparisons = [`struct-compiled-crisp-host-${host}`, `struct-compiled-crisp-host-${host}-asan`].map(name => {
        let compiled;
        try { compiled = JSON.parse(readFileSync(out(name))); } catch { return null; }
        const rows = compiled.results.map(c => {
            const r = reference.get(c.id);
            const row = {id: c.id, reference: {output: r.output, error: r.basicError ?? r.error ?? null},
                compiled: {output: c.output, error: c.basicError ?? c.refused ?? c.stderr ?? null, exitCode: c.exitCode}};
            const errorsMatch = !r.basicError === !c.basicError && (!r.basicError ||
                (r.basicError.message === c.basicError.message && r.basicError.line === c.basicError.line &&
                 (r.basicError.code === undefined || r.basicError.code === c.basicError.code)));
            row.match = !c.refused && !c.stderr && !r.error && r.output === c.output && errorsMatch;
            if (!row.match) { mismatches++; console.error('MISMATCH', name, c.id, JSON.stringify(row)); }
            return row;
        });
        return {compiled: name, reference: `crisp-${host}`, cases: rows.length, matched: rows.filter(r => r.match).length, rows};
    }).filter(Boolean);
    writeFileSync(out('struct-comparison'), JSON.stringify({mismatches, comparisons}, null, 1) + '\n');
    console.log(JSON.stringify({mismatches, comparisons: comparisons.map(({compiled, reference, cases, matched}) =>
        ({compiled, reference, cases, matched}))}));
    if (mismatches) process.exitCode = 1;
}
