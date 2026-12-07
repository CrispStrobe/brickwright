// SPDX-License-Identifier: BSD-3-Clause
// Filesystem and settings commands (P20-C5 W5) executed by compiled native
// programs, compared byte for byte with the pinned native console
// interpreter running the same source in the same kind of temporary
// directory: console output, BASIC errors and the resulting directory tree
// (names, bytes and permission bits). Nothing outside the temporary
// directories is touched.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {chmod, lstat, mkdir, mkdtemp, readdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {createNativeSession} from '../src/native-session.mjs';
import {executable as consoleExecutable, nativeOptions, target} from './native-test-target.mjs';

const available = {skip: !existsSync(consoleExecutable) && 'native console interpreter not built (npm run build:native)', timeout: 240000};
const trap = 'ON ERROR PRINT ERR;":";REPORT$:END\n';
const cases = [
    {name: 'MKDIR, CD into it, *CD prints the directory and keeps COUNT exact',
        source: '*MKDIR sub\n*CD sub\nPRINT "at:";\n*CD\nPRINT COUNT\nOSCLI "CD .."\n*CHDIR\n'},
    {name: 'quoted names with spaces, default .bbc extension for DEL and RENAME',
        files: {'a b.bbc': 'x', 'keep': 'y', 'r.bbc': 'z'},
        source: 'OSCLI "MKDIR ""new dir"""\n*DEL "a b"\n*RENAME r q\n*MD d2\n*RD d2\nPRINT "done"\n'},
    {name: 'a trailing dot suppresses the extension; a dotted leaf keeps its name',
        files: {'plain': '1', 'x.txt': '2', 'y.bbc': '3'},
        source: '*DEL plain.\n*DELETE x.txt\n*ERASE y\nPRINT "done"\n'},
    {name: 'RENAME onto an existing name is File exists',
        files: {'a.bbc': 'a', 'b.bbc': 'b'}, source: trap + '*REN a b\nPRINT "unexpected"\n'},
    {name: 'RENAME of a missing file is File exists', source: trap + '*RENAME missing other\n'},
    {name: 'DEL of a missing file is Bad command', source: trap + '*DEL missing\n'},
    {name: 'CD to a missing directory is Bad directory', source: trap + 'OSCLI "cd ""nowhere"""\n'},
    {name: 'RMDIR of a non-empty directory is Bad command',
        files: {'full/inner': 'x'}, source: trap + '*RMDIR full\n'},
    {name: 'MKDIR of an existing directory is Bad command', source: trap + '*MKDIR d\n*MKDIR d\n'},
    {name: 'an unterminated quote is Bad string', source: trap + '*MKDIR "abc\n'},
    {name: 'a console command of 260 bytes after its leading spaces is String too long',
        source: trap + 'OSCLI "   MKDIR " + STRING$(253, "n") + CHR$13 + "x"\nPRINT "fits"\nOSCLI "MKDIR " + STRING$(254, "n")\n'},
    {name: 'a long comment command is not checked', source: 'OSCLI "  |" + STRING$(300, "n")\nPRINT "ok"\n'},
    {name: 'console abbreviations use the console table', files: {'gone.bbc': 'x'}, source: 'e$="E. gone":OSCLI e$\nm$="MDZ":OSCLI m$\nPRINT "ok"\n'},
    {name: 'a 256-byte name is Bad name', source: trap + 'OSCLI "MKDIR " + STRING$(256, "n")\n'},
    {name: 'LOCK and UNLOCK set the reference permission bits',
        files: {'f.bbc': 'f', 'g.bbc': 'g'}, source: '*LOCK f\n*UNLOCK g\nPRINT "done"\n'},
    {name: 'computed command strings reach the same commands',
        files: {'old.bbc': 'o'}, source: 'c$="MKDIR d3":OSCLI c$\nOSCLI "cd"+" d3"\nOSCLI "CD ":PRINT\nOSCLI "CD .."\nn$="old":OSCLI "rename "+n$+" new"\nPRINT "ok"\n'},
    {name: 'a comma ends an unquoted name', source: '*MKDIR one,two\nPRINT "ok"\n'},
    {name: 'settings at their defaults are no-ops; other values are Bad command',
        source: trap + '*HEX 32\n*HEX 0x20\n*FLOAT 40\n*FLOAT 050\n*LOWERCASE OFF\n*lowercase oFF\n*TV 1,2\nPRINT "defaults"\n*HEX 7\n'},
    {name: 'an unknown *FLOAT value is Bad command', source: trap + 'OSCLI "FLOAT " + STR$(41)\n'},
    {name: 'blank and comment commands do nothing', source: 'OSCLI ""\nOSCLI "   "\nOSCLI "|MKDIR x"\nOSCLI "  |x"\nPRINT "ok"\n'},
    {name: 'GET$# with BY and TO follows the reference read loop',
        source: 'f%=OPENOUT "g.dat":FOR i%=1 TO 40:BPUT#f%,ASC(MID$("ab"+CHR$0+"cd"+CHR$13+"ef"+CHR$10+"gh,ij|kl",1+(i% MOD 20),1)):NEXT:CLOSE#f%\n' +
            'f%=OPENIN "g.dat"\nREPEAT\nPRINT LEN(GET$#f%);" ";\nUNTIL EOF#f%\nPRINT\nPTR#f%=0:PRINT GET$#f% BY 7;"|";GET$#f% BY 0;"|";GET$#f% TO ASC",";"|";GET$#f% TO 13;"|"\n' +
            'PTR#f%=0:PRINT LEN(GET$#f% TO &100);" ";LEN(GET$#f% TO &8100);" ";LEN(GET$#f% TO -1);" ";EOF#f%\nPTR#f%=3:PRINT LEN(GET$#f% BY -1);" ";EOF#f%\nCLOSE#f%\n' +
            'f%=OPENIN "g.dat":b%=5:PRINT GET$#f% BY (b%+1);"|";GET$#f% TO (ASC"|"+256);"|"\nCLOSE#f%\n'},
    {name: 'a CR ends the command text', source: 'OSCLI "MKDIR one" + CHR$13 + "ignored"\nPRINT "ok"\n'},
    // P20-C5: *RUN is the console's system() in the program's directory and
    // output stream; nonzero status is Bad command. Unmatched names fall
    // back to RUN.
    {name: '*RUN shares the output stream and directory; failure is Bad command',
        files: {'in.txt': 'abc'}, source: trap + 'PRINT "before"\n*RUN echo shell; cat in.txt > out.txt\nPRINT "after"\n' +
            'OSCLI "RUN printf x"\nPRINT\n*CD\n*MKDIR d\n*CD d\n*RUN pwd > ../where.txt\n*CD ..\nOSCLI "RUN false"\n'},
    {name: 'unmatched names run as RUN', source: trap + 'OSCLI "echo fallback"\n*ES OFF\n'},
    {name: 'a final semicolon runs the command in the background', source: 'OSCLI "RUN true;"\nPRINT "ok"\n'},
    // *DIR (bbccos.c DIRCMD): header, readdir() order, ? and * wildcards,
    // padding to 20-column stops through the program's own COUNT and WIDTH.
    {name: '*DIR lists the current directory\'s .bbc files and leaves COUNT at 0',
        files: {'alpha.bbc': '', 'b.bbc': '', 'c.txt': '', 'a-name-longer-than-twenty.bbc': '', 'UPPER.BBC': ''},
        source: '*DIR\nPRINT COUNT\n*dir *\nPRINT COUNT\n'},
    {name: '*DIR of a path with *.* lists every entry, . and .. included, under WIDTH 20 as TouchIDE does',
        files: {'sub/one.bbc': '', 'sub/two.txt': '', 'sub/three': '', 'sub/inner/x': ''},
        source: 'WIDTH 20\nOSCLI "dir ""sub/*.*"""\nWIDTH 0\nPRINT "abc";\nOSCLI "DIR sub/t*"\nPRINT COUNT\n'},
    {name: '*DIR wildcards: ? matches one character, * any run, case is folded',
        files: {'ab.bbc': '', 'ac.bbc': '', 'abc.bbc': '', 'x.BBC': '', 'zz.txt': '', 'z.t': ''},
        source: 'OSCLI "DIR ?.bbc"\nOSCLI "DIR a?.bbc"\nOSCLI "DIR *c.*"\nOSCLI "DIR z*.t*"\nOSCLI "DIR *.TXT"\n'},
    {name: '*DIR wraps after column 60 and pads from a nonzero COUNT',
        files: Object.fromEntries(Array.from({length: 9}, (_, i) => [`file${i}${'x'.repeat(i * 3)}.bbc`, ''])),
        source: 'PRINT "123";\n*DIR\nPRINT "["; COUNT; "]"\n'},
    {name: '*DIR of a missing directory prints its header, then Bad command',
        source: trap + 'PRINT "x";\n*DIR nowhere/\n'},
    {name: '*DIR of a root pattern clears its first character (the reference *++p = 0)',
        source: 'OSCLI "DIR /zzzz-no-such-name"\nPRINT COUNT\n'}
];

async function prepare(directory, files = {}) {
    await rm(directory, {recursive: true, force: true});
    await mkdir(directory, {recursive: true});
    for (const [name, text] of Object.entries(files)) {
        const path = join(directory, name);
        await mkdir(join(path, '..'), {recursive: true});
        await writeFile(path, text);
    }
}
async function snapshot(directory) {
    const entries = [];
    const walk = async (path, prefix) => {
        for (const name of (await readdir(path)).sort()) {
            const full = join(path, name), info = await lstat(full), mode = (info.mode & 0o777).toString(8);
            if (info.isDirectory()) { entries.push(`${prefix}${name}/ ${mode}`); await walk(full, `${prefix}${name}/`); }
            else entries.push(`${prefix}${name} ${mode} ${(await readFile(full)).toString('hex')}`);
        }
    };
    await walk(directory, '');
    return entries;
}

test('compiled filesystem and settings commands match the native console interpreter', available, async t => {
    const root = await mkdtemp(join(tmpdir(), 'crispbasic-oscmd-native-'));
    t.after(async () => {
        // LOCK leaves read-only files; restore write access before removal.
        const unlock = async path => {
            for (const name of await readdir(path).catch(() => [])) {
                const full = join(path, name);
                await chmod(full, 0o700).catch(() => {});
                if ((await lstat(full)).isDirectory()) await unlock(full);
            }
        };
        await unlock(root);
        await rm(root, {recursive: true, force: true});
    });
    const session = createNativeSession(nativeOptions());
    t.after(() => session.dispose());
    const cc = process.env.CRISP_BASIC_C99_CC || 'gcc';
    for (const [index, fixture] of cases.entries()) {
        await t.test(fixture.name, async () => {
            const work = join(root, `case${index}`);
            await prepare(work, fixture.files);
            const reference = await session.run(fixture.source, {filename: 'os.bas', cwd: work});
            assert.equal(reference.status, 'completed', JSON.stringify(reference.error));
            const referenceTree = await snapshot(work);
            await prepare(work, fixture.files);
            const binary = join(root, `case${index}.bin`), cFile = binary + '.c';
            await writeFile(cFile, compileSource(fixture.source, {allowFileIO: true, filename: 'os.bas'}).c);
            const built = spawnSync(cc, ['-std=c99', '-pedantic-errors', '-O1', cFile, '-lm', '-o', binary], {encoding: 'utf8', timeout: 120000});
            assert.equal(built.status, 0, built.stderr);
            const run = spawnSync(binary, [], {cwd: work, encoding: 'buffer', timeout: 30000});
            assert.equal(run.status, 0, run.stderr.toString());
            assert.equal(run.stdout.toString('latin1'), Buffer.from(reference.output).toString('latin1'), 'console output');
            assert.deepEqual(await snapshot(work), referenceTree, 'directory tree');
        });
    }
});

test('commands outside the compiled subset are refused at run time by their resolved name', async t => {
    const root = await mkdtemp(join(tmpdir(), 'crispbasic-oscmd-refuse-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const cc = process.env.CRISP_BASIC_C99_CC || 'gcc';
    for (const [command, pattern] of [
        ['HEX 64', /\*HEX 64 changes/], ['FLOAT 64', /\*FLOAT 32, 64 and 80/],
        ['REFRESH', /\*REFRESH needs the graphics host/], ['TYPE x', /\*TYPE is outside/], ['QUIT', /\*QUIT ends/]]) {
        // Trapping is active: a refusal is a compiler boundary, never a BASIC error.
        const source = `ON ERROR PRINT "trapped":END\nPRINT "before"\nc$="${command}":OSCLI c$\nPRINT "after"\n`;
        const binary = join(root, 'refuse'), cFile = binary + '.c';
        await writeFile(cFile, compileSource(source, {allowFileIO: true, filename: 'r.bas'}).c);
        const built = spawnSync(cc, ['-std=c99', '-pedantic-errors', '-O1', cFile, '-lm', '-o', binary], {encoding: 'utf8', timeout: 120000});
        assert.equal(built.status, 0, built.stderr);
        const run = spawnSync(binary, [], {cwd: root, encoding: 'latin1', timeout: 30000});
        assert.equal(run.status, 1, command);
        assert.equal(run.stdout, 'before\r\n', command);
        assert.match(run.stderr, /^BASIC line 3: /, command);
        assert.match(run.stderr, pattern, command);
    }
});

test('native host values follow the reference start-up for a bundled program', async t => {
    // Independent anchors; validation/ide-oscmd-20261204 compares the same
    // values with verbatim bbccon.c start-up code.
    const root = await mkdtemp(join(tmpdir(), 'crispbasic-host-values-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const home = join(root, 'home');
    await mkdir(home);
    const source = 'PRINT ~@platform%\nPRINT @lib$\nPRINT @dir$\nPRINT @tmp$\nPRINT @usr$\nPRINT "[";@cmd$;"]"\n';
    const binary = join(root, 'prog.exe'), cFile = join(root, 'prog.c');
    await writeFile(cFile, compileSource(source, {filename: 'h.bas'}).c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c99', '-pedantic-errors', '-O1', cFile, '-lm', '-o', binary],
        {encoding: 'utf8', timeout: 120000});
    assert.equal(built.status, 0, built.stderr);
    const run = spawnSync(binary, ['a b', '-quit', 'c'], {cwd: home, env: {TMPDIR: '/var/tmp/', HOME: home}, encoding: 'latin1', timeout: 30000});
    assert.equal(run.status, 0, run.stderr);
    const [platform, lib, dir, tmp, usr, cmd] = run.stdout.split('\r\n');
    const expectedPlatform = (target.platform === 'linux' ? 1 : 2) |
        (target.architecture === 'arm' ? 0 : 0x40);
    assert.equal(parseInt(platform, 16), expectedPlatform);
    const realRoot = spawnSync('pwd', ['-P'], {cwd: root, encoding: 'utf8'}).stdout.trim();
    assert.ok(lib === `${root}/lib/` || lib === `${realRoot}/lib/`, lib);
    assert.equal(dir, `${realRoot}/`);
    assert.equal(tmp, '/var/tmp//'); // the reference appends '/' unconditionally
    assert.equal(usr, `${home}/bbcbasic/`);
    assert.equal(cmd, '[a b c]'); // the first -quit argument is removed
    assert.ok((await lstat(join(home, 'bbcbasic'))).isDirectory(), '@usr$ is created at start-up');
    const loaded = spawnSync(binary, ['-load'], {cwd: home, env: {HOME: home}, encoding: 'latin1', timeout: 30000});
    assert.equal(loaded.status, 1);
    assert.match(loaded.stderr, /@cmd\$ with a -load or -help argument/);
});
