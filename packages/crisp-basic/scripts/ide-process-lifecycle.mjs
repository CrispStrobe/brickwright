// SPDX-License-Identifier: BSD-3-Clause
// Linux verifier subprocesses must be spawned with detached: true. Their
// process group remains ours to stop after the group leader has exited.
import {readFileSync} from 'node:fs';
import {readFile, readdir} from 'node:fs/promises';

const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const ownership = Symbol('owned Linux processes');
const gone = error => ['ENOENT', 'ESRCH', 'EACCES', 'EPERM'].includes(error.code);

function identity(pid, stat) {
    const fields = stat.slice(stat.lastIndexOf(')') + 2).trim().split(/\s+/);
    const value = {pid, state: fields[0], parent: Number(fields[1]), processGroup: Number(fields[2]),
        session: Number(fields[3]), processStartTicks: fields[19]};
    if (![value.pid, value.parent, value.processGroup, value.session].every(Number.isSafeInteger) ||
        value.pid <= 0 || value.parent < 0 || value.processGroup < 0 || value.session < 0 ||
        !/^[0-9]+$/.test(value.processStartTicks ?? '')) throw new Error('Invalid owned process identity');
    return value;
}
export {identity as parseLinuxProcessIdentity};
async function readIdentity(pid) {
    try { return identity(pid, await readFile(`/proc/${pid}/stat`, 'utf8')); }
    catch (error) { if (gone(error)) return null; throw error; }
}
const sameProcess = (left, right) => Boolean(left && right && left.pid === right.pid &&
    left.processStartTicks === right.processStartTicks);

async function processTable() {
    // Stat supplies only identity, ancestry, group and session. Never inspect
    // unrelated command lines, environment variables or executable contents.
    const pids = (await readdir('/proc')).filter(name => /^[1-9][0-9]*$/.test(name)).map(Number);
    // Kernel tasks legitimately have group/session zero. They are valid
    // procfs records, but cannot be owned user-process groups to signal.
    return new Map((await Promise.all(pids.map(readIdentity)))
        .filter(value => value && value.processGroup > 0 && value.session > 0).map(value => [value.pid, value]));
}

function discoverOwned(result, table) {
    const state = result[ownership], known = state.processes, root = state.root;
    const owned = new Map();
    for (const current of table.values()) if (sameProcess(known.get(current.pid), current)) owned.set(current.pid, current);
    // Keep the original detached group after its leader exits, including
    // children that no longer have a PPid chain back to the exited leader.
    // Refuse a reused leader PID; nested groups require a live ancestry proof
    // or a previously observed member with the same PID and start time.
    if (root && !table.has(root.pid)) for (const current of table.values()) {
        if (current.processGroup === root.pid && current.session === root.pid &&
            BigInt(current.processStartTicks) >= BigInt(root.processStartTicks)) owned.set(current.pid, current);
    }
    let added;
    do {
        added = false;
        for (const current of table.values()) if (!owned.has(current.pid)) {
            const parent = owned.get(current.parent);
            if (parent && BigInt(parent.processStartTicks) <= BigInt(current.processStartTicks)) {
                owned.set(current.pid, current); added = true;
            }
        }
    } while (added);
    for (const current of owned.values()) known.set(current.pid, current);
    const groups = new Map();
    for (const current of owned.values()) if (!['Z', 'X'].includes(current.state)) {
        if (!groups.has(current.processGroup)) groups.set(current.processGroup, []);
        groups.get(current.processGroup).push(current);
    }
    return {owned, groups};
}

async function signalOwnedGroup(group, witnesses, signal) {
    for (const witness of witnesses) {
        const current = await readIdentity(witness.pid);
        if (sameProcess(witness, current) && current.processGroup === group && !['Z', 'X'].includes(current.state))
            return signalGroup(group, signal);
    }
    return false;
}

export function observeProcess(child) {
    const completion = new Promise((resolve, reject) => {
        child.once('error', reject);
        child.once('close', (code, signal) => resolve({code, signal}));
    });
    // A launch error can arrive while a different evidence predicate is being
    // awaited. Preserve the rejection for callers without an unhandled reject.
    completion.catch(() => {});
    let root;
    if (process.platform === 'linux' && Number.isInteger(child.pid) && child.pid > 0) {
        try { root = identity(child.pid, readFileSync(`/proc/${child.pid}/stat`, 'utf8')); }
        catch (error) { if (!gone(error)) throw error; }
        if (root && (root.processGroup <= 0 || root.session <= 0)) throw new Error('Invalid owned process identity');
    }
    return {child, completion, [ownership]: {root, processes: new Map(root ? [[root.pid, root]] : [])}};
}

// The GUI verifier already proves the exact extracted runtime. Recheck that
// observation against current ancestry before retaining its group for cleanup.
export async function registerOwnedProcessGroup(result, expected) {
    const {owned} = discoverOwned(result, await processTable());
    const current = owned.get(expected.pid);
    if (!sameProcess(current, expected) || current.processGroup !== expected.processGroup)
        throw new Error('Runtime process group is not an observed descendant of the owned subprocess');
}

export async function waitForProcessClose(result, timeout = 10000, label = 'subprocess and its output streams to close') {
    let timer;
    try {
        return await Promise.race([result.completion, new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('Timed out waiting for ' + label)), timeout);
        })]);
    } finally { clearTimeout(timer); }
}

function signalGroup(pid, signal) {
    if (!Number.isSafeInteger(pid) || pid <= 0) throw new Error('Invalid owned process group');
    try { process.kill(-pid, signal); return true; }
    catch (error) { if (error.code === 'ESRCH') return false; throw error; }
}

export async function stopOwnedProcess(result, {grace = 1000, closeTimeout = 1000} = {}) {
    const pid = result.child.pid;
    if (process.platform === 'linux' && result[ownership]?.root) {
        const signaled = new Set(), end = Date.now() + grace;
        let groups;
        do {
            ({groups} = discoverOwned(result, await processTable()));
            for (const [group, witnesses] of groups) if (!signaled.has(group)) {
                if (await signalOwnedGroup(group, witnesses, 'SIGTERM')) signaled.add(group);
            }
            if (!groups.size || Date.now() >= end) break;
            await delay(Math.min(25, Math.max(1, end - Date.now())));
        } while (true);
        // The binary launcher puts its runtime in a different process group.
        // Escalate those groups before the wrapper, using current member
        // identities so leader exit cannot turn cleanup into an unrelated kill.
        for (const [group, witnesses] of groups) if (group !== pid) await signalOwnedGroup(group, witnesses, 'SIGKILL');
        if (groups.has(pid)) await signalOwnedGroup(pid, groups.get(pid), 'SIGKILL');
        return waitForProcessClose(result, closeTimeout, 'owned subprocess output streams to close after cleanup');
    }
    if (Number.isInteger(pid) && pid > 0 && signalGroup(pid, 'SIGTERM')) {
        const end = Date.now() + grace;
        while (Date.now() < end && signalGroup(pid, 0)) await delay(Math.min(25, Math.max(1, end - Date.now())));
        // Descendants may ignore TERM or retain no captured descriptors. Do
        // not use the leader's exitCode or close event as group liveness.
        if (signalGroup(pid, 0)) signalGroup(pid, 'SIGKILL');
    }
    return waitForProcessClose(result, closeTimeout, 'owned subprocess output streams to close after cleanup');
}
