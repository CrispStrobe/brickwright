// Compare compiled @platform%, @lib$, @dir$, @usr$, @tmp$ and @cmd$ with the
// pinned console interpreter's own start-up code. The C oracle is assembled
// from verbatim, hash-checked bbccon.c line ranges (SetLoadDir and main's
// path set-up); only declarations, the program-file test and the printing
// are added here. Both executables run from the same directory with the
// same arguments and environment, next to an `oracle.bbc` file, which is
// the reference's bundled-program case (an executable with its .bbc).
// Usage: node host-values-harness.mjs BBCSDL_CHECKOUT [OUT.json]
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileSource} from '../../../src/compiler/index.mjs';

const checkout = process.argv[2];
const out = process.argv[3];
const source = readFileSync(join(checkout, 'src/bbccon.c'));
const sha256 = createHash('sha256').update(source).digest('hex');
if (sha256 !== '60d8dfe07bdff5a716f6533ac94db805afbfe950b857b3f4d4c512954283ce85')
    throw new Error('unexpected bbccon.c ' + sha256);
const lines = source.toString('latin1').split('\n');
const range = (first, last) => lines.slice(first - 1, last).join('\n');
const c = `#define _GNU_SOURCE
#include <stdlib.h>
#include <stdio.h>
#include <stdint.h>
#include <unistd.h>
#include <string.h>
#include <sys/stat.h>
#ifdef __APPLE__
#include <mach-o/dyld.h>
#endif
#define MAX_PATH 260
static char memory[0x600], szAutoRun[MAX_PATH + 1];
char *szLoadDir, *szLibrary, *szUserDir, *szTempDir, *szCmdLine;
static void *immediate, *progRAM;
static FILE *TestFile, *ProgFile;
static unsigned int platform;
${range(1663, 1685)}
static void show(const char *name, const char *value) {
	printf("%s=", name);
	for (; *value; value++) printf("%02X", (unsigned char)*value);
	printf("\\n");
}
int main (int argc, char* argv[])
{
int i ;
char *env, *p, *q ;
#ifdef __linux__
${range(1725, 1725)}
#endif
#ifdef __APPLE__
${range(1744, 1744)}
#endif
${range(1762, 1764)}
	szCmdLine = memory + 0x500 ;
	szTempDir = szCmdLine - 0x100 ;
	szUserDir = szTempDir - 0x100 ;
	szLibrary = szUserDir - 0x100 ;
	szLoadDir = szLibrary - 0x100 ;
${range(1777, 1813)}
	if (immediate == (void *) 2) { printf ("help\\n") ; return 0 ; }
${range(1827, 1853)}
	/* Lines 1855-1875 load the program; only their failure branch matters. */
	if (!(*szAutoRun && (NULL != (ProgFile = fopen (szAutoRun, "rb")))))
	    { immediate = (void *) 1 ; *szAutoRun = '\\0' ; }
	else fclose (ProgFile) ;
${range(1877, 1910)}
	printf ("platform=%X\\n", platform) ;
	show ("lib", szLibrary) ; show ("dir", szLoadDir) ; show ("usr", szUserDir) ;
	show ("tmp", szTempDir) ; show ("cmd", szCmdLine) ;
	printf ("immediate=%d\\n", (int)(intptr_t) immediate) ;
	return 0 ;
}
`;
const program = `PRINT "platform=";~@platform%
PRINT "lib=";FNhex(@lib$)
PRINT "dir=";FNhex(@dir$)
PRINT "usr=";FNhex(@usr$)
PRINT "tmp=";FNhex(@tmp$)
PRINT "cmd=";FNhex(@cmd$)
END
DEF FNhex(s$)
LOCAL h$,j%
IF LEN(s$)=0 THEN =""
FOR j%=1 TO LEN(s$):h$+=RIGHT$("0"+STR$~ASC(MID$(s$,j%,1)),2):NEXT
=h$
`;
const work = mkdtempSync(join(tmpdir(), 'crispbasic-host-values-'));
const cc = process.env.CC || (process.platform === 'darwin' ? 'cc' : 'gcc');
const cases = [];
try {
    const bundle = join(work, 'app dir', 'bin');
    mkdirSync(bundle, {recursive: true});
    writeFileSync(join(work, 'oracle.c'), c);
    execFileSync(cc, ['-O1', '-w', join(work, 'oracle.c'), '-o', join(bundle, 'oracle')]);
    writeFileSync(join(bundle, 'oracle.bbc'), Buffer.from([0]));
    writeFileSync(join(work, 'compiled.c'), compileSource(program, {filename: 'host.bas'}).c);
    execFileSync(cc, ['-std=c99', '-pedantic-errors', '-O1', join(work, 'compiled.c'), '-lm', '-o', join(bundle, 'compiled')]);
    // A symlinked directory checks that both resolve @dir$ with realpath
    // and keep the executable path as the loader reports it.
    symlinkSync(bundle, join(work, 'link'));
    const home = join(work, 'home');
    mkdirSync(home);
    const environments = [
        {name: 'TMPDIR and HOME', env: {TMPDIR: '/var/tmp/x/', HOME: home}},
        {name: 'TMP only', env: {TMP: '/scratch', HOME: home}},
        {name: 'TEMP, APPDATA', env: {TEMP: 't e m p', APPDATA: join(work, 'appdata')}},
        {name: 'no variables', env: {}}
    ];
    const argumentSets = [[], ['one'], ['a b', 'c'], ['-quit', 'x'], ['x', 'y-quitz', 'z'], ['--', '-'], ['é', '"q"']];
    for (const via of ['bundle', 'link']) for (const environment of environments) for (const args of argumentSets) {
        const directory = via === 'bundle' ? bundle : join(work, 'link');
        const run = name => spawnSync(join(directory, name), args, {cwd: work, env: environment.env, encoding: 'latin1'});
        const reference = run('oracle'), compiled = run('compiled');
        const expected = reference.stdout.split('\n').filter(line => line && !line.startsWith('immediate=')).map(line => line + '\r');
        const actual = compiled.stdout.split('\n').filter(Boolean);
        cases.push({via, environment: environment.name, args, match: reference.status === 0 && compiled.status === 0 &&
            JSON.stringify(expected) === JSON.stringify(actual), reference: reference.stdout, compiled: compiled.stdout,
            compiledStderr: compiled.stderr});
    }
    // -load and -help: the reference would not run the program; the compiled
    // program refuses @cmd$ instead of guessing.
    for (const args of [['-load', 'x'], ['-help']]) {
        const reference = spawnSync(join(bundle, 'oracle'), args, {cwd: work, env: {HOME: home}, encoding: 'latin1'});
        const compiled = spawnSync(join(bundle, 'compiled'), args, {cwd: work, env: {HOME: home}, encoding: 'latin1'});
        cases.push({via: 'bundle', environment: 'HOME', args, refusal: true,
            match: compiled.status === 1 && /@cmd\$ with a -load or -help argument/.test(compiled.stderr),
            reference: reference.stdout, compiledStderr: compiled.stderr});
    }
} finally { rmSync(work, {recursive: true, force: true}); }
const summary = {bbcconSha256: sha256, platform: process.platform, arch: process.arch,
    cases: cases.length, matches: cases.filter(entry => entry.match).length, results: cases};
if (out) writeFileSync(out, JSON.stringify(summary, null, 2) + '\n');
console.log(`${summary.matches}/${summary.cases} host-value cases match`);
for (const entry of cases.filter(entry => !entry.match)) console.log(JSON.stringify(entry));
if (summary.matches !== summary.cases) process.exitCode = 1;
