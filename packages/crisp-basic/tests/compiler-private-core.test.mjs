// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {privateCases} from './compiler-private-cases.mjs';

const source = privateCases.find(fixture => fixture.id === 'scalar').source;
test('all 21 C99 targets emit PRIVATE while all compact targets retain the procedure boundary', () => {
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer')
            assert.throws(() => compileSource(source, {target: target.id}), /PROC\/FN definitions require the full C99 profile/);
        else assert.equal(compileSource(source, {target: target.id}).metadata.target, target.id);
    }
});

test('PRIVATE outside a definition has a mapped syntax diagnostic', () => {
    assert.throws(() => compileSource('10 REM header\n80 PRIVATE x%\n', {filename: 'private-boundary.bas'}), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'syntax');
        assert.equal(error.line, 2);
        assert.equal(error.basicLine, 80);
        assert.equal(error.column, 2);
        return true;
    });
});

test('PRIVATE declarations require scalar names or whole empty-parenthesis arrays', () => {
    for (const item of ['', 'a%(2)', 'a$(0)', 'a%=', 'a%+1', 'a%,', 'TIME', '?100', 's{(1)}']) {
        const source = `10 END\n40 DEF PROCtest\n60 PRIVATE ${item}\n80 ENDPROC\n`;
        assert.throws(() => compileSource(source, {filename: 'private-declaration.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.line, 3);
            assert.equal(error.basicLine, 60);
            return true;
        }, item);
    }
});

test('PRIVATE variables remain reserved and cannot become scalar assignments', () => {
    assert.throws(() => compileSource('PRIVATE=2\n'), CompileError);
    assert.throws(() => compileSource('END\nDEF PROCtest\nPRIVATEa%=2\nENDPROC\n'), CompileError);
});

test('PRIVATE of the slice target participates in the slice lifetime guard', () => {
    assert.throws(() => compileSource('s$="abc"\nLEFT$(s$,1)=FNvalue$\nEND\n' +
        'DEF FNvalue$\nPRIVATE s$\n="x"\n'), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'reentrant-slice');
        assert.equal(error.line, 2);
        return true;
    });
});

test('PRIVATE whole arrays keep the scoped SWAP boundary', () => {
    assert.throws(() => compileSource('END\nDEF PROCtest\nPRIVATE a%()\nDIM a%(0),b%(0)\nSWAP a%(),b%()\nENDPROC\n'), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'unsupported-array-swap');
        assert.equal(error.line, 5);
        return true;
    });
});

test('PRIVATE scalar string writes participate in RETURN argument-side lifetime refusal', () => {
    const source = 'a$="a"\nPROCtake(a$,FNside)\nEND\nDEF PROCtake(RETURN x$,n%)\nENDPROC\n' +
        'DEF FNside\nPRIVATE x$\n=0\n';
    assert.throws(() => compileSource(source), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'unsupported-return-string-side-effect');
        assert.equal(error.line, 2);
        return true;
    });
});

test('PRIVATE int64 compiles on binary64 and keeps the board refusal', () => {
    compileSource('END\nDEF PROCtest\nPRIVATE x%%\nENDPROC\n', {numericProfile: 'binary64'});
    assert.throws(() => compileSource('END\nDEF PROCtest\nPRIVATE x%%\nENDPROC\n', {target: 'pico'}), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'target-precision');
        return true;
    });
});

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const id of ['recursive-string', 'recursive-array', 'local-array-shadow', 'duplicate-array', 'private-return-string', 'churn',
        'duplicate-string-cached-interleaved', 'duplicate-string-caller-catch', 'duplicate-string-churn']) {
        const fixture = privateCases.find(item => item.id === id);
        test(`${numericProfile}: PRIVATE ${id} with address and undefined-behavior checks`, async t => {
            const directory = await workspace(t), input = join(directory, 'private.c'), binary = join(directory, 'private');
            await writeFile(input, compileSource(fixture.source, {numericProfile}).c);
            const compiled = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
                ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
                    '-fno-sanitize-recover=all', input, '-lm', '-o', binary], {encoding: 'utf8', timeout: 30000});
            assert.ifError(compiled.error);
            assert.equal(compiled.status, 0, compiled.stderr);
            // Process-wide private bindings intentionally retain live allocations.
            // Separate allocation-balance tests below detect churn leaks even
            // in ptrace-based environments where LeakSanitizer cannot run.
            const actual = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000,
                env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
            assert.ifError(actual.error);
            assert.equal(actual.signal, null, actual.stderr.toString());
            assert.equal(actual.status, 0, actual.stderr.toString());
            assert.deepEqual(actual.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(actual.stderr.length, 0);
        });
    }
}

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const id of ['churn', 'duplicate-string-churn']) {
        test(`${numericProfile}: repeated PRIVATE ${id} has a stable live-allocation count`, async t => {
            const directory = await workspace(t), counts = [];
            const instrumentation = `
    static long cb_test_live_allocations;
    static void *cb_test_malloc(size_t size) {
        void *result = malloc(size);
        if (result) ++cb_test_live_allocations;
        return result;
    }
    static void cb_test_free(void *pointer) {
        if (pointer) --cb_test_live_allocations;
        free(pointer);
    }
    static void cb_test_allocation_report(void) {
        fprintf(stderr, "allocations=%ld\\n", cb_test_live_allocations);
    }
    #define malloc cb_test_malloc
    #define free cb_test_free
    `;
            for (const iterations of [20, 400]) {
                const fixture = privateCases.find(item => item.id === id);
                const source = fixture.source.replace('TO 400', `TO ${iterations}`);
                let generated = compileSource(source, {numericProfile}).c;
                assert.ok(generated.includes('static unsigned long cb_line;'));
                generated = generated.replace('static unsigned long cb_line;', instrumentation + '\nstatic unsigned long cb_line;')
                    .replace('int main(void) { cb_platform_init();', 'int main(void) { atexit(cb_test_allocation_report); cb_platform_init();');
                const input = join(directory, `private-${iterations}.c`), binary = join(directory, `private-${iterations}`);
                await writeFile(input, generated);
                const compiled = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
                    ['-std=c99', '-pedantic-errors', '-O2', input, '-lm', '-o', binary], {encoding: 'utf8', timeout: 30000});
                assert.ifError(compiled.error);
                assert.equal(compiled.status, 0, compiled.stderr);
                const actual = spawnSync(binary, [], {encoding: 'utf8', timeout: 5000});
                assert.ifError(actual.error);
                assert.equal(actual.status, 0, actual.stderr);
                const match = /^allocations=(\d+)\n$/.exec(actual.stderr);
                assert.ok(match, actual.stderr);
                counts.push(Number(match[1]));
            }
            assert.ok(counts[0] > 0, 'persistent globals and private values remain owned');
            assert.equal(counts[0], counts[1], 'additional calls must not accumulate unreachable allocations');
        });
    }
}
