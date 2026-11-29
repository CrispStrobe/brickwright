import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, writeFile, stat, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {preferUbuntuArchiveWithFallback, prepareUbuntuMirrorFallback} from '../scripts/prepare-ubuntu-mirror-fallback.mjs';
import {parseJobs} from '../scripts/lib/workflow-gates.mjs';

const azure = 'http://azure.archive.ubuntu.com/ubuntu/';
const archive = 'https://archive.ubuntu.com/ubuntu/';
const security = 'https://security.ubuntu.com/ubuntu/';
// Retained runner layout: actions/runner-images ubuntu24/20261012.334,
// images/ubuntu/scripts/build/configure-apt-sources.sh. The same three-host
// mirror list appears in the 2026-11-29 Ubuntu26.04 installation failure.
const mirrors = `${azure}\tpriority:1\n${archive}\tpriority:2\n${security}\tpriority:3\n`;
const preferred = `${archive}\tpriority:1\n${azure}\tpriority:2\n${security}\tpriority:3\n`;

test('ordinary CI prefers the official archive without discarding the distinct runner fallback', () => {
    const after = preferUbuntuArchiveWithFallback(mirrors);
    assert.equal(after, preferred);
    assert.equal(preferUbuntuArchiveWithFallback(after), after);
    assert.deepEqual(after.trim().split('\n').map(line => line.split('\t')[0]).sort(),
        [azure, archive, security].sort(), 'every original endpoint survives exactly once');
});

test('numeric priorities determine preference regardless of line order and retain matching metadata', () => {
    const httpsAzure = 'https://azure.archive.ubuntu.com/ubuntu';
    const before = `# Keep these fields and CRLF endings.\r\n  ${archive}\tarch:amd64 priority:11 type:deb\r\n${httpsAzure}\tpriority:2 type:deb arch:amd64`;
    const expected = `# Keep these fields and CRLF endings.\r\n  ${httpsAzure}\tarch:amd64 priority:11 type:deb\r\n${archive}\tpriority:2 type:deb arch:amd64`;
    assert.equal(preferUbuntuArchiveWithFallback(before), expected);
    assert.equal(preferUbuntuArchiveWithFallback(expected), expected);
});

test('an already preferred archive leaves all bytes unchanged', () => {
    const before = `${azure}\tpriority:40\n${security}\tpriority:50\n${archive}\tpriority:7\n`;
    assert.equal(preferUbuntuArchiveWithFallback(before), before);
});

test('ambiguous priorities, endpoint multiplicity and different mirror scopes are not reconfigured', () => {
    const cases = [
        `${azure}\tpriority:1\n${archive}\tpriority:1\n`,
        `${azure}\n${archive}\tpriority:2\n`,
        `${azure}\tpriority:1\n${archive}\n`,
        `${azure}\tpriority:first\n${archive}\tpriority:2\n`,
        `${azure}\tpriority:-1\n${archive}\tpriority:2\n`,
        `${azure}\tpriority:9007199254740993\n${archive}\tpriority:9007199254740994\n`,
        `${azure}\tpriority:1 priority:2\n${archive}\tpriority:3\n`,
        `${azure}\tpriority:1 arch:amd64\n${archive}\tpriority:2 arch:arm64\n`,
        `${azure}\tpriority:1 suite:resolute\n${archive}\tpriority:2\n`,
        `${azure}\tpriority:1\n${azure}\tpriority:2\n${archive}\tpriority:3\n`,
        `${azure}\tpriority:1\n${archive}\tpriority:2\n${archive}\tpriority:3\n`,
        `${azure}\tpriority:1\n${security}\tpriority:2\n`,
        `${archive}\tpriority:1\n${security}\tpriority:2\n`,
        `${azure}\tpriority:1\nhttp://archive.ubuntu.com/ubuntu/\tpriority:2\n`
    ];
    for (const before of cases) assert.equal(preferUbuntuArchiveWithFallback(before), before, before);
});

test('comments, unrelated repositories and lookalike hosts remain byte-identical around the known pair', () => {
    const surrounding = [
        '# http://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n',
        '\n',
        'https://azure.archive.ubuntu.com.evil.invalid/ubuntu/\tpriority:1\n',
        'https://azure.archive.ubuntu.com/ubuntu-private/\tpriority:1\n',
        'https://archive.ubuntu.com.evil.invalid/ubuntu/\tpriority:1\n',
        'https://private.invalid/path/http://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n'
    ].join('');
    assert.equal(preferUbuntuArchiveWithFallback(surrounding + mirrors), surrounding + preferred);
    assert.equal(preferUbuntuArchiveWithFallback(surrounding), surrounding);
});

test('real source files retain direct normalization, signatures, mirror indirection, permissions and idempotence', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'bw-ubuntu-fallback-'));
    try {
        const list = path.join(directory, 'sources.list');
        const sources = path.join(directory, 'ubuntu.sources');
        const mirrorList = path.join(directory, 'apt-mirrors.txt');
        const unrelated = path.join(directory, 'vendor.list');
        const directList = 'deb [arch=amd64 signed-by=/trusted/key.gpg] http://azure.archive.ubuntu.com/ubuntu resolute main\n';
        const deb822 = '# http://azure.archive.ubuntu.com/ubuntu remains a comment\nTypes: deb\nURIs: http://azure.archive.ubuntu.com/ubuntu/\nSuites: resolute resolute-updates\nComponents: main universe\nArchitectures: amd64\nSigned-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg\n\nTypes: deb\nURIs: mirror+file:/etc/apt/apt-mirrors.txt\nSuites: resolute-security\nSigned-By: /trusted/security.gpg\n';
        const vendor = 'deb https://private.invalid/ubuntu stable main\n';
        await writeFile(list, directList, {mode: 0o640});
        await writeFile(sources, deb822, {mode: 0o640});
        await writeFile(mirrorList, mirrors, {mode: 0o640});
        await writeFile(unrelated, vendor);
        const files = [list, sources, mirrorList, unrelated, path.join(directory, 'absent')];
        const modes = await Promise.all(files.slice(0, 4).map(async file => (await stat(file)).mode));
        assert.deepEqual(await prepareUbuntuMirrorFallback(files), [list, sources, mirrorList]);
        assert.equal(await readFile(list, 'utf8'), directList.replace('http://azure.archive.ubuntu.com/ubuntu', 'https://archive.ubuntu.com/ubuntu'));
        assert.equal(await readFile(sources, 'utf8'), deb822.replace('URIs: http://azure.archive.ubuntu.com/ubuntu/', 'URIs: https://archive.ubuntu.com/ubuntu/'));
        assert.equal(await readFile(mirrorList, 'utf8'), preferred);
        assert.equal(await readFile(unrelated, 'utf8'), vendor);
        assert.deepEqual(await Promise.all(files.slice(0, 4).map(async file => (await stat(file)).mode)), modes);
        assert.deepEqual(await prepareUbuntuMirrorFallback(files), []);
    } finally {await rm(directory, {recursive: true, force: true});}
});

test('ordinary Build uses the fallback entry point in all five existing preparation steps', async () => {
    const workflow = await readFile(new URL('../.github/workflows/build.yml', import.meta.url), 'utf8');
    const lines = workflow.split('\n');
    const prepared = [];
    for (const job of parseJobs(workflow).values()) {
        for (const [index, step] of job.steps.entries()) {
            if (step.name !== 'Prepare official Ubuntu package mirror') continue;
            prepared.push(job.id);
            const next = job.steps[index + 1];
            const body = lines.slice(step.line - 1, next.line - 1).join('\n');
            assert.match(body, /^        run: sudo env "PATH=\$PATH" node scripts\/prepare-ubuntu-mirror-fallback\.mjs$/m);
            assert.match(next.name, /^Install (?:Playwright|Chromium)/, 'preparation precedes the existing installation');
        }
    }
    assert.deepEqual(prepared, ['unit', 'build', 'browser', 'fpga-surface', 'arcade-numeric-authoring']);
    assert.doesNotMatch(workflow, /scripts\/prepare-playwright-apt\.mjs/);
});

test('sealed x86 and Tauri consumers keep the original entry point', async () => {
    for (const file of ['i80386-hdd-gui-actual.yml', 'tauri.yml']) {
        const workflow = await readFile(new URL(`../.github/workflows/${file}`, import.meta.url), 'utf8');
        assert.match(workflow, /scripts\/prepare-playwright-apt\.mjs/);
        assert.doesNotMatch(workflow, /scripts\/prepare-ubuntu-mirror-fallback\.mjs/);
    }
});
