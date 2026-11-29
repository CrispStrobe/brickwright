// SPDX-License-Identifier: BSD-3-Clause
// Compile the permitted pinned BBCSDL tokenizer as an independent lexical
// oracle. No generated or upstream source is committed to this repository.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const upstream = process.argv[2];
if (!upstream) throw new Error('Pass a BBCSDL Git checkout as the first argument.');
const lock = JSON.parse(readFileSync(join(root, 'upstream.lock.json'), 'utf8')).bbcSDL;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const directory = mkdtempSync(join(tmpdir(), 'crisp-lexical-oracle-'));
const fixtures = [
    {source: 'DATA café', tokens: 'dc20636166e90d'},
    {source: 'IFTRUE THENREM café', tokens: 'e7b9208cf420636166e90d'},
    {source: 'DATA one\ttwo', tokens: 'dc206f6e650974776f0d'},
    {source: 'E1=7', tokens: '45313d370d'}
];
try {
    const sources = [];
    for (const path of ['src/bbmain.c', 'include/BBC.h']) {
        const bytes = execFileSync('git', ['-C', resolve(upstream), 'show', lock.commit + ':' + path]);
        const actual = sha256(bytes);
        if (actual !== lock.files.find(file => file.path === path).sha256) throw new Error('SHA-256 mismatch: ' + path);
        sources.push({path, sha256: actual});
        writeFileSync(join(directory, path.split('/').at(-1)), bytes);
    }
    const harness = `#include <stdio.h>
#include <stdlib.h>
extern char *lexan(char *, char *, unsigned char);
unsigned char liston = 0;
int main(void) {
    char *line = NULL; size_t capacity = 0; ssize_t n;
    while ((n = getline(&line, &capacity, stdin)) >= 0) {
        if (n && line[n-1] == '\\n') --n;
        line[n] = '\\r';
        char output[32768];
        char *end = lexan(line, output, 1);
        for (char *p = output; p < end; p++) printf("%02x", (unsigned char)*p);
        puts("");
    }
    free(line); return 0;
}
`;
    writeFileSync(join(directory, 'tokenizer.c'), harness);
    const compiler = process.env.CC || 'gcc';
    // The unused BASIC error() symbol is renamed to avoid glibc's public
    // error symbol retaining unreachable interpreter sections at link time.
    const args = ['-O2', '-ffunction-sections', '-fdata-sections', '-Wl,--gc-sections',
        '-Derror=bbc_error', '-I.', 'bbmain.c', 'tokenizer.c', '-o', 'tokenizer'];
    execFileSync(compiler, args, {cwd: directory, stdio: 'pipe'});
    const output = execFileSync(join(directory, 'tokenizer'), [], {
        input: Buffer.from(fixtures.map(fixture => fixture.source).join('\n') + '\n', 'latin1')
    }).toString('ascii').trim().split('\n');
    const results = fixtures.map((fixture, index) => ({...fixture,
        actual: output[index], pass: output[index] === fixture.tokens}));
    if (results.some(result => !result.pass)) throw new Error(JSON.stringify(results));
    console.log(JSON.stringify({upstreamCommit: lock.commit, sources,
        compiler: execFileSync(compiler, ['--version']).toString().split('\n')[0], args,
        binarySha256: sha256(readFileSync(join(directory, 'tokenizer'))),
        scope: 'Independent pinned tokenizer only; not interpreter execution.', results}, null, 2));
} finally {
    rmSync(directory, {recursive: true, force: true});
}
