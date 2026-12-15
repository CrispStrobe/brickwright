// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync, spawnSync} from 'node:child_process';
import {
    chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
    realpathSync, renameSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync
} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {
    auditLinuxDeployment, compareVersions, inspectElfDependencies
} from '../../scripts/lib/native-app-elf-dependencies.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const CLI = join(REPO, 'scripts/native-app-linux-audit.mjs');
const DEP = 'libbw-native-audit-dep.so.1';
const LEAF = 'libbw-native-audit-leaf.so.1';
const PROGRAM = 'bin/demo';
const POLICY = Object.freeze({
    version: 1,
    architecture: 'x86_64',
    // This is a deliberately permissive test policy, not a deployment claim.
    glibcMax: '999.0',
    interpreter: '/lib64/ld-linux-x86-64.so.2',
    systemLibraryDirectories: Object.freeze([
        '/lib/x86_64-linux-gnu', '/usr/lib/x86_64-linux-gnu', '/lib64', '/usr/lib64'
    ])
});

const cleanEnv = extra => ({
    ...Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(?:LD_|DYLD_)/.test(name))),
    LC_ALL: 'C', LANG: 'C', ...extra
});
const command = (name, args, options = {}) => execFileSync(name, args, {
    encoding: 'utf8', timeout: 30000, maxBuffer: 2 * 1024 * 1024,
    env: cleanEnv(), ...options
});
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
let fixture;
let copyNumber = 0;

test.before(() => {
    assert.equal(process.platform, 'linux', 'the native deployment fixture requires a Linux host');
    assert.equal(process.arch, 'x64', 'the native deployment fixture requires x86-64 execution');
    assert.match(command('cc', ['--version']), /(?:gcc|GCC|cc|clang)/);
    assert.match(command('readelf', ['--version']), /GNU readelf/);
    const temporary = mkdtempSync(join(tmpdir(), 'bw-linux-deployment-'));
    fixture = {
        temporary,
        sources: join(temporary, 'authored sources'),
        delivery: join(temporary, 'reference delivery'),
        variants: join(temporary, 'variants'),
        sysroot: join(temporary, 'recipient sysroot'),
        marker: join(temporary, 'program-executed'),
        policyFile: join(temporary, 'policy.json')
    };
    for (const directory of [fixture.sources, fixture.variants]) mkdirSync(directory, {recursive: true});
    const compiling = join(temporary, 'compiler output');
    mkdirSync(join(compiling, 'bin'), {recursive: true});
    mkdirSync(join(compiling, 'lib/plugins'), {recursive: true});
    writeFileSync(join(fixture.sources, 'leaf.c'), 'int bw_fixture_leaf(void) { return 40; }\n');
    writeFileSync(join(fixture.sources, 'dep.c'),
        'extern int bw_fixture_leaf(void);\nint bw_fixture_dep(void) { return bw_fixture_leaf() + 2; }\n');
    writeFileSync(join(fixture.sources, 'main.c'), [
        '#include <stdio.h>',
        'extern int bw_fixture_dep(void);',
        'int main(void) {',
        `    FILE *marker = fopen(${JSON.stringify(fixture.marker)}, "wb");`,
        '    if (marker) { fputs("executed\\n", marker); fclose(marker); }',
        '    printf("%d\\n", bw_fixture_dep());',
        '    return 0;',
        '}', ''
    ].join('\n'));
    const leaf = (directory, version = 'BW_LEAF_1') => {
        mkdirSync(directory, {recursive: true});
        const map = join(fixture.sources, `leaf-${version}.map`);
        writeFileSync(map, `${version} { global: bw_fixture_leaf; local: *; };\n`);
        command('cc', ['-fPIC', '-shared', '-Wl,--build-id=none', `-Wl,-soname,${LEAF}`,
            `-Wl,--version-script=${map}`, join(fixture.sources, 'leaf.c'), '-o', join(directory, LEAF)]);
    };
    const dependency = (output, leafDirectory, runpath = '$ORIGIN/plugins') => {
        const map = join(fixture.sources, 'dep.map');
        writeFileSync(map, 'BW_DEP_1 { global: bw_fixture_dep; local: *; };\n');
        command('cc', ['-fPIC', '-shared', '-Wl,--build-id=none', `-Wl,-soname,${DEP}`,
            `-Wl,--version-script=${map}`, join(fixture.sources, 'dep.c'),
            '-L' + leafDirectory, '-l:' + LEAF,
            ...(runpath === null ? [] : ['-Wl,--enable-new-dtags', '-Wl,-rpath,' + runpath]),
            '-o', output]);
    };
    const program = (output, runpath, useRpath = false, extraFlags = []) => {
        command('cc', ['-fPIE', '-pie', '-Wl,--build-id=none', join(fixture.sources, 'main.c'),
            '-L' + join(compiling, 'lib'), '-l:' + DEP,
            '-Wl,-rpath-link,' + join(compiling, 'lib/plugins'),
            useRpath ? '-Wl,--disable-new-dtags' : '-Wl,--enable-new-dtags',
            '-Wl,-rpath,' + runpath, ...extraFlags, '-o', output]);
    };
    leaf(join(compiling, 'lib/plugins'));
    dependency(join(compiling, 'lib', DEP), join(compiling, 'lib/plugins'));
    program(join(compiling, PROGRAM), '$ORIGIN/../lib');
    dependency(join(fixture.variants, 'dep-no-runpath'), join(compiling, 'lib/plugins'), null);
    program(join(fixture.variants, 'pie-with-soname'), '$ORIGIN/plugins', false, ['-Wl,-soname,' + DEP]);
    program(join(fixture.variants, 'relative-relocations'), '$ORIGIN/../lib', false, ['-Wl,-z,pack-relative-relocs']);
    program(join(fixture.variants, 'renamed-loader'), '$ORIGIN/../lib', false,
        ['-Wl,--dynamic-linker=/lib64/renamed-loader']);
    for (const [name, runpath] of [
        ['sysroot-absolute', '/opt/bw-private'],
        ['sysroot-relative', 'opt/bw-private'],
        ['sysroot-token', '$ORIGIN/plugins']
    ]) dependency(join(fixture.variants, name), join(compiling, 'lib/plugins'), runpath);
    for (const [name, runpath, rpath] of [
        ['absolute', join(compiling, 'lib'), false],
        ['escape', '$ORIGIN/../../outside', false],
        ['token', '$ORIGIN/$LIB', false],
        ['rpath', '$ORIGIN/../lib', true]
    ]) program(join(fixture.variants, name), runpath, rpath);
    leaf(join(fixture.variants, 'incompatible'), 'BW_LEAF_2');
    for (const name of ['GLIBC_ABI_DT_RELR', 'GLIBC_PRIVATE']) {
        const directory = join(fixture.variants, name);
        leaf(join(directory, 'plugins'), name);
        dependency(join(directory, DEP), join(directory, 'plugins'));
    }

    // This is a supplied recipient filesystem, not the build host's loader cache.
    // Its absolute symlinks must be interpreted inside this root.
    const recipient = join(fixture.sysroot, 'usr/lib/x86_64-linux-gnu');
    mkdirSync(recipient, {recursive: true});
    mkdirSync(join(fixture.sysroot, 'lib/x86_64-linux-gnu'), {recursive: true});
    mkdirSync(join(fixture.sysroot, 'lib64'), {recursive: true});
    copyFileSync(realpathSync(command('cc', ['-print-file-name=libc.so.6']).trim()), join(recipient, 'libc.so.6'));
    copyFileSync(realpathSync(POLICY.interpreter), join(recipient, 'ld-linux-x86-64.so.2'));
    symlinkSync('/usr/lib/x86_64-linux-gnu/libc.so.6', join(fixture.sysroot, 'lib/x86_64-linux-gnu/libc.so.6'));
    symlinkSync('/usr/lib/x86_64-linux-gnu/ld-linux-x86-64.so.2', join(fixture.sysroot, 'lib64/ld-linux-x86-64.so.2'));
    writeFileSync(fixture.policyFile, JSON.stringify(POLICY));

    renameSync(compiling, fixture.delivery);
    rmSync(fixture.sources, {recursive: true});
});

test.after(() => {
    if (fixture) rmSync(fixture.temporary, {recursive: true, force: true});
});

function deliveredCopy (t) {
    const root = join(fixture.temporary, `relocated ü app ${++copyNumber}`);
    cpSync(fixture.delivery, root, {recursive: true});
    t.after(() => rmSync(root, {recursive: true, force: true}));
    return root;
}

function recipientCopy (t) {
    const root = join(fixture.temporary, `recipient copy ${++copyNumber}`);
    cpSync(fixture.sysroot, root, {recursive: true, verbatimSymlinks: true});
    t.after(() => rmSync(root, {recursive: true, force: true}));
    return root;
}

function sectionOffset (path, name) {
    const output = command('readelf', ['--wide', '--section-headers', '--', path]);
    const line = output.split('\n').find(value => value.includes(` ${name} `));
    assert.ok(line, `the independently compiled ELF has ${name}`);
    const fields = line.trim().replace(/^\[\s*\d+\]\s*/, '').split(/\s+/);
    assert.equal(fields[0], name);
    return Number.parseInt(fields[3], 16);
}

function audit (root, policy = POLICY, sysroot = fixture.sysroot) {
    return auditLinuxDeployment({root, program: PROGRAM, sysroot, policy});
}

function passed (report) {
    assert.equal(report.status, 'passed', JSON.stringify(report.diagnostics, null, 2));
    assert.deepEqual(report.diagnostics, []);
    assert.equal(report.executed, false);
}

function refused (report, reason) {
    assert.equal(report.status, 'failed', JSON.stringify(report, null, 2));
    assert.ok(report.diagnostics.length, 'a refusal identifies the unsatisfied requirement');
    assert.match(report.diagnostics.map(item => `${item.path}: ${item.message}`).join('\n'), reason);
    assert.equal(report.executed, false);
}

function execute (root) {
    const result = command(join(root, PROGRAM), [], {cwd: root, env: cleanEnv({PATH: ''})});
    assert.equal(result, '42\n');
    assert.equal(readFileSync(fixture.marker, 'utf8'), 'executed\n');
    unlinkSync(fixture.marker);
}

test('a relocated native program executes without its sources or build tools, then audits without execution', async t => {
    const root = deliveredCopy(t);
    assert.equal(existsSync(fixture.sources), false);
    execute(root);
    passed(await audit(root));
    assert.equal(existsSync(fixture.marker), false, 'audit never starts the submitted program');
});

test('metadata agrees with readelf, records complete identities, and is stable after relocation', async t => {
    const left = deliveredCopy(t), right = deliveredCopy(t);
    const first = await audit(left), second = await audit(right);
    passed(first);
    assert.deepEqual(second, first, 'the report does not bind private absolute package paths');
    assert.deepEqual(first.policy, POLICY);
    const main = first.objects.find(item => item.scope === 'package' && item.path === PROGRAM);
    assert.ok(main, 'the program is independently identified');
    assert.equal(main.mode, (statSync(join(left, PROGRAM)).mode & 0o7777).toString(8).padStart(4, '0'));
    const output = command('readelf', ['--wide', '--dynamic', '--', join(left, PROGRAM)]);
    const expected = [...output.matchAll(/\(NEEDED\).*?\[([^\]]+)\]/g)].map(match => match[1]).sort();
    assert.deepEqual([...main.needed].sort(), expected);
    assert.match(JSON.stringify(main.versionRequirements), /BW_DEP_1/);
    for (const object of first.objects.filter(item => item.scope === 'package')) {
        const bytes = readFileSync(join(left, object.path));
        assert.equal(object.sha256, hash(bytes));
        assert.equal(object.bytes, bytes.length);
    }
    const leaf = first.objects.find(item => item.scope === 'package' && item.path === `lib/plugins/${LEAF}`);
    assert.ok(leaf);
    assert.ok(leaf.versionDefinitions.includes('BW_LEAF_1'));
    assert.ok(first.dependencies.some(item => item.name === LEAF && item.to === leaf.id));
    assert.equal(first.objects.filter(item => item.scope === 'sysroot').length, 2, 'libc and the loader complete this fixture');
    const interpreter = first.objects.find(item => item.id === first.dependencies.find(edge => edge.kind === 'interpreter').to);
    assert.equal(interpreter.mode,
        (statSync(join(fixture.sysroot, interpreter.path)).mode & 0o7777).toString(8).padStart(4, '0'));
});

test('runtime dynamic metadata remains valid when optional section headers are absent', async t => {
    const root = deliveredCopy(t);
    for (const name of [PROGRAM, `lib/${DEP}`, `lib/plugins/${LEAF}`]) {
        const path = join(root, name), bytes = readFileSync(path);
        bytes.writeBigUInt64LE(0n, 40); // e_shoff
        bytes.writeUInt16LE(0, 60); // e_shnum
        bytes.writeUInt16LE(0, 62); // e_shstrndx
        writeFileSync(path, bytes);
    }
    execute(root);
    passed(await audit(root));
});

test('missing direct bundled libraries identify the unresolved SONAME', async t => {
    const root = deliveredCopy(t);
    unlinkSync(join(root, 'lib', DEP));
    refused(await audit(root), new RegExp(DEP.replaceAll('.', '\\.')));
});

test('missing transitive bundled libraries identify their importing dependency', async t => {
    const root = deliveredCopy(t);
    unlinkSync(join(root, 'lib/plugins', LEAF));
    const report = await audit(root);
    refused(report, new RegExp(LEAF.replaceAll('.', '\\.')));
    assert.ok(report.diagnostics.some(item => item.path.includes(DEP)), 'the importing library is named');
});

test('executable RUNPATH is not inherited for a library\'s transitive dependencies', async t => {
    const root = deliveredCopy(t);
    copyFileSync(join(fixture.variants, 'dep-no-runpath'), join(root, 'lib', DEP));
    renameSync(join(root, 'lib/plugins', LEAF), join(root, 'lib', LEAF));
    const execution = spawnSync(join(root, PROGRAM), [], {cwd: root, encoding: 'utf8', env: cleanEnv({PATH: ''})});
    assert.notEqual(execution.status, 0, 'the native loader independently refuses the missing direct search path');
    assert.match(execution.stderr, new RegExp(LEAF.replaceAll('.', '\\.')));
    refused(await audit(root), new RegExp(LEAF.replaceAll('.', '\\.')));
});

test('a same-SONAME replacement must define the imported ABI version', async t => {
    const root = deliveredCopy(t);
    copyFileSync(join(fixture.variants, 'incompatible', LEAF), join(root, 'lib/plugins', LEAF));
    const execution = spawnSync(join(root, PROGRAM), [], {cwd: root, encoding: 'utf8', env: cleanEnv({PATH: ''})});
    assert.notEqual(execution.status, 0);
    assert.match(execution.stderr, /BW_LEAF_1.*not found/);
    refused(await audit(root), /BW_LEAF_1/);
});

test('GLIBC ceilings compare numeric components and can accept the exact observed requirement', async t => {
    assert.ok(compareVersions('2.34', '2.9') > 0);
    assert.ok(compareVersions('10.0', '9.99') > 0);
    assert.equal(compareVersions('2.34', '2.34.0'), 0);
    const root = deliveredCopy(t), report = await audit(root);
    passed(report);
    assert.ok(compareVersions(report.glibcRequirement, '2.9') > 0);
    passed(await audit(root, {...POLICY, glibcMax: report.glibcRequirement}));
    refused(await audit(root, {...POLICY, glibcMax: '2.9'}), /GLIBC|glibc/);
});

for (const name of ['GLIBC_ABI_DT_RELR', 'GLIBC_PRIVATE']) {
    test(`a package's ${name} requirement cannot disappear from a numeric GLIBC policy`, async t => {
        const root = deliveredCopy(t);
        copyFileSync(join(fixture.variants, name, DEP), join(root, 'lib', DEP));
        copyFileSync(join(fixture.variants, name, 'plugins', LEAF), join(root, 'lib/plugins', LEAF));
        refused(await audit(root), new RegExp(name));
    });
}

for (const [variant, reason] of [
    ['absolute', /absolute|RUNPATH|relocat/i],
    ['escape', /escape|outside|RUNPATH/i],
    ['token', /token|\$LIB|RUNPATH/i],
    ['rpath', /RPATH/]
]) {
    test(`the ${variant} search-path control refuses before deployment approval`, async t => {
        const root = deliveredCopy(t);
        copyFileSync(join(fixture.variants, variant), join(root, PROGRAM));
        refused(await audit(root), reason);
    });
}

test('the architecture of every bundled library is checked', async t => {
    const root = deliveredCopy(t), path = join(root, 'lib/plugins', LEAF);
    const bytes = readFileSync(path);
    bytes.writeUInt16LE(183, 18); // EM_AARCH64, while the declared target is EM_X86_64.
    writeFileSync(path, bytes);
    const report = await audit(root);
    refused(report, /architecture|x86|machine|ELF/i);
    assert.ok(report.diagnostics.some(item => `${item.path}: ${item.message}`.includes(LEAF)),
        'the rejected library is named as well as its importing object');
});

test('a truncated ELF cannot stand in for the selected executable', async t => {
    const root = deliveredCopy(t), path = join(root, PROGRAM);
    writeFileSync(path, readFileSync(path).subarray(0, 8));
    refused(await audit(root), /ELF|truncat|header/i);
});

test('the selected program requires owner-execute permission even if another execute bit remains', async t => {
    const root = deliveredCopy(t);
    for (const mode of [0o644, 0o645]) {
        chmodSync(join(root, PROGRAM), mode);
        const report = await audit(root);
        refused(report, /owner.*execut|execut.*owner/i);
        assert.ok(report.diagnostics.some(item => item.path.includes(PROGRAM)));
    }
});

test('the supplied interpreter requires owner-execute permission on its actual recipient file', async t => {
    const root = deliveredCopy(t), recipient = recipientCopy(t);
    // Chmod the regular copied file; the policy path is an absolute symlink
    // interpreted inside the recipient by the auditor, not by the host kernel.
    const loader = join(recipient, 'usr/lib/x86_64-linux-gnu/ld-linux-x86-64.so.2');
    for (const mode of [0o644, 0o645]) {
        chmodSync(loader, mode);
        refused(await audit(root, POLICY, recipient), /owner.*execut|execut.*owner/i);
    }
});

test('a renamed interpreter cannot admit a second file with its real loader SONAME', async t => {
    const root = deliveredCopy(t), recipient = recipientCopy(t);
    copyFileSync(join(fixture.variants, 'renamed-loader'), join(root, PROGRAM));
    copyFileSync(join(recipient, 'usr/lib/x86_64-linux-gnu/ld-linux-x86-64.so.2'),
        join(recipient, 'lib64/renamed-loader'));
    const policy = {...POLICY, interpreter: '/lib64/renamed-loader'};
    const headers = command('readelf', ['--wide', '--program-headers', '--', join(root, PROGRAM)]);
    assert.match(headers, /Requesting program interpreter: \/lib64\/renamed-loader/);
    const report = await audit(root, policy, recipient);
    refused(report, /ld-linux-x86-64\.so\.2/);
    assert.ok(report.diagnostics.some(item => item.code === 'ambiguous-dependency'));
});

test('an entry program declaring DT_SONAME is explicitly outside the admitted program layout', async t => {
    const root = deliveredCopy(t);
    copyFileSync(join(fixture.variants, 'pie-with-soname'), join(root, PROGRAM));
    const report = await audit(root);
    refused(report, /SONAME/);
    assert.ok(report.diagnostics.some(item => item.path.includes(PROGRAM)));
});

test('a PIE with the requested SONAME cannot substitute for a shared library', async t => {
    const root = deliveredCopy(t), path = join(root, 'lib', DEP);
    copyFileSync(join(fixture.variants, 'pie-with-soname'), path);
    const metadata = command('readelf', ['--wide', '--dynamic', '--', path]);
    assert.match(metadata, /\(FLAGS_1\).*\bPIE\b/);
    assert.ok(metadata.includes(`Library soname: [${DEP}]`));
    refused(await audit(root), /position-independent executable|PIE|shared library/i);
});

for (const table of ['requirement', 'definition']) {
    test(`a malformed ELF version ${table} name hash is refused`, async t => {
        const root = deliveredCopy(t);
        const path = join(root, table === 'requirement' ? PROGRAM : `lib/plugins/${LEAF}`);
        const bytes = readFileSync(path);
        let hashOffset;
        if (table === 'requirement') {
            const offset = sectionOffset(path, '.gnu.version_r');
            hashOffset = offset + bytes.readUInt32LE(offset + 8); // vn_aux -> vna_hash
        } else {
            const offset = sectionOffset(path, '.gnu.version_d');
            const next = bytes.readUInt32LE(offset + 16);
            assert.ok(next, 'the real leaf library has a definition after its base SONAME');
            hashOffset = offset + next + 8; // BW_LEAF_1's vd_hash
        }
        bytes.writeUInt32LE((bytes.readUInt32LE(hashOffset) ^ 1) >>> 0, hashOffset);
        writeFileSync(path, bytes);
        refused(await audit(root), /version.*hash|hash.*version/i);
    });
}

test('GNU packed relative relocations require the actual libc capability and GLIBC 2.36 policy', async t => {
    const root = deliveredCopy(t), path = join(root, PROGRAM);
    copyFileSync(join(fixture.variants, 'relative-relocations'), path);
    const dynamic = command('readelf', ['--wide', '--dynamic', '--', path]);
    assert.match(dynamic, /\(RELR\)/);
    const versions = command('readelf', ['--wide', '--version-info', '--', path]);
    assert.match(versions, /File: libc\.so\.6[\s\S]*Name: GLIBC_ABI_DT_RELR/);
    execute(root);
    const report = await audit(root, {...POLICY, glibcMax: '2.36'});
    passed(report);
    assert.equal(report.glibcRequirement, '2.36');
    refused(await audit(root, {...POLICY, glibcMax: '2.35'}), /GLIBC_2\.36|2\.36.*policy/);
});

test('a sysroot library resolves its canonical absolute RUNPATH inside the supplied recipient root', async t => {
    const root = deliveredCopy(t), recipient = recipientCopy(t);
    unlinkSync(join(root, 'lib', DEP));
    copyFileSync(join(fixture.variants, 'sysroot-absolute'), join(recipient, 'usr/lib/x86_64-linux-gnu', DEP));
    mkdirSync(join(recipient, 'opt/bw-private'), {recursive: true});
    copyFileSync(join(root, 'lib/plugins', LEAF), join(recipient, 'opt/bw-private', LEAF));
    const report = await audit(root, POLICY, recipient);
    passed(report);
    const leaf = report.objects.find(item => item.scope === 'sysroot' && item.path === `opt/bw-private/${LEAF}`);
    assert.ok(leaf, 'the library comes from the explicit recipient RUNPATH, outside its default directories');
    assert.ok(report.dependencies.some(item => item.name === LEAF && item.to === leaf.id));
});

for (const variant of ['sysroot-relative', 'sysroot-token']) {
    test(`a ${variant} RUNPATH remains outside the admitted sysroot search policy`, async t => {
        const root = deliveredCopy(t), recipient = recipientCopy(t);
        unlinkSync(join(root, 'lib', DEP));
        copyFileSync(join(fixture.variants, variant), join(recipient, 'usr/lib/x86_64-linux-gnu', DEP));
        mkdirSync(join(recipient, 'opt/bw-private'), {recursive: true});
        copyFileSync(join(root, 'lib/plugins', LEAF), join(recipient, 'opt/bw-private', LEAF));
        const report = await audit(root, POLICY, recipient);
        refused(report, /RUNPATH.*(?:absolute|token|relative|canonical)|(?:absolute|token|relative|canonical).*RUNPATH/i);
        assert.ok(report.diagnostics.some(item => item.path.includes(DEP)));
    });
}

test('an explicit empty recipient sysroot never falls back to build-host libraries', async t => {
    const root = deliveredCopy(t), empty = join(root, 'empty-sysroot');
    mkdirSync(empty);
    refused(await audit(root, POLICY, empty), /libc|ld-linux|interpreter|loader/i);
});

test('the direct parser reads the same needed libraries as the independently inspected ELF', t => {
    const root = deliveredCopy(t), path = join(root, PROGRAM);
    const inspected = inspectElfDependencies(readFileSync(path), {executable: true});
    const output = command('readelf', ['--wide', '--dynamic', '--', path]);
    const expected = [...output.matchAll(/\(NEEDED\).*?\[([^\]]+)\]/g)].map(match => match[1]).sort();
    assert.deepEqual([...inspected.needed].sort(), expected);
});

test('CLI needs only Node, publishes matching JSON, and preserves an existing destination', t => {
    const root = deliveredCopy(t), output = join(root, 'audit.json');
    const args = [CLI, '--root', root, '--program', PROGRAM, '--sysroot', fixture.sysroot,
        '--policy', fixture.policyFile, '--out', output];
    const first = spawnSync(process.execPath, args, {encoding: 'utf8', timeout: 30000, env: cleanEnv({PATH: ''})});
    assert.equal(first.status, 0, first.stderr + first.stdout);
    const report = JSON.parse(first.stdout);
    passed(report);
    assert.deepEqual(JSON.parse(readFileSync(output, 'utf8')), report);
    assert.equal(existsSync(fixture.marker), false, 'CLI audit did not execute its input');
    const original = readFileSync(output);
    const repeated = spawnSync(process.execPath, args, {encoding: 'utf8', timeout: 30000, env: cleanEnv({PATH: ''})});
    assert.equal(repeated.status, 2, repeated.stderr + repeated.stdout);
    assert.match(repeated.stderr + repeated.stdout, /exist|overwrite|destination/i);
    assert.deepEqual(readFileSync(output), original);
});

test('CLI returns a failed JSON report and status 2 for an unmet deployment policy', t => {
    const root = deliveredCopy(t);
    unlinkSync(join(root, 'lib/plugins', LEAF));
    const result = spawnSync(process.execPath, [CLI, '--root', root, '--program', PROGRAM,
        '--sysroot', fixture.sysroot, '--policy', fixture.policyFile], {
        encoding: 'utf8', timeout: 30000, env: cleanEnv({PATH: ''})
    });
    assert.equal(result.status, 2, result.stderr + result.stdout);
    refused(JSON.parse(result.stdout), new RegExp(LEAF.replaceAll('.', '\\.')));
});
