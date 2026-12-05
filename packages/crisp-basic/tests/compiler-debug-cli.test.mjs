// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {mkdtemp, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const cli = fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url));
const isWindows = process.platform === 'win32';

function run(args, cwd, timeout = 30000) {
    return spawnSync(process.execPath, [cli, 'debug', ...args], {cwd, encoding: 'utf8', timeout});
}

test('debug CLI --help prints usage and interactive commands', () => {
    const result = run(['--help'], process.cwd());
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Usage: crispbasic debug program\.bas/);
    assert.match(result.stdout, /--commands LIST/);
    assert.match(result.stdout, /--line-kind KIND/);
    assert.match(result.stdout, /physical \(default\) or basic/);
});

test('debug CLI runs scripted breakpoints, stepping, variable inspection, and clean exit as JSON', {skip: isWindows}, async t => {
    const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const source = [
        'total% = 0',
        'label$ = "dbg"',
        'FOR i% = 1 TO 3',
        '  PROCadd(i%)',
        'NEXT',
        'PRINT ;label$;":";total%',
        'END',
        'DEF PROCadd(n%)',
        '  total% += n%',
        'ENDPROC'
    ].join('\n') + '\n';
    await writeFile(join(dir, 'demo.bas'), source);

    const result = run([
        'demo.bas',
        '--break', '4',
        '--commands', 'continue; vars; step; out; clear; continue',
        '--json'
    ], dir);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'completed');
    assert.equal(receipt.breakpointLineKind, 'physical');
    assert.equal(receipt.exitCode, 0);
    assert.equal(receipt.stdout, 'dbg:6\r\n');
    assert.equal(receipt.stops[0].line, 1);
    assert.equal(receipt.stops[1].reason, 'breakpoint');
    assert.equal(receipt.stops[1].line, 4);
    assert.equal(receipt.stops[2].line, 9);
    assert.equal(receipt.stops[2].depth, 1);
    assert.equal(receipt.stops[3].depth, 0);
    assert.equal(receipt.snapshots.length, 1);
    const vars = Object.fromEntries(receipt.snapshots[0].variables.map(v => [v.name, v.value]));
    assert.equal(vars['total%'], '0');
    assert.equal(vars['label$'], 'dbg');
    assert.equal(vars['i%'], '1');
});

test('debug CLI distinguishes BASIC breakpoints from physical rows and keeps the physical default',
    {skip: isWindows}, async t => {
        const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-line-kind-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        await writeFile(join(dir, 'numbered.bas'),
            '10 total%=1\n\n200 total%+=2\n300 PRINT ;total%\n400 END\n');
        const fixtures = [
            {args: ['--break', '3'], kind: 'physical', stops: [1, 3]},
            {args: ['--line-kind', 'physical', '--break', '3'], kind: 'physical', stops: [1, 3]},
            {args: ['--line-kind', 'basic', '--break', '200'], kind: 'basic', stops: [1, 3]},
            {args: ['--break', '200'], kind: 'physical', stops: [1]}
        ];
        for (const fixture of fixtures) {
            const result = run(['numbered.bas', ...fixture.args,
                '--commands', 'continue; vars; clear; continue', '--json'], dir);
            assert.equal(result.status, 0, result.stderr || result.stdout);
            const receipt = JSON.parse(result.stdout);
            assert.equal(receipt.status, 'completed');
            assert.equal(receipt.breakpointLineKind, fixture.kind);
            assert.equal(receipt.stdout, '3\r\n');
            assert.deepEqual(receipt.stops.map(stop => stop.line), fixture.stops);
            if (fixture.stops.length > 1) {
                assert.equal(receipt.stops[1].reason, 'breakpoint');
                assert.equal(receipt.stops[1].basicLine, 200);
                assert.equal(receipt.snapshots[0].variables.find(v => v.name === 'total%').value, '1');
            } else assert.deepEqual(receipt.snapshots, []);
        }
    });

test('debug CLI adds and clears BASIC breakpoints and maps listing markers through numbered blank lines',
    {skip: isWindows}, async t => {
        const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-basic-list-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        await writeFile(join(dir, 'numbered.bas'),
            '10 total%=1\n\n200 total%+=2\n300 PRINT ;total%\n400 END\n');
        const result = run(['numbered.bas', '--line-kind', 'basic', '--break', '200',
            '--commands', 'list;continue;list;break 300;clear 200;list;continue;clear;continue'], dir);
        assert.equal(result.status, 0, result.stderr || result.stdout);
        assert.match(result.stdout, /^  \* +3 \| 200 total%\+=2$/m);
        assert.match(result.stdout, /^->\* +3 \| 200 total%\+=2$/m);
        assert.match(result.stdout, /^-> +3 \| 200 total%\+=2$/m);
        assert.match(result.stdout, /^  \* +4 \| 300 PRINT ;total%$/m);
        assert.match(result.stdout, /Breakpoint set at BASIC line 300/);
        assert.match(result.stdout, /Stopped \(breakpoint\) at BASIC line 200 \(physical line 3, depth 0\)/);
        assert.match(result.stdout, /Stopped \(breakpoint\) at BASIC line 300 \(physical line 4, depth 0\)/);
        assert.equal((result.stdout.match(/Stopped \(breakpoint\)/g) || []).length, 2);
        assert.match(result.stdout, /BASIC breakpoints updated/);
        assert.match(result.stdout, /--- Program Output ---\n3\r\n/);
    });

test('debug CLI BASIC mode accepts auto-numbered source and the highest supported BASIC line',
    {skip: isWindows}, async t => {
        const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-basic-range-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        const fixtures = [
            {source: 'REM auto numbers\n\nx%=4\nPRINT ;x%\nEND\n', basicLine: 4, physicalLine: 4},
            {source: '1 x%=4\n65279 PRINT ;x%\n', basicLine: 65279, physicalLine: 2}
        ];
        for (const fixture of fixtures) {
            await writeFile(join(dir, 'range.bas'), fixture.source);
            const result = run(['range.bas', '--line-kind', 'basic', '--break', String(fixture.basicLine),
                '--commands', 'continue;clear;continue', '--json'], dir);
            assert.equal(result.status, 0, result.stderr || result.stdout);
            const receipt = JSON.parse(result.stdout);
            assert.equal(receipt.breakpointLineKind, 'basic');
            assert.equal(receipt.stdout, '4\r\n');
            assert.equal(receipt.stops.length, 2);
            assert.equal(receipt.stops[1].reason, 'breakpoint');
            assert.equal(receipt.stops[1].basicLine, fixture.basicLine);
            assert.equal(receipt.stops[1].line, fixture.physicalLine);
        }
    });

test('debug CLI rejects invalid line kinds and BASIC breakpoint ranges before opening the source',
    {skip: isWindows}, () => {
        const fixtures = [
            ['--line-kind', 'Basic'], ['--line-kind', ''],
            ['--line-kind', 'basic', '--break', '0'],
            ['--line-kind', 'basic', '--break', '65280'],
            ['--line-kind', 'basic', '--break', '1e2'],
            ['--line-kind', 'basic', '--commands', 'break 65280;continue'],
            ['--line-kind', 'basic', '--commands', 'clear 65280;continue'],
            ['--line-kind', 'basic', '--commands', 'break 0;continue']
        ];
        for (const args of fixtures) {
            const result = run(['missing-source.bas', ...args, '--json'], process.cwd());
            assert.equal(result.status, 1, result.stdout || result.stderr);
            const receipt = JSON.parse(result.stdout);
            assert.equal(receipt.status, 'error');
            assert.match(receipt.error.message, /line-kind|break|line number/i);
            assert.doesNotMatch(receipt.error.message, /ENOENT/);
            if (args.includes('--commands')) assert.equal(receipt.error.code, 'debug-command');
        }
    });

test('debug CLI keeps an interactive BASIC-line session usable after an invalid breakpoint command',
    {skip: isWindows}, async t => {
        const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-basic-interactive-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        await writeFile(join(dir, 'numbered.bas'), '10 x%=1\n200 x%+=2\n300 PRINT ;x%\n400 END\n');
        const result = spawnSync(process.execPath,
            [cli, 'debug', 'numbered.bas', '--line-kind', 'basic', '--json'], {
                cwd: dir, encoding: 'utf8', timeout: 30000,
                input: 'break 65280\nclear 0\nbreak 200\ncontinue\nclear\ncontinue\n'
            });
        assert.equal(result.status, 0, result.stderr || result.stdout);
        assert.match(result.stderr, /BASIC breakpoint line must be an integer from 1 to 65279/);
        const receipt = JSON.parse(result.stdout);
        assert.equal(receipt.status, 'completed');
        assert.equal(receipt.breakpointLineKind, 'basic');
        assert.equal(receipt.stdout, '3\r\n');
        assert.deepEqual(receipt.stops.map(stop => stop.basicLine), [10, 200]);
    });

test('debug CLI keeps a paused interactive session after breakpoint and watch capacity errors',
    {skip: isWindows}, async t => {
        const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-capacity-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        await writeFile(join(dir, 'limits.bas'),
            '10 total%=1\n20 total%+=2\n30 extra%=4\n40 PRINT ;total%+extra%\n50 END\n');
        const commands = [
            'break 20', ...Array.from({length: 63}, (_, i) => `break ${1000 + i}`),
            'break 20', 'break 30',
            'watch total%', ...Array.from({length: 63}, (_, i) => `watch w${i}`),
            'watch total%', 'watch extra%', 'continue',
            'clear 1000', 'break 40', 'unwatch w0', 'watch extra%', 'continue',
            'clear', 'unwatch', 'continue'
        ];
        const result = spawnSync(process.execPath,
            [cli, 'debug', 'limits.bas', '--line-kind', 'basic', '--json'], {
                cwd: dir, encoding: 'utf8', timeout: 30000, input: commands.join('\n') + '\n'
            });
        assert.equal(result.status, 0, result.stderr || result.stdout);
        assert.deepEqual(result.stderr.trim().split('\n'), [
            'at most 64 breakpoints are supported', 'At most 64 variable watches are supported'
        ]);
        const receipt = JSON.parse(result.stdout);
        assert.equal(receipt.status, 'completed');
        assert.equal(receipt.stdout, '7\r\n');
        assert.deepEqual(receipt.stops.map(stop => stop.basicLine), [10, 20, 40]);
        const [before, after] = receipt.watches.map(entry => entry.values);
        assert.equal(Object.keys(before).length, 64);
        assert.equal(before['total%'].value, '1');
        assert.ok(Object.hasOwn(before, 'w0'));
        assert.ok(!Object.hasOwn(before, 'extra%'));
        assert.equal(Object.keys(after).length, 64);
        assert.ok(!Object.hasOwn(after, 'w0'));
        assert.equal(after['extra%'].value, '4');
    });

test('debug CLI stops a script at its first breakpoint or watch capacity error',
    {skip: isWindows}, async t => {
        const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-script-capacity-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        await writeFile(join(dir, 'script.bas'), 'PRINT "unreached"\n');
        for (const [prefix, expected] of [['break ', /64 breakpoints/], ['watch w', /64 variable watches/]]) {
            const commands = Array.from({length: 65}, (_, i) => prefix + (i + 1)).concat('continue');
            const result = run(['script.bas', '--commands', commands.join(';'), '--json'], dir);
            assert.equal(result.status, 1, result.stderr || result.stdout);
            const receipt = JSON.parse(result.stdout);
            assert.equal(receipt.status, 'error');
            assert.match(receipt.error.message, expected);
        }
    });

test('debug CLI supports watch, unwatch, print, and where commands', {skip: isWindows}, async t => {
    const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-watch-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    await writeFile(join(dir, 'sum.bas'), 'a% = 10\na% += 5\nPRINT ;a%\nEND\n');
    const result = run([
        'sum.bas',
        '--commands', 'watch a%; step; print a%; where; step; unwatch a%; continue',
        '--json'
    ], dir);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'completed');
    assert.equal(receipt.stdout, '15\r\n');
    assert.equal(receipt.watches.length, 2);
    assert.equal(receipt.watches[0].values['a%'].value, '10');
    assert.equal(receipt.watches[1].values['a%'].value, '15');
    assert.equal(receipt.snapshots.length, 1);
    assert.equal(receipt.snapshots[0].query, 'a%');
    assert.equal(receipt.snapshots[0].variable.value, '10');
});

test('debug CLI supports clean mid-session quit termination', {skip: isWindows}, async t => {
    const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-quit-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    await writeFile(join(dir, 'loop.bas'), 'x% = 1\nPRINT ;x%\nEND\n');
    const result = run(['loop.bas', '--commands', 'quit', '--json'], dir);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'terminated');
    assert.equal(receipt.stdout, '');
});

test('debug CLI reports a BASIC runtime failure to scripts and the calling shell', {skip: isWindows}, async t => {
    const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-error-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    await writeFile(join(dir, 'error.bas'), 'ERROR 42, "expected failure"\nEND\n');
    const result = run(['error.bas', '--commands', 'continue', '--json'], dir);
    assert.equal(result.status, 1, result.stderr || result.stdout);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'error');
    assert.equal(receipt.exitCode, 1);
    assert.match(receipt.stderr, /error 42: expected failure/);
});

test('debug CLI timeout closes an idle interactive prompt without another input byte',
    {skip: isWindows, timeout: 10000}, async t => {
        const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-idle-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        await writeFile(join(dir, 'idle.bas'), 'a%=1\nEND\n');
        const child = spawn(process.execPath, [cli, 'debug', 'idle.bas', '--timeout', '2000'],
            {cwd: dir, stdio: ['pipe', 'pipe', 'pipe']});
        t.after(() => { child.kill('SIGKILL'); child.stdin.destroy(); });
        let stdout = '', stderr = '';
        child.stdout.on('data', chunk => { stdout += chunk; });
        child.stderr.on('data', chunk => { stderr += chunk; });
        // Keep stdin open: timeout must release readline itself, not depend on EOF.
        const code = await new Promise((resolve, reject) => {
            child.once('error', reject);
            child.once('close', resolve);
        });
        assert.equal(code, 1, stdout + stderr);
        assert.match(stdout, /Stopped \(entry\)/);
        assert.match(stdout, /\(cbdbg\)/);
        assert.match(stderr, /timed out after 2000 ms/);
    });

test('debug CLI refuses mistyped and malformed scripts before opening the source', {skip: isWindows}, () => {
    for (const commands of ['continuu;continue', 'break zero;continue', 'continue unexpected', 'watch']) {
        const result = run(['missing-source.bas', '--commands', commands, '--json'], process.cwd());
        assert.equal(result.status, 1, result.stdout || result.stderr);
        const receipt = JSON.parse(result.stdout);
        assert.equal(receipt.status, 'error');
        assert.equal(receipt.error.code, 'debug-command');
        assert.doesNotMatch(receipt.error.message, /ENOENT/);
    }
});

test('debug CLI treats interactive EOF as a clean quit', {skip: isWindows}, async t => {
    const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-eof-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    await writeFile(join(dir, 'eof.bas'), 'PRINT "must not execute"\nEND\n');
    const result = run(['eof.bas', '--json'], dir);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'terminated');
    assert.equal(receipt.stdout, '');
});

test('debug CLI accepts successful empty and comment-only programs without an entry stop', {skip: isWindows}, async t => {
    const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-empty-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    for (const [filename, source] of [['empty.bas', ''], ['remark.bas', 'REM no executable statements\n']]) {
        await writeFile(join(dir, filename), source);
        const result = run([filename, '--commands', 'continue', '--json'], dir);
        assert.equal(result.status, 0, result.stderr || result.stdout);
        const receipt = JSON.parse(result.stdout);
        assert.equal(receipt.status, 'completed');
        assert.equal(receipt.exitCode, 0);
        assert.deepEqual(receipt.stops, []);
        assert.equal(receipt.stdout, '');
        assert.equal(receipt.stderr, '');
    }
});

test('debug CLI reaps and removes its owned build on SIGINT and SIGTERM',
    {skip: isWindows, timeout: 15000}, async t => {
        for (const [signal, expectedCode] of [['SIGINT', 130], ['SIGTERM', 143]]) {
            const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-signal-'));
            t.after(() => rm(dir, {recursive: true, force: true}));
            await writeFile(join(dir, 'signal.bas'), 'REPEAT\nUNTIL FALSE\nEND\n');
            const child = spawn(process.execPath,
                [cli, 'debug', 'signal.bas', '--commands', 'continue', '--timeout', '10000'], {
                    cwd: dir, stdio: ['pipe', 'pipe', 'pipe'], env: {...process.env, TMPDIR: dir}
                });
            t.after(() => { child.kill('SIGKILL'); child.stdin.destroy(); });
            let stdout = '', stderr = '', interrupted = false;
            child.stdout.on('data', chunk => {
                stdout += chunk;
                if (!interrupted && stdout.includes('Stopped (entry)')) {
                    interrupted = true;
                    child.kill(signal);
                }
            });
            child.stderr.on('data', chunk => { stderr += chunk; });
            const code = await new Promise((resolve, reject) => {
                child.once('error', reject);
                child.once('close', resolve);
            });
            assert.ok(interrupted, stdout + stderr);
            assert.equal(code, expectedCode, stdout + stderr);
            assert.match(stdout, /Exited \(code=.*terminated/);
            assert.deepEqual(await readdir(dir), ['signal.bas']);
        }
    });

test('debug CLI bounds cumulative scalar transcripts independently of per-event limits',
    {skip: isWindows, timeout: 60000}, async t => {
        const dir = await mkdtemp(join(tmpdir(), 'crisp-debug-cli-transcript-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        await writeFile(join(dir, 'snapshot.bas'),
            's$=STRING$(65535,"x")\nPRINT "must not reach"\nEND\n');
        const commands = ['step', ...Array(130).fill('vars'), 'continue'].join(';');
        const result = run(['snapshot.bas', '--commands', commands, '--timeout', '45000', '--json'], dir, 55000);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        const receipt = JSON.parse(result.stdout);
        assert.equal(receipt.status, 'error');
        assert.equal(receipt.error.code, 'debug-transcript-limit');
        assert.match(receipt.error.message, /transcript exceeded/);
        assert.doesNotMatch(result.stdout, /must not reach/);
    });
