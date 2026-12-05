// SPDX-License-Identifier: BSD-3-Clause
// Replay trapped conversion errors in both rich profiles with the actual SDK.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {compileSource} from '../../src/compiler/index.mjs';

if (!process.argv[2]) throw new Error('Usage: node ownership.mjs CRISPLIB_SDK');
const sdk = resolve(process.argv[2]);
const directory = mkdtempSync(join(tmpdir(), 'crispbasic-provider-'));
const preamble = `static void *count_malloc(size_t);
static void *count_realloc(void *, size_t);
static void count_free(void *);
#define malloc count_malloc
#define realloc count_realloc
#define free count_free
#define main program_main
`;
const harness = `
#undef malloc
#undef realloc
#undef free
#undef main
static size_t live;
static void *count_malloc(size_t n) { void *p=malloc(n); if (p) ++live; return p; }
static void *count_realloc(void *old,size_t n) {
    int existed = old != NULL; void *p = realloc(old,n);
    if (p && !existed) ++live;
    else if (!p && !n && existed) --live;
    return p;
}
static void count_free(void *p) { if (p) --live; free(p); }
static void report(void) { fprintf(stderr,"live=%zu;pending=%d\\n",live,cb_pending_top!=NULL); }
int main(void) { atexit(report); return program_main(); }
`;
const owned = 'STRING$(80,"x")';
const cases = [
    [`FNclcrc16(${owned},FNside)`, 0], [`FNclcrc16(FNside,${owned})`, 1],
    [`FNclsearchmid(${owned},FNside)`, 0], [`FNclsearchmid(FNside,${owned})`, 1],
    ...[0, 1, 2, 3].map(index => {
        const args = Array.from({length: 4}, (_, i) => i === index ? owned : 'FNside');
        return [`FNclsearchstep(${args.join(',')})`, index];
    }),
    [`ASC(${owned}+STR$(FNclsearchmid(FNclcrc16(8,1),${owned})))`, 0]
];
function run(command, args, env = process.env) {
    const result = spawnSync(command, args, {encoding: 'utf8', env, timeout: 30000});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr);
    assert.equal(result.status, 0, result.stderr);
    return result;
}
try {
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        for (const [expression, sideEffects] of cases) {
            for (const count of [1, 25]) {
                const source = `1 errcount%=0:side%=0
10 FOR i%=1 TO ${count}:PROCtry:NEXT
20 PRINT ;errcount%;":";side%
30 END
40 DEF PROCtry
50 ON ERROR LOCAL errcount%=errcount%+1:IF ERR=6 AND ERL=60 THEN ENDPROC ELSE ERROR 200,"unexpected error"
60 n%=${expression}
70 ENDPROC
80 DEF FNside
90 side%=side%+1
100 =1
`;
                const {c} = compileSource(source, {allowCrispLibSearch: true, allowCrispLibCRC16: true, numericProfile});
                const anchor = 'static unsigned long cb_line;';
                assert.equal(c.split(anchor).length, 2);
                const file = join(directory, 'probe.c'), binary = join(directory, 'probe');
                writeFileSync(file, c.replace(anchor, preamble + anchor) + harness);
                run(process.env.CC || 'cc', ['-std=c99', '-pedantic-errors', '-O0', '-fno-pie', '-no-pie',
                    '-fsanitize=address,undefined', '-fno-sanitize-recover=all', '-I' + sdk, '-I' + join(sdk, 'include'),
                    file, join(sdk, 'c/core/crc16.c'), join(sdk, 'c/core/search.c'), '-lm', '-o', binary]);
                const output = run(binary, [], {...process.env, ASAN_OPTIONS: 'detect_leaks=0'});
                assert.equal(output.stdout.trim(), `${count}:${sideEffects * count}`);
                assert.equal(output.stderr.trim(), 'live=1;pending=0');
            }
            console.log(`${numericProfile} ${expression}: live=1, pending=0 after 1 and 25 caught failures`);
        }
    }
} finally {
    rmSync(directory, {recursive: true, force: true});
}
