// Behavioral *ESC probes. The reference variant reads the Escape-disable bit
// of @flags% after every marked line in a pinned interpreter. The compiled
// variant replaces that read with `WAIT 0`; its recording host substitutes the
// state last set by operation 17. Both are normalized and compared as bytes.
// Usage: node escape-probe.mjs reference wasm|native | compiled | compare
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createNativeSession, createWasmSession} from '../../../index.mjs';
import {compileSource, CompileError} from '../../../src/compiler/index.mjs';
import {buildExtendedCompiledC} from '../../../src/compiler-extended-targets.mjs';
import {runCompiledWasm} from '../../../src/compiled-wasm.mjs';

const MARK = '\u0001';
export const cases = [];
const add = (id, lines) => cases.push({id, lines});
const argumentsForms = ['', 'ON', 'OFF', 'on', 'off', 'oFf', 'O', 'OX', 'OF', 'OFFX', 'ON 1', 'O 1', 'O\t1', '0', '1',
    '00', '10', 'F', 'FF', 'G', 'x', '0x', '0x1', '0X0', '0xg', '-1', '-0', '+1', '+', '-', '\t1', '\tOFF',
    'OFF:PRINT 5', 'OFF ELSE *ESC ON', '12345678', '00000000001', 'FFFFFFFF', '1 2'];
for (const prior of ['ON', 'OFF']) {
    argumentsForms.forEach((argument, index) =>
        add(`arg-${prior}-${index}`, [`*ESC ${prior}`, MARK, `*ESC ${argument}`, MARK, 'PRINT "end"']));
    for (const [index, form] of ['esc OFF', 'Esc 1', 'ES. OFF', 'es.0', 'ESC.OFF', 'ESCOFF', 'ESC1', 'escon',
        '  ESC OFF', 'ESC   ON', 'ESC'].entries())
        add(`form-${prior}-${index}`, [`*ESC ${prior}`, MARK, `*${form}`, MARK, 'PRINT "end"']);
}
for (const value of [0, 1]) for (const prior of ['ON', 'OFF']) {
    add(`then-else-${value}-${prior}`, [`*ESC ${prior}`, `IF ${value} THEN *ESC OFF ELSE *ESC ON`, MARK, 'PRINT "end"']);
    add(`bare-else-${value}-${prior}`, [`*ESC ${prior}`, `IF ${value} ELSE *ESC OFF`, MARK, 'PRINT "end"']);
    add(`bare-else-on-${value}-${prior}`, [`*ESC ${prior}`, `IF ${value} ELSE *ESC ON`, MARK, 'PRINT "end"']);
    add(`then-${value}-${prior}`, [`*ESC ${prior}`, `IF ${value} THEN *ESC OFF`, MARK, 'PRINT "end"']);
}
add('colon-swallows', ['PRINT "a":*ESC OFF:PRINT "b"', MARK, 'PRINT "end"']);
add('colon-spaces', ['PRINT "a" :   *ESC OFF', MARK, 'PRINT "end"']);
add('leading-spaces', ['   *ESC OFF', MARK, 'PRINT "end"']);
add('multiply', ['x%=2:y%=x% *3:PRINT ;y%', 'PRINT 2 *3', MARK]);
add('comment', ['*|*ESC OFF', MARK, '*', MARK, '*  ', MARK, 'PRINT "end"']);
add('quoted', ['*ESC OFF "', MARK, '*ESC "OFF"', MARK, 'PRINT "end"']);
add('proc-state', ['*ESC OFF', 'PROCon', MARK, 'PROCoff', MARK, 'END', 'DEF PROCon', '*ESC ON', 'ENDPROC',
    'DEF PROCoff', '*ESC OFF', 'ENDPROC']);
add('loop', ['FOR i%=1 TO 3', 'IF i% AND 1 THEN *ESC OFF ELSE *ESC ON', MARK, 'NEXT']);
add('ide-sequence', ['*ESC OFF', MARK, 'F%=-1', 'PROCbox(0)', MARK, 'PROCbox(&40000000)', MARK, 'END',
    'DEF PROCbox(F%)', '*ESC OFF', 'IF F% AND &40000000 ELSE *ESC ON', 'ENDPROC']);

const source = (c, variant) => c.lines.map(line => line !== MARK ? line : variant === 'reference'
    ? 'PRINT "F";-((@flags% AND &40000000)<>0)' : 'PRINT "F";:WAIT 0:PRINT').join('\n') + '\n';
const normalize = text => text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
const out = name => new URL(`./${name}.json`, import.meta.url);
const [mode, backend] = process.argv.slice(2);

if (mode === 'reference') {
    const results = [];
    for (const c of cases) {
        const session = backend === 'native' ? createNativeSession({timeoutMs: 5000}) : createWasmSession({timeoutMs: 5000});
        let r;
        try { r = await session.run(source(c, 'reference'), {filename: `escape-${c.id}.bas`}); }
        catch (error) { r = {error: {message: String(error.message ?? error)}}; }
        finally { await session.dispose(); }
        results.push({id: c.id, source: source(c, 'reference'), status: r.status,
            output: normalize(Buffer.from(r.output || []).toString('latin1')), error: r.error});
    }
    writeFileSync(out(`reference-${backend}`), JSON.stringify(results, null, 1) + '\n');
    console.log(JSON.stringify({backend, cases: results.length, errors: results.filter(r => r.error).length}));
} else if (mode === 'compiled') {
    const cc = process.env.EMCC || 'emcc', results = new Array(cases.length);
    let next = 0;
    const worker = async () => { for (;;) { const index = next++; if (index >= cases.length) return;
        const c = cases[index], push = value => { results[index] = value; };
        const text = source(c, 'compiled');
        let compiled;
        try { compiled = compileSource(text, {target: 'wasm32-wasi', filename: `escape-${c.id}.bas`}); }
        catch (error) {
            if (!(error instanceof CompileError)) throw error;
            push({id: c.id, source: text, refused: {code: error.code, message: error.message}});
            continue;
        }
        const directory = await mkdtemp(join(process.env.PROBE_TMP || tmpdir(), 'escape-probe-'));
        try {
            await writeFile(join(directory, 'p.c'), compiled.c);
            await buildExtendedCompiledC({sourcePath: join(directory, 'p.c'), target: 'wasm32-wasi',
                output: join(directory, 'p.wasm'), cc});
            let state = 0, log = '';
            const requests = [];
            const decoder = new TextDecoder('latin1');
            const r = await runCompiledWasm(await readFile(join(directory, 'p.wasm')), {
                onStdout: bytes => { log += decoder.decode(bytes); },
                onGraphics(operation, args) {
                    requests.push([operation, Array.from(args)]);
                    if (operation === 17) state = args[0] ? 1 : 0;
                    else if (operation === 6) log += String(state);
                    else throw new Error('unexpected graphics operation ' + operation);
                    return [];
                }
            }).catch(error => ({error}));
            push({id: c.id, source: text, requests, output: normalize(log),
                ...(r.error ? {error: String(r.error.message)} : {exitCode: r.exitCode})});
        } finally { await rm(directory, {recursive: true, force: true}); }
    } };
    await Promise.all(Array.from({length: Number(process.env.PROBE_JOBS || 6)}, worker));
    writeFileSync(out('compiled'), JSON.stringify(results, null, 1) + '\n');
    console.log(JSON.stringify({cases: results.length, refused: results.filter(r => r.refused).length,
        errors: results.filter(r => r.error).length}));
} else if (mode === 'compare') {
    const compiled = JSON.parse(readFileSync(out('compiled')));
    // The restricted WASM host links no OSCLI; it is recorded but is not an oracle.
    const references = ['native'].filter(b => existsSync(out(`reference-${b}`)))
        .map(b => [b, new Map(JSON.parse(readFileSync(out(`reference-${b}`))).map(r => [r.id, r]))]);
    let mismatches = 0;
    const summary = compiled.map(c => {
        const row = {id: c.id};
        for (const [backend, map] of references) {
            const r = map.get(c.id);
            const ok = !c.refused && !c.error && !r.error && r.output === c.output;
            row[backend] = ok;
            if (!ok) { mismatches++; console.error('MISMATCH', backend, c.id, JSON.stringify(r.output), JSON.stringify(c.output), c.refused ?? c.error ?? r.error ?? ''); }
        }
        return row;
    });
    if (references.length === 2) for (const id of references[0][1].keys())
        if (references[0][1].get(id).output !== references[1][1].get(id).output) { mismatches++; console.error('REFERENCE DIVERGENCE', id); }
    writeFileSync(out('comparison'), JSON.stringify({references: references.map(([b]) => b), cases: compiled.length,
        mismatches, summary}, null, 1) + '\n');
    console.log(JSON.stringify({references: references.map(([b]) => b), cases: compiled.length, mismatches}));
    if (mismatches) process.exitCode = 1;
} else throw new Error('usage: escape-probe.mjs reference wasm|native | compiled | compare');
