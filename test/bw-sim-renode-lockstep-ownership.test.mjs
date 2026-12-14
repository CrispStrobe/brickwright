// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import test from 'node:test';
import assert from 'node:assert/strict';
import {FakeSpikeRenode} from './bw-sim-renode-lockstep-fake.mjs';
import {LOCKSTEP_OPS} from '../overlay/scratch-gui/src/lib/bw-sim/routes/renode-lockstep/contract.js';
import {RenodeLockstepDriver} from '../overlay/scratch-gui/src/lib/bw-sim/routes/renode-lockstep/driver.js';
import {LockstepProgram} from '../overlay/scratch-gui/src/lib/bw-sim/routes/renode-lockstep/program.js';
import {openLockstepRoute} from '../overlay/scratch-gui/src/lib/bw-sim/routes/renode-lockstep/route.js';
import {PROGRAM_OP, PROGRAM_STATE} from '../overlay/scratch-gui/src/lib/spike-nuttx/upload-protocol.js';

const tick = () => new Promise(resolve => setImmediate(resolve));
const submitted = requestSeq => ({data: {requestSeq}});
const snapshot = ({op = PROGRAM_OP.START, replySeq = 4, publication = 10, state = PROGRAM_STATE.COMPLETE,
    result = 0, withReply = true} = {}) => {
    const bytes = new Uint8Array(20);
    bytes.set([0x71, 1, op, op === PROGRAM_OP.START ? PROGRAM_STATE.RUNNING : PROGRAM_STATE.STOPPED]);
    const raw = new DataView(bytes.buffer);
    raw.setUint32(4, 1, true);
    raw.setInt32(8, result, true);
    return {lifecycle: {
        ...(publication !== null && {nuttxProgram: {publicationSeq: publication, state, error: 0}}),
        ...(withReply && {nuttxProgramReplySeq: replySeq, nuttxProgramReply: Array.from(bytes)})
    }};
};

const programWithDelayedSubmit = coherentPublications => {
    const commands = [];
    const submissions = [];
    const program = new LockstepProgram({program: {version: 1, instructions: [[0, 0, 0, 0]]},
        transport: {call (_operation, {bytes}) {
            commands.push(bytes[2]);
            const response = Promise.withResolvers();
            submissions.push(response);
            return response.promise;
        }}});
    Object.assign(program, {uploaded: true, state: PROGRAM_STATE.READY,
        lastReplyOp: PROGRAM_OP.COMMIT, coherentPublications});
    return {program, commands, submissions};
};

for (const coherent of [false, true]) {
    const protocol = coherent ? 'sequenced' : 'legacy';
    test(`${protocol} control keeps an early START reply and submits queued STOP only after START is acknowledged`, async () => {
        const {program, commands, submissions} = programWithDelayedSubmit(coherent);
        const running = program.start().then(() => null, error => error);
        await program.stop();
        program.observe(snapshot({state: PROGRAM_STATE.RUNNING}));
        const beforeSubmissionAck = [...commands];
        submissions[0].resolve(submitted(4));
        const error = await running;
        assert.deepEqual(beforeSubmissionAck, [PROGRAM_OP.START]);
        assert.equal(error, null);
        assert.deepEqual(commands, [PROGRAM_OP.START, PROGRAM_OP.STOP]);
        assert.equal(program.pending.requestSeq, null);
        submissions[1].resolve(submitted(6));
        await tick();
        program.observe(snapshot({op: PROGRAM_OP.STOP, replySeq: 6, publication: 12, state: PROGRAM_STATE.STOPPED}));
        assert.equal(program.idle, true);
        assert.equal(program.stateName, 'stopped');
        assert.deepEqual(program.sent, [{op: PROGRAM_OP.START, requestSeq: 4}, {op: PROGRAM_OP.STOP, requestSeq: 6}]);
    });

    test(`${protocol} control does not release queued STOP for an early reply when START submission fails`, async () => {
        const {program, commands, submissions} = programWithDelayedSubmit(coherent);
        const running = assert.rejects(program.start(), /did not accept|was not accepted/);
        await program.stop();
        program.observe(snapshot());
        submissions[0].reject(new Error('transport did not accept START'));
        await running;
        assert.deepEqual(commands, [PROGRAM_OP.START]);
        assert.equal(program.idle, true);
        assert.equal(program.failed.code, 'control-refused');
    });
}

test('a sequenced early ACK preserves newer firmware state already delivered by a later snapshot', async () => {
    const {program, submissions} = programWithDelayedSubmit(true);
    const running = program.start();
    program.observe(snapshot({publication: 10, state: PROGRAM_STATE.READY}));
    program.observe(snapshot({publication: 12, withReply: false}));
    submissions[0].resolve(submitted(4));
    await running;
    assert.equal(program.idle, true);
    assert.equal(program.stateName, 'complete');
    assert.equal(program.stateFresh, true);
});

test('a sequenced early ACK without a status can settle against the latest known publication', async () => {
    const {program, submissions} = programWithDelayedSubmit(true);
    program.observe(snapshot({publication: 8, state: PROGRAM_STATE.READY, withReply: false}));
    const running = program.start();
    program.observe(snapshot({publication: null}));
    submissions[0].resolve(submitted(4));
    await running;
    assert.equal(program.idle, true);
    assert.equal(program.stateName, 'running');
    assert.equal(program.stateFresh, false);
});

test('a sequenced early refusal drops the queued STOP and reports the firmware error', async () => {
    const {program, commands, submissions} = programWithDelayedSubmit(true);
    const running = program.start();
    await program.stop();
    program.observe(snapshot({result: -22}));
    submissions[0].resolve(submitted(4));
    await running;
    assert.equal(program.idle, true);
    assert.equal(program.failed?.result, -22);
    assert.deepEqual(commands, [PROGRAM_OP.START]);
});

test('closing a running driver twice waits for STOP and performs one complete shutdown', async () => {
    const fake = new FakeSpikeRenode();
    const stopping = Promise.withResolvers();
    const finished = [];
    const driver = new RenodeLockstepDriver({transport: fake, beforeEnd: () => stopping.promise,
        onEnd: () => finished.push('released')});
    await driver.begin();
    const first = driver.end();
    const second = driver.end();
    await tick();
    const closedBeforeStop = fake.log.some(([operation]) => operation === LOCKSTEP_OPS.sessionClose);
    stopping.resolve();
    await Promise.allSettled([first, second]);
    assert.equal(closedBeforeStop, false);
    assert.equal(first, second);
    assert.deepEqual(fake.log.slice(-2).map(([operation]) => operation), [LOCKSTEP_OPS.end, LOCKSTEP_OPS.sessionClose]);
    assert.deepEqual(finished, ['released']);
    assert.equal(driver.state, 'ended');
});

test('close during session acquisition waits for acquisition and closes that session without starting lockstep', async () => {
    const fake = new FakeSpikeRenode();
    const starting = Promise.withResolvers();
    const entered = Promise.withResolvers();
    const transport = {async call (operation, args) {
        if (operation === LOCKSTEP_OPS.sessionStart) { entered.resolve(); await starting.promise; }
        return fake.call(operation, args);
    }};
    const driver = new RenodeLockstepDriver({transport});
    const opening = driver.begin();
    await entered.promise;
    const closed = driver.end();
    starting.resolve();
    const [opened, ended] = await Promise.allSettled([opening, closed]);
    assert.equal(opened.reason?.name, 'AbortError');
    assert.equal(ended.status, 'fulfilled');
    assert.deepEqual(fake.log.map(([operation]) => operation), [LOCKSTEP_OPS.sessionStart, LOCKSTEP_OPS.sessionClose]);
    assert.equal(driver.state, 'ended');
});

test('closing before startup sends no emulator request', async () => {
    const fake = new FakeSpikeRenode();
    const driver = new RenodeLockstepDriver({transport: fake});
    const closed = driver.end();
    const opening = driver.begin();
    const [end, begin] = await Promise.allSettled([closed, opening]);
    assert.equal(end.status, 'fulfilled');
    assert.equal(begin.status, 'rejected');
    assert.deepEqual(fake.log, []);
    assert.equal(driver.state, 'ended');
});

test('a failed hub notification does not reserve the firmware route permanently', async () => {
    const fake = new FakeSpikeRenode();
    const hubState = {changed: () => { throw new Error('hub notification failed'); }};
    await assert.rejects(openLockstepRoute({transport: fake, hubState}), /hub notification failed/);
    assert.equal(hubState.configurationOwner, null);
    assert.deepEqual(fake.log, []);
});

test('a late step failure cannot change an explicitly closed driver to failed', async () => {
    const fake = new FakeSpikeRenode();
    const response = Promise.withResolvers();
    const driver = new RenodeLockstepDriver({transport: {call: (operation, args) =>
        operation === LOCKSTEP_OPS.step ? response.promise : fake.call(operation, args)}});
    await driver.begin();
    const stepping = driver.step({shafts: [], sensors: [], motorPorts: []}).catch(error => error);
    await driver.end();
    response.reject(new Error('Late step failure'));
    assert.match((await stepping).message, /Late step failure/);
    assert.equal(driver.state, 'ended');
    assert.equal(driver.failed, null);
});

for (const coherent of [false, true]) {
    const protocol = coherent ? 'sequenced' : 'legacy';
    test(`${protocol} STOP retry does not mistake the previous refusal for a reply to the retry`, async () => {
        const {program, commands, submissions} = programWithDelayedSubmit(coherent);
        program.state = PROGRAM_STATE.RUNNING;
        const stop = program.stop();
        submissions[0].resolve(submitted(4));
        await stop;
        const refused = snapshot({op: PROGRAM_OP.STOP, result: -22, state: PROGRAM_STATE.RUNNING});
        program.observe(refused);
        const firstError = program.failed;
        assert.equal(firstError?.result, -22);

        const retry = program.stop().then(value => ({value}), error => ({error}));
        submissions[1]?.resolve(submitted(6));
        const outcome = await retry;
        if (!coherent) {
            assert.equal(outcome.error, firstError);
            assert.deepEqual(commands, [PROGRAM_OP.STOP]);
        } else {
            assert.equal(outcome.value, true);
            program.observe(refused);
            assert.equal(program.idle, false);
            program.observe(snapshot({op: PROGRAM_OP.STOP, replySeq: 6, publication: 12, state: PROGRAM_STATE.STOPPED}));
            assert.equal(program.failed, null);
            assert.equal(program.idle, true);
            assert.equal(program.stateName, 'stopped');
        }
    });
}
