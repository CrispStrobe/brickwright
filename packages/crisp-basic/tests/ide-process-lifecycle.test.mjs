import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {observeProcess, parseLinuxProcessIdentity, registerOwnedProcessGroup, stopOwnedProcess, waitForProcessClose} from '../scripts/ide-process-lifecycle.mjs';

const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

// Literal proc-stat-shaped records: fields 4/5/6 are PPid/group/session;
// field 22 is the independently specified process start time. The kernel
// fixture is synthetic and represents the valid unowned kthreadd topology.
const kernelStat = '2 (kthreadd) S 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0\n';
const ordinaryStat = '123 (editor name) S 100 123 100 0 -1 4194304 8 0 0 0 0 0 0 0 20 0 1 0 98765 4096 1 18446744073709551615 0 0 0 0 0 0 0 0 0 0 0 0 17 0 0 0 0 0 0 0 0 0 0 0 0 0\n';

test('process identity accepts an unowned kernel record with zero group and session', () => {
    assert.deepEqual(parseLinuxProcessIdentity(2, kernelStat),
        {pid: 2, state: 'S', parent: 0, processGroup: 0, session: 0, processStartTicks: '1'});
});

test('ordinary process identity preserves positive ownership and exact start time', () => {
    assert.deepEqual(parseLinuxProcessIdentity(123, ordinaryStat),
        {pid: 123, state: 'S', parent: 100, processGroup: 123, session: 100, processStartTicks: '98765'});
});

test('process identity still refuses malformed or negative identity fields', () => {
    for (const [pid, record] of [[0, kernelStat], [-2, kernelStat], [1.5, kernelStat],
        [2, kernelStat.replace('S 0 0 0', 'S -1 0 0')],
        [2, kernelStat.replace('S 0 0 0', 'S 0 -1 0')],
        [2, kernelStat.replace('S 0 0 0', 'S 0 0 -1')],
        [2, kernelStat.replace('S 0 0 0', 'S 0 unknown 0')],
        [123, ordinaryStat.replace(' 98765 ', ' invalid ')], [2, '2 (kthreadd) S 0 0 0\n']])
        assert.throws(() => parseLinuxProcessIdentity(pid, record), /Invalid owned process identity/);
});

async function exitedLeaderWithDescendant({ignoreTerm = false, inheritOutput = true} = {}) {
    const descendantCode = `
        ${ignoreTerm ? "process.on('SIGTERM', () => {});" : ''}
        process.send('ready');
        setInterval(() => {}, 1000);
    `;
    const parentCode = `
        const {spawn} = require('node:child_process');
        const descendant = spawn(process.execPath, ['-e', ${JSON.stringify(descendantCode)}], {
            stdio: ['ignore', ${JSON.stringify(inheritOutput ? 'inherit' : 'ignore')}, ${JSON.stringify(inheritOutput ? 'inherit' : 'ignore')}, 'ipc']
        });
        descendant.once('message', () => {
            process.stdout.write(JSON.stringify({pid: descendant.pid}) + '\\n');
            descendant.disconnect();
            descendant.unref();
            process.exit(0);
        });
    `;
    const result = observeProcess(spawn(process.execPath, ['-e', parentCode], {detached: true}));
    let stdout = '';
    result.child.stdout.on('data', chunk => { stdout += chunk; });
    result.child.stderr.resume();
    const end = Date.now() + 5000;
    while (Date.now() < end && (result.child.exitCode === null || !stdout.includes('\n'))) await delay(10);
    try {
        assert.equal(result.child.exitCode, 0, 'Fixture leader exits after its descendant is ready');
        result.descendantPid = JSON.parse(stdout).pid;
        return result;
    } catch (error) { await stopOwnedProcess(result); throw error; }
}

async function assertStopped(pid) {
    const end = Date.now() + 1000;
    while (Date.now() < end) {
        try {
            // An orphan may remain as a zombie until the host's init reaps it;
            // it has exited and holds no live descriptors or executable code.
            if (/^State:\s+Z\b/m.test(await readFile('/proc/' + pid + '/status', 'utf8'))) return;
        } catch (error) { if (error.code === 'ENOENT' || error.code === 'ESRCH') return; throw error; }
        await delay(10);
    }
    assert.fail('Owned descendant still runs after cleanup');
}

test('exited leader with descendant-held pipes times out and its group is cleaned up', {skip: process.platform !== 'linux', timeout: 10000}, async () => {
    const result = await exitedLeaderWithDescendant();
    try {
        await assert.rejects(waitForProcessClose(result, 100, 'fixture output streams'), /Timed out waiting for fixture output streams/);
        assert.equal(result.child.exitCode, 0);
    } finally { await stopOwnedProcess(result, {grace: 100, closeTimeout: 1000}); }
    assert.deepEqual(await waitForProcessClose(result, 100), {code: 0, signal: null});
    await assertStopped(result.descendantPid);
});

test('cleanup kills a TERM-resistant descendant after leader and output streams close', {skip: process.platform !== 'linux', timeout: 10000}, async () => {
    const result = await exitedLeaderWithDescendant({ignoreTerm: true, inheritOutput: false});
    try {
        assert.deepEqual(await waitForProcessClose(result, 1000), {code: 0, signal: null});
    } finally { await stopOwnedProcess(result, {grace: 100, closeTimeout: 1000}); }
    await assertStopped(result.descendantPid);
});

async function separateRuntimeGroup() {
    const runtimeCode = `
        process.on('SIGTERM', () => {});
        process.send('ready');
        setInterval(() => {}, 1000);
        setTimeout(() => process.exit(98), 8000);
    `;
    const wrapperCode = `
        const {spawn} = require('node:child_process');
        const runtime = spawn(process.execPath, ['-e', ${JSON.stringify(runtimeCode)}], {
            detached: true, stdio: ['ignore', 'inherit', 'inherit', 'ipc']
        });
        process.on('SIGTERM', () => { try { process.kill(-runtime.pid, 'SIGTERM'); } catch {} });
        runtime.once('message', () => {
            process.stdout.write(JSON.stringify({pid: runtime.pid}) + '\\n');
            runtime.disconnect();
        });
        runtime.once('exit', () => process.exit(23));
        setTimeout(() => process.exit(99), 8000);
    `;
    const result = observeProcess(spawn(process.execPath, ['-e', wrapperCode], {detached: true}));
    let stdout = '';
    result.child.stdout.on('data', chunk => { stdout += chunk; }); result.child.stderr.resume();
    const end = Date.now() + 5000;
    while (Date.now() < end && !stdout.includes('\n')) await delay(10);
    try {
        assert.ok(stdout.includes('\n'), 'Fixture separate runtime group is ready');
        const pid = JSON.parse(stdout).pid, stat = await readFile(`/proc/${pid}/stat`, 'utf8');
        const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
        assert.equal(Number(fields[1]), result.child.pid, 'Runtime is an observed child of the owned wrapper');
        assert.equal(Number(fields[2]), pid, 'Runtime uses its own process group');
        assert.notEqual(pid, result.child.pid);
        result.runtime = {pid, processGroup: pid, processStartTicks: fields[19]};
        return result;
    } catch (error) { await stopOwnedProcess(result); throw error; }
}

for (const registered of [false, true]) test('cleanup stops a TERM-resistant separate runtime group ' +
    (registered ? 'after explicit verified registration' : 'by discovering owned ancestry before cleanup'),
{skip: process.platform !== 'linux', timeout: 10000}, async () => {
    const result = await separateRuntimeGroup();
    try {
        if (registered) {
            await assert.rejects(registerOwnedProcessGroup(result, {...result.runtime,
                processStartTicks: String(BigInt(result.runtime.processStartTicks) + 1n)}), /not an observed descendant/);
            for (const processGroup of [0, -1]) await assert.rejects(registerOwnedProcessGroup(result,
                {...result.runtime, processGroup}), /not an observed descendant/);
            const stat = await readFile(`/proc/${process.pid}/stat`, 'utf8');
            const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
            await assert.rejects(registerOwnedProcessGroup(result, {pid: process.pid,
                processGroup: Number(fields[2]), processStartTicks: fields[19]}), /not an observed descendant/);
            await registerOwnedProcessGroup(result, result.runtime);
        }
        await stopOwnedProcess(result, {grace: 100, closeTimeout: 1000});
        await assertStopped(result.runtime.pid);
        await waitForProcessClose(result, 100);
    } finally {
        // Keep a failing regression bounded even on the original broken helper.
        // This is the exact fixture group whose identity we observed above.
        try {
            const stat = await readFile(`/proc/${result.runtime.pid}/stat`, 'utf8');
            const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
            if (fields[19] === result.runtime.processStartTicks && Number(fields[2]) === result.runtime.processGroup)
                process.kill(-result.runtime.processGroup, 'SIGKILL');
        } catch (error) { if (!['ENOENT', 'ESRCH'].includes(error.code)) throw error; }
        await stopOwnedProcess(result, {grace: 100, closeTimeout: 1000});
    }
});
