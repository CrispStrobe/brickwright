// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';
import {infinityConsumerFixture} from './compiler-infinity-cases.mjs';

for (const [name, profile, flags] of [
    ['binary64 libc', 'binary64', []],
    ['binary64 AVR formatter', 'binary64', ['-DCB_TEST_AVR_DECIMAL=1']],
    ...(process.arch === 'x64' ? [['native x64', 'native-bbcsdl', []]] : []),
]) {
    test(`numeric text infinity consumers on ${name}`, async t => {
        const fixture = infinityConsumerFixture(profile === 'binary64');
        const run = await execute(await build(await workspace(t), fixture.source, flags, profile));
        assert.equal(run.status, 0, run.stderr.toString());
        assert.equal(run.stderr.length, 0);
        assert.equal(run.stdout.toString('latin1'), fixture.output);
    });
}

test('extended numeric profile refuses a negative-infinity tag collision', {
    skip: process.arch !== 'x64',
}, async t => {
    const source = ['10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
        '20 v=VAL(STRING$(4933,"9"))', '30 PRINT ;-v', '40 END'].join('\n');
    const run = await execute(await build(await workspace(t), source, [], 'native-bbcsdl'));
    assert.equal(run.status, 0, run.stderr.toString());
    assert.equal(run.stderr.length, 0);
    assert.equal(run.stdout.toString('latin1'), '20:30:Number too big\r\n');
});
