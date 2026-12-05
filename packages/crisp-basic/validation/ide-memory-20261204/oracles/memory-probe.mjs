// SPDX-License-Identifier: BSD-3-Clause
// Raw-memory probes for hosted memory profile 1 (W3): indirection, address-of,
// PTR(), DIM blocks and LOCAL indirection. Every case prints values that do
// not depend on where the host put the reservation: byte images, values read
// back, differences between addresses that the reference also fixes, and
// BASIC errors. `@OFFSET@` is the PAGE offset (&11300 in the console hosts).
//
// Reference: CrispBASIC's native console host built from pinned BBCSDL
// 6c302988 (.build/crispbasic-native), driven by createNativeSession. The
// compiled side uses the crisp-host profile constants
// (-DCB_MEMORY_PAGE_OFFSET=&11300 -DCB_MEMORY_MAXIMUM_RAM=&2011300).
//
// Usage: node memory-probe.mjs reference [--numeric]
//        node memory-probe.mjs compiled [--asan]
//        node memory-probe.mjs compare
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir, platform, arch} from 'node:os';
import {join} from 'node:path';
import {compileSource, CompileError} from '../../../src/compiler/index.mjs';

const defines = ['-DCB_MEMORY_PAGE_OFFSET=UINT64_C(0x11300)', '-DCB_MEMORY_MAXIMUM_RAM=UINT64_C(0x2011300)'];
export const cases = [];
const add = (id, lines) => cases.push({id, lines, compare: true});
// Declared divergences: both sides are recorded, equality is not expected.
const diverge = (id, lines) => cases.push({id, lines, compare: false});
const trap = 'ON ERROR PRINT "error ";ERR;" ";REPORT$;" at ";ERL : END';
const linuxX87 = platform() === 'linux' && arch() === 'x64';
const bytes = v => `PRINT ~!^${v}, ~!(^${v}+4), ~?(^${v}+8), ~?(^${v}+9)`;

// Variable byte images (bbeval.c loadn, bbexec.c storen).
add('variant-images', ['a = 1/3', bytes('a'), 'a = SQR 2', bytes('a'), 'a = -2.5', bytes('a'), 'a = 2^40', bytes('a'),
    'a = 0.0', bytes('a'), 'a = 7', bytes('a'), 'a = -7', bytes('a'), 'a = 1E300', bytes('a')]);
add('integer-images', ['a% = -1 : PRINT ~!^a%', 'a% = &12345678 : PRINT ?^a%, ?(^a%+1), ?(^a%+2), ?(^a%+3)',
    'b& = 200 : PRINT ?^b&', 'c%% = -2 : PRINT ~!^c%%, ~!(^c%%+4)', 'c%% = &7FFFFFFF : c%% = c%% * 4 : PRINT ~!^c%%, ~!(^c%%+4)']);
add('double-images', ['d# = 2.5 : PRINT ~!^d#, ~!(^d#+4)', 'd# = 3 : PRINT ~!^d#, ~!(^d#+4)', 'd# = 0 : PRINT ~!^d#, ~!(^d#+4)',
    'd# = -1E-300 : PRINT ~!^d#, ~!(^d#+4)', '!^d# = 5 : !(^d#+4) = 0 : PRINT d#', '!(^d#+4) = &40000000 : !^d# = 0 : PRINT d#']);
add('string-descriptor', ['a$ = "hello" : p%% = ^a$ : PRINT p%%!4, PTR(a$) - (PAGE - !340) - !p%%',
    'a$ = "" : PRINT p%%!4']);
// Writes through an image decode into the variable.
(linuxX87 ? diverge : add)('write-through', ['x% = 5 : !^x% = 1234567 : PRINT x%', '?(^x%+1) = 0 : PRINT x%', 'v = 1.5 : !^v = 9 : ?(^v+8) = 0 : ?(^v+9) = 0 : PRINT v',
    'v = 0 : !(^v+4) = &3FF80000 : !^v = 0 : ?(^v+8) = 1 : PRINT v', 'z%% = 0 : ]^z%% = -5 : PRINT z%%', 'q& = 0 : ?^q& = 255 : PRINT q&']);
// x87 writes through an unsupported intermediate representation, followed by
// raw reads, raw copies, repairs in both write orders and typed overwrites.
if (linuxX87) {
    add('x87-bytewise-repair', ['DIM a(2) : v = 0 : a(0) = 7 : a(2) = 9',
        '?(^v+8) = 1 : PRINT ~?(^v+8), ~?(^v+7)',
        'FOR i% = 0 TO 9 : ?(^a(1)+i%) = ?(^v+i%) : NEXT : PRINT ~?(^a(1)+8), a(0), a(2)',
        'seed = 1.5 : FOR i% = 9 TO 0 STEP -1 : ?(^v+i%) = ?(^seed+i%) : NEXT : PRINT v',
        'seed = -1.5 : FOR i% = 0 TO 9 : ?(^a(1)+i%) = ?(^seed+i%) : NEXT : PRINT a(1)',
        '?(^v+7) = 0 : v = 12 : ?(^a(1)+7) = 0 : a(1) = 8 : PRINT v, !^v, a(1), !^a(1), SUM(a())',
        'PROCtemp : PRINT v, !^v, ?(^v+8) : END',
        'DEF PROCtemp : LOCAL v : ?(^v+8) = 1 : ENDPROC']);
    diverge('x87-array-unnormal', ['DIM a(1) : a(0) = 7 : ?(^a(1)+8) = 1',
        'PRINT a(0), ~?(^a(1)+8)', 'PRINT a(1)', 'PRINT "after"']);
}
// Static block: @%, A%..Z% and the modelled interpreter fields.
add('static-variables', ['A% = 7 : PRINT !4, ^B% - ^A%, ^Z% - ^A%', '!8 = 42 : PRINT B%', 'C% = 4 : PRINT C%!0, C%?0',
    'FOR p%% = ^A% TO ^Z% STEP 4 : !p%% = 0 : NEXT : PRINT A%, B%, C%, Z%', '!0 = &20209 : PRINT 1/3 : @% = &90A : PRINT !0']);
add('static-fields', ['PRINT !340 = @OFFSET@, ?419, ]332 = PAGE - @OFFSET@, !356 - !340, !348 >= !340',
    'HIMEM = PAGE + &100000 : PRINT !356 - !340']);
add('dlglib-page-idiom', ['D% = &100 : PRINT D% + PAGE - !340 - (PAGE - @OFFSET@)']);
add('low-address-errors', [trap, 'PRINT ?&400']);
add('low-address-errors-word', [trap, '!&FFFF = 1']);
add('accumulator-local', ['Accs%% = ]332 : PROCt : PRINT "ok"', 'END', 'DEF PROCt : LOCAL $$Accs%% : ENDPROC']);
// Operators on a DIM block.
add('block-strings', ['DIM b%% 40 : $b%% = "abc" : PRINT $b%%, ?(b%%+3), LEN $b%%', '$$b%% = "xyz" : PRINT $$b%%, ?(b%%+3)',
    '$b%% = "" : PRINT LEN $b%%, ?b%%', '$b%% = "ab" : $b%% += "cd" : PRINT $b%%', '$$b%% = "q" : $$b%% += "rs" : PRINT $$b%%']);
add('block-zeroed', ['DIM b%% 100 : t% = 0 : FOR i% = 0 TO 100 : t% += b%%?i% : NEXT : PRINT t%']);
add('float40', ['DIM b%% 8', ...['1.5', '-2.25', '1E10', '1E-10', '0', '1/3', '-1/3', '3', '2^127', '1E38', '0.1'].map(x =>
    `|b%% = ${x} : PRINT |b%%, ~!b%%, ~?(b%%+4)`), '!b%% = 1234 : ?(b%%+4) = 0 : PRINT |b%%']);
add('float40-overflow', [trap, 'DIM b%% 8', '|b%% = 1E39']);
add('word-store-range', [trap, 'DIM b%% 8', '!b%% = -2^31 : PRINT !b%%', '!b%% = 3.7 : PRINT !b%%', '!b%% = -3.7 : PRINT !b%%', '!b%% = 2^31']);
add('byte-store-range', [trap, 'DIM b%% 8', '?b%% = 256 : PRINT ?b%%', '?b%% = -1 : PRINT ?b%%', '?b%% = 2.9 : PRINT ?b%%', '?b%% = 2^32']);
add('qword-store', [trap, 'DIM b%% 8', ']b%% = 2^62 : PRINT ]b%%', ']b%% = -1 : PRINT ]b%%, ~!b%%', ']b%% = 1.5 : PRINT ]b%%', ']b%% = -1E30 : PRINT ]b%%', '!b%% = 2^32']);
add('type-mismatch', [trap, 'DIM b%% 8', '?b%% = "x"']);
add('type-mismatch-string', [trap, 'DIM b%% 8', '$b%% = 5']);
add('ptr-numeric', [trap, 'n% = 1 : PRINT PTR(n%)']);
add('ptr-missing', [trap, 'PRINT PTR(zz$)']);
add('real-address', ['DIM b%% 8 : ?b%% = 9 : c = b%% + 0.5 : PRINT ?c', 'PRINT b%%?0.9']);
add('dim-errors', [trap, 'DIM b%% -1 : DIM c%% -1 : PRINT "ok"', 'DIM d%% -2']);
add('dim-byte-var', [trap, 'DIM b& 10']);
add('dim-space', [trap, 'HIMEM = PAGE + &10000', 'DIM b%% &20000']);
add('dim-int32', [trap, 'DIM p% 10 : PRINT "fits"']);
add('compound', ['DIM b%% 8 : ?b%% = 10 : ?b%% += 5 : ?b%% -= 1 : ?b%% *= 3 : PRINT ?b%%', '!b%% = 7 : !b%% AND= 3 : !b%% OR= 8 : PRINT !b%%',
    'b%%!4 = 100 : b%%!4 DIV= 7 : PRINT b%%!4']);
// Strings through PTR(): the libraries' and IDEs' loops.
add('ptr-lower-upper', ['PRINT FN_lower("Hello World"), FN_upper("mixed Case 123")', 'a$ = "XyZ" : b$ = FN_lower(a$) : PRINT a$, b$', 'END',
    'DEF FN_lower(a$) IF LENa$=0 THEN =""', 'LOCAL p%%', 'FOR p%% = PTR(a$) TO PTR(a$)+LENa$-1', 'IF ?p%% >= 65 IF ?p%% <= 90 ?p%% += 32', 'NEXT', '= a$',
    'DEF FN_upper(a$) IF LENa$=0 THEN =""', 'LOCAL p%%', 'FOR p%% = PTR(a$) TO PTR(a$)+LENa$-1', 'IF ?p%% >= 97 IF ?p%% <= 122 ?p%% -= 32', 'NEXT', '= a$']);
add('ptr-copy-semantics', ['a$ = "hello" : b$ = a$ : ?PTR(a$) = 72 : PRINT a$, b$', 'c$ = a$ + "" : ?(PTR(a$)+1) = 69 : PRINT a$, c$']);
add('ptr-utf8', ['a$ = "h" + CHR$&C3 + CHR$&A9 + "llo" : PRINT FN_ulen(a$), FN_upos(a$, 3)', 'END',
    'DEF FN_ulen(a$) IF a$="" THEN =0', 'LOCAL N%,p%%', 'FOR p%%=PTR(a$) TO PTR(a$)+LENa$-1', 'IF ?p%% AND &C0 EOR &80 N%+=1', 'NEXT', '= N%',
    'DEF FN_upos(a$,I%) IF I%<2 THEN =I%', 'LOCAL C%,p%%', 'FOR p%%=PTR(a$) TO PTR(a$)+LENa$-1', 'IF ?p%% AND &C0 EOR &80 C%+=1 : IF C%=I% EXIT FOR', 'NEXT', '= p%%-PTR(a$)+1']);
// Images are created when an address is first taken, so a string whose
// address was never taken occupies no heap: these three show the reference's
// interleaved heap (variables and every string) against the compiled one.
add('ptr-reuse-same-class', ['a$ = "abcd" : p%% = PTR(a$) : a$ = "wxyz" : PRINT ?p%%, PTR(a$) = p%%']);
diverge('ptr-reuse-other-class', ['a$ = "abcd" : b$ = "x" : p%% = PTR(a$) : a$ = "abcdefghij" : PRINT ?p%%, PTR(a$) = p%%']);
diverge('ptr-shrink-class', ['a$ = "abcdefghij" : b$ = "x" : p%% = PTR(a$) : a$ = "ab" : PRINT ?p%%, PTR(a$) = p%%']);
diverge('ptr-grow-at-top', ['a$ = "abcd" : p%% = PTR(a$) : a$ = "abcdefghij" : q%% = PTR(a$) : a$ = STRING$(40, "z") : PRINT q%% = PTR(a$)']);
add('ptr-element', ['DIM f$(3) : f$(1) = "XAB" + CHR$0 : PRINT !(PTR(f$(1)) + 1) AND &FFFF, ?PTR(f$(1))',
    'p%% = PTR(f$(1)) + 1 : ?p%% = 66 : PRINT f$(1)']);
// The IDEs' descriptor moves (SDLIDE 1401-1410, 1449-1456, 1744-1753; TouchIDE 492-498, 514-520).
add('descriptor-shift-down', ['DIM s$(6)', 'FOR i% = 0 TO 6 : s$(i%) = "line" + STR$ i% : NEXT', 'p%% = ^s$(1)',
    'FOR i% = 1 TO 5', 'p%%!0 = p%%!8 : p%%!4 = p%%!12', 'p%% += 8', 'NEXT', 'p%%!0 = 0 : p%%!4 = 0',
    'FOR i% = 0 TO 6 : PRINT i%; " ["; s$(i%); "]" : NEXT', 's$(3) = "new" : s$(6) = "end" : PRINT s$(2), s$(3), s$(4), s$(6)']);
add('descriptor-shift-up', ['DIM s$(6)', 'FOR i% = 0 TO 4 : s$(i%) = STRING$(i%+1, CHR$(65+i%)) : NEXT', 'p%% = ^s$(4)',
    'FOR i% = 4 TO 2 STEP -1', 'p%%!8 = p%%!0 : p%%!12 = p%%!4', 'p%% -= 8', 'NEXT', 'p%%!8 = 0 : p%%!12 = 0',
    'FOR i% = 0 TO 6 : PRINT i%; " ["; s$(i%); "]" : NEXT']);
add('descriptor-shift-n', ['DIM f$(10) : N% = 3', 'FOR i% = 0 TO 10 : f$(i%) = "L" + STR$ i% : NEXT', 'p%% = ^f$(10)',
    'FOR Y% = 10 TO 2+N% STEP -1', 'p%%!0 = p%%!(-N%*8)', 'p%%!4 = p%%!(4-N%*8)', 'p%% -= 8', 'NEXT',
    'FOR Y% = 1 TO N%', 'p%%!0 = 0 : p%%!4 = 0', 'p%% -= 8', 'NEXT', 'FOR i% = 0 TO 10 : PRINT f$(i%); " "; : NEXT : PRINT']);
add('descriptor-swap', ['DIM s$(1) : s$(0) = "first" : s$(1) = "second!" : p%% = ^s$(0)', 't%% = ]p%% : ]p%% = ](p%%+8) : ]^s$(1) = t%%',
    'PRINT s$(0), s$(1), LEN s$(0), LEN s$(1)']);
add('scalar-descriptor', ['a$ = "one" : b$ = "three" : t%% = ]^a$ : ]^a$ = ]^b$ : ]^b$ = t%% : PRINT a$, b$']);
// Arrays: element strides, descriptors, numeric images.
add('array-layout', ['DIM b&(10), m%(2,3), r(2), d#(2), q%%(2), s$(2)', 'PRINT PTR(b&()) - ^b&(0), ?PTR(b&()), !(PTR(b&())+1)',
    'PRINT ^m%(1,0) - ^m%(0,0), ^m%(0,1) - ^m%(0,0), ?PTR(m%()), !(PTR(m%())+1), !(PTR(m%())+5), PTR(m%()) - ^m%(0,0)',
    'PRINT ^r(1) - ^r(0), ^d#(1) - ^d#(0), ^q%%(1) - ^q%%(0), ^s$(1) - ^s$(0), ^b&(1) - ^b&(0)', 'PRINT (^m%(0,0)) MOD 4']);
add('array-write-through', ['DIM a%(3), r(3) : !^a%(2) = 77 : PRINT a%(2)', 'a%(1) = 9 : PRINT !(^a%(0)+4)',
    'r(1) = 2.5 : PRINT ~!(^r(0)+14), ~?(^r(0)+18)', '!^r(2) = 3 : !(^r(2)+4) = 0 : ?(^r(2)+8) = 0 : ?(^r(2)+9) = 0 : PRINT r(2)']);
add('byte-array-string', ['DIM b&(10) : b&(0) = 65 : b&(1) = 66 : b&(2) = 13 : PRINT $^b&(0), LEN$^b&(0)',
    '$^b&(0) = "XY" : PRINT b&(0), b&(1), b&(2), b&(3)', 'b&(LEN$^b&(0)) = 0 : PRINT b&(2)']);
add('address-of-indirect', ['DIM b%% 8 : PRINT ^?b%% = b%%, ^!(b%%+1) = b%%+1, ^?4 = ^A%']);
// LOCAL forms and DIM LOCAL.
add('local-indirection', ['DIM b%% 8 : ?b%% = 7 : !(b%%+4) = 99 : PROCp : PRINT ?b%%, !(b%%+4)', 'END',
    'DEF PROCp : LOCAL ?b%%, b%%!4 : PRINT ?b%%, !(b%%+4) : ?b%% = 9 : b%%!4 = 5 : PRINT ?b%%, !(b%%+4) : ENDPROC']);
add('local-string-indirection', ['DIM b%% 20 : $b%% = "keep" : PROCp : PRINT $b%%', 'END', 'DEF PROCp : LOCAL $b%% : PRINT LEN $b%% : $b%% = "temp" : ENDPROC']);
add('dim-local', ['PROCa : PROCa : PRINT "done"', 'END', 'DEF PROCa : LOCAL p%%, i%, t%', 'DIM p%% LOCAL 99',
    'FOR i% = 0 TO 99 : t% += p%%?i% : NEXT : PRINT t%; : FOR i% = 0 TO 99 : p%%?i% = 1 : NEXT : PRINT p%% < HIMEM, p%% > PAGE : ENDPROC']);
add('dim-local-errors', [trap, 'PROCb', 'END', 'DEF PROCb : DIM p%% LOCAL -2 : ENDPROC']);
add('dim-local-zero', ['PROCc : PRINT "ok"', 'END', 'DEF PROCc : FOR i% = 1 TO 2 : DIM p%% LOCAL -1 : NEXT : ENDPROC']);
add('dim-local-in-loop', [trap, 'PROCd', 'END', 'DEF PROCd : FOR i% = 1 TO 2 : DIM p%% LOCAL 7 : NEXT : ENDPROC']);
add('himem-after-dim', [trap, 'DIM b%% &1000', 'HIMEM = b%% + &1000 + 512 : PRINT "ok"', 'HIMEM = b%% + &1000 + 508']);
// Pointer comparisons used by SDLIDE 4702 classify BASIC-owned memory.
add('owned-classification', ['DIM b%% 16 : x% = 1 : PRINT b%% > PAGE, b%% < HIMEM, ^x% > PAGE, ^x% < HIMEM, PTR(a$) >= PAGE']);

// Declared divergences.
diverge('infix-qword', ['DIM b%% 16 : PRINT b%%]8']);
diverge('heap-spacing', ['DIM x%% 10 : DIM y%% 10 : PRINT y%% - x%%', 'PRINT !352 - !348']);
diverge('program-image', ['PRINT ?PAGE']);
diverge('accumulator-contents', ['PRINT ?(]332)']);
diverge('keyptr-field', ['PRINT !436']);

const source = c => c.lines.map(line => line.replaceAll('@OFFSET@', '&11300')).join('\n') + '\n';
const normalize = text => text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
const out = name => new URL(`./${name}.json`, import.meta.url);
const [mode, option] = process.argv.slice(2);

if (mode === 'reference') {
    const {createNativeSession} = await import('../../../index.mjs');
    const results = [];
    const numeric = option === '--numeric';
    const numericIds = new Set(['double-images', 'variant-images', 'write-through', 'array-write-through', 'qword-store',
        'x87-bytewise-repair', 'x87-array-unnormal']);
    for (const c of numeric ? cases.filter(row => numericIds.has(row.id)) : cases) {
        const text = source(c);
        const session = createNativeSession({timeoutMs: 10000});
        let r;
        try { r = await session.run(text, {filename: `memory-${c.id}.bas`}); }
        catch (error) { r = {error: {message: String(error.message ?? error)}}; }
        finally { await session.dispose(); }
        const output = normalize(Buffer.from(r.output || []).toString('latin1'));
        results.push({id: c.id, compare: c.compare, source: text, status: r.status, exitCode: r.exitCode, output,
            ...(r.error?.kind === 'basic' ? {basicError: {code: r.error.code, message: r.error.message, line: r.error.line}}
                : r.error ? {error: r.error} : {})});
    }
    writeFileSync(out(`reference-${numeric ? 'numeric-' : ''}crisp-${platform()}-${arch()}`), JSON.stringify({host: {platform: platform(), arch: arch()}, results}, null, 1) + '\n');
    console.log(JSON.stringify({reference: 'crisp', cases: results.length, basicErrors: results.filter(r => r.basicError).length}));
} else if (mode === 'compiled') {
    const asan = option === '--asan';
    const cc = process.env.CC || 'cc', results = [];
    const sanitize = asan ? '-fsanitize=address,undefined' : '-fsanitize=undefined';
    const directory = mkdtempSync(join(process.env.PROBE_TMP || tmpdir(), 'memory-probe-'));
    try {
        for (const c of cases) {
            const text = source(c);
            let compiled;
            try { compiled = compileSource(text, {target: 'native', filename: `memory-${c.id}.bas`}); }
            catch (error) {
                if (!(error instanceof CompileError)) throw error;
                results.push({id: c.id, compare: c.compare, source: text, refused: {code: error.code, message: error.message}});
                continue;
            }
            writeFileSync(join(directory, 'p.c'), compiled.c);
            const built = spawnSync(cc, ['-std=c99', '-pedantic-errors', '-O1', sanitize, '-fno-sanitize-recover=all',
                ...defines, join(directory, 'p.c'), '-lm', '-o', join(directory, 'p')], {encoding: 'utf8'});
            if (built.status !== 0) throw new Error(c.id + ': ' + built.stderr);
            const run = spawnSync(join(directory, 'p'), [], {timeout: 20000,
                env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
            const stderr = run.stderr.toString('latin1');
            const m = /^BASIC line (\d+): error (\d+): (.*)\n$/.exec(stderr);
            results.push({id: c.id, compare: c.compare, source: text, exitCode: run.status,
                output: normalize(run.stdout.toString('latin1')),
                ...(m ? {basicError: {code: Number(m[2]), message: m[3], line: Number(m[1])}} : stderr ? {stderr} : {})});
        }
    } finally { rmSync(directory, {recursive: true, force: true}); }
    const name = `compiled-crisp-host-${platform()}-${arch()}${asan ? '-asan' : ''}`;
    writeFileSync(out(name), JSON.stringify({host: {platform: platform(), arch: arch()}, cc, sanitize, defines, results}, null, 1) + '\n');
    console.log(JSON.stringify({name, cases: results.length, refused: results.filter(r => r.refused).length,
        basicErrors: results.filter(r => r.basicError).length, stderr: results.filter(r => r.stderr).length}));
} else if (mode === 'compare') {
    let mismatches = 0;
    const host = `${platform()}-${arch()}`;
    const reference = new Map(JSON.parse(readFileSync(out(`reference-crisp-${host}`))).results.map(r => [r.id, r]));
    const comparisons = [`compiled-crisp-host-${host}`, `compiled-crisp-host-${host}-asan`].map(name => {
        let compiled;
        try { compiled = JSON.parse(readFileSync(out(name))); } catch { return null; }
        const rows = compiled.results.map(c => {
            const r = reference.get(c.id);
            const row = {id: c.id, compare: c.compare, reference: {output: r.output, error: r.basicError ?? r.error ?? null},
                compiled: {output: c.output, error: c.basicError ?? c.refused ?? c.stderr ?? null, exitCode: c.exitCode}};
            if (c.compare) {
                const errorsMatch = !r.basicError === !c.basicError && (!r.basicError ||
                    (r.basicError.message === c.basicError.message && r.basicError.line === c.basicError.line &&
                     (r.basicError.code === undefined || r.basicError.code === c.basicError.code)));
                row.match = !c.refused && !c.stderr && !r.error && r.output === c.output && errorsMatch;
                if (!row.match) { mismatches++; console.error('MISMATCH', name, c.id, JSON.stringify(row)); }
            }
            return row;
        });
        return {compiled: name, reference: `crisp-${host}`, cases: rows.length, compared: rows.filter(r => r.compare).length,
            matched: rows.filter(r => r.match).length, rows};
    }).filter(Boolean);
    writeFileSync(out('comparison'), JSON.stringify({mismatches, comparisons}, null, 1) + '\n');
    console.log(JSON.stringify({mismatches, comparisons: comparisons.map(({compiled, reference, cases, compared, matched}) =>
        ({compiled, reference, cases, compared, matched}))}));
    if (mismatches) process.exitCode = 1;
}
