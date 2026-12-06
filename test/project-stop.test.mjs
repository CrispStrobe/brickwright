// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import test from 'node:test';
import {subscribeProjectStop} from '../overlay/scratch-gui/src/lib/project-stop.js';

test('workspace controllers share one Stop callback on each VM and release it after teardown', () => {
    const runtime = new EventEmitter();
    const otherRuntime = new EventEmitter();
    const received = [];
    const subscribe = id => subscribeProjectStop(runtime, function (reason) {
        assert.equal(this, runtime);
        received.push([id, reason]);
    });
    const controllers = ['panel', 'buttons', 'cad', 'coupling'];
    const disposers = controllers.map(subscribe);
    const removeOther = subscribeProjectStop(otherRuntime, () => received.push(['other']));
    assert.equal(runtime.listenerCount('PROJECT_STOP_ALL'), 1);
    runtime.emit('PROJECT_STOP_ALL', 'stop');
    assert.deepEqual(received, controllers.map(id => [id, 'stop']));

    for (const dispose of disposers) dispose();
    assert.equal(runtime.listenerCount('PROJECT_STOP_ALL'), 0);
    const removeReplacement = subscribe('replacement');
    disposers[0]();
    runtime.emit('PROJECT_STOP_ALL', 'again');
    otherRuntime.emit('PROJECT_STOP_ALL');
    assert.deepEqual(received.slice(4), [['replacement', 'again'], ['other']]);
    removeReplacement();
    removeOther();
    assert.equal(runtime.listenerCount('PROJECT_STOP_ALL'), 0);
    assert.equal(otherRuntime.listenerCount('PROJECT_STOP_ALL'), 0);
});
