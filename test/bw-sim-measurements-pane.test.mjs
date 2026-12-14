// SPDX-License-Identifier: BSD-3-Clause
// Actual pane frame method at a controlled callback boundary; these are not guest physics fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx', import.meta.url), 'utf8');
const start = source.indexOf('    frame (now) {');
const end = source.indexOf('    // ---- Simulate:', start);
assert.ok(start >= 0 && end > start);
const FramePane = new Function('MAX_FRAME_MS', 'requestAnimationFrame', `return class {${source.slice(start, end)}};`)(100, () => 1);
const {frame, renderScene} = FramePane.prototype;
const paneAt = (status, time) => {
    const pane = {last: null, clock: null, editView: null, view: null, challengeRun: null, renderScene,
        session: {time, failed: null, tick () {throw new Error('observation advanced physics');}},
        measurementSampleTime: 0, measurementRowsTime: 0, measurements: [], measurementRows: [{value: 'old'}], reads: 0,
        state: {status, simMs: 0, readings: false, measurementsOpen: true, replayAt: null, measurementTick: 0},
        record () {}, setState (update) {Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);}};
    pane.measurementReader = {read: () => {pane.reads++; return [{value: pane.session.time}];}};
    return pane;
};

test('a final short reply after Pause refreshes once without advancing physics or flooding idle frames', () => {
    const pane = paneAt('paused', 50);
    frame.call(pane, 10);
    assert.equal(pane.reads, 1); assert.equal(pane.measurementRows[0].value, 50);
    assert.equal(pane.measurementSampleTime, 50); assert.equal(pane.measurementRowsTime, 50); assert.equal(pane.session.time, 50);
    frame.call(pane, 20);
    assert.equal(pane.reads, 1, 'unchanged paused time is not sampled repeatedly');
    pane.session.time = 60; frame.call(pane, 30);
    assert.equal(pane.reads, 2); assert.equal(pane.measurementRows[0].value, 60);
});

test('running and stopping retain the existing simulated-time sampling interval', () => {
    for (const status of ['running', 'stopping']) {
        const early = paneAt(status, 50); frame.call(early, 10); assert.equal(early.reads, 0); assert.equal(early.measurementRowsTime, 0);
        const due = paneAt(status, 100); frame.call(due, 10); assert.equal(due.reads, 1); assert.equal(due.measurementRowsTime, 100);
    }
});

test('visible overlays keep committed samples updating when the measurement panel is closed', () => {
    const pane=paneAt('paused',100);pane.state.measurementsOpen=false;pane.state.showMeasurements=true;
    frame.call(pane,10);assert.equal(pane.reads,1);assert.equal(pane.measurementRowsTime,100);
    frame.call(pane,20);assert.equal(pane.reads,1);
});

test('overlay and draft render reads cannot advance the committed sampling stream', () => {
    const start=source.indexOf('            const noMeasurements = [];');
    const end=source.indexOf('\n            this.view.render(session.viewSnapshot());',start);
    assert.ok(start>=0&&end>start);
    let display;
    const install=new Function('measurementWords','session',source.slice(start,end));
    const session={time:100};
    let previewReads=0;
    const committed=[{kind:'speed',label:'speed',value:4}], pane={locale:'en', session,
        state:{replayAt:null,showMeasurements:true,measurementsOpen:true},measurements:[{kind:'acceleration'}],
        measurementRows:committed,measurementPreview:{kind:'distance'},
        measurementReader:{read(){throw Error('render advanced committed sample stream');}},
        measurementPreviewReader:{read:()=>[{label:'preview',value:8+(previewReads++)}]},
        view:{setMeasurements:callback=>{display=callback;}}};
    install.call(pane,()=>({kinds:{speed:pane.locale==='en'?'Speed':'Geschwindigkeit'}}),session);
    const initial=display();
    for(let i=0;i<20;i++)assert.equal(display(),initial);
    assert.deepEqual(initial.map(r=>r.value),[4,8]);
    assert.equal(previewReads,1);
    session.time=200;
    assert.deepEqual(display().map(r=>r.value),[4,9]);
    pane.measurementPreview={kind:'distance'};
    assert.deepEqual(display().map(r=>r.value),[4,10],'changing the draft updates it even while paused');
    pane.state.measurementsOpen=false;
    assert.deepEqual(display().map(r=>r.value),[4]);
    pane.locale='de';
    assert.equal(display()[0].label,'Geschwindigkeit');
    assert.equal(pane.measurementRows,committed);
    pane.state.replayAt=0;assert.deepEqual(display(),[]);
    pane.state.replayAt=null;assert.equal(display()[0].label,'Geschwindigkeit');
});

for (const time of [NaN, Infinity, -1]) {
    test(`an invalid measurement time (${time}) leaves the last published sample intact`, () => {
        const pane = paneAt('paused', time);
        frame.call(pane, 10);
        assert.equal(pane.reads, 0);
        assert.equal(pane.measurementRowsTime, 0);
        assert.equal(pane.measurementRows[0].value, 'old');
    });
}

for (const replacement of ['session', 'definitions', 'reader']) {
    test(`a live sample is discarded if its ${replacement} is replaced during the read`, () => {
        const pane = paneAt('paused', 100);
        pane.measurementReader.read = () => {
            if (replacement === 'session') pane.session = null;
            if (replacement === 'definitions') pane.measurements = [{id: 'new'}];
            if (replacement === 'reader') pane.measurementReader = {read: () => []};
            return [{value: 'stale'}];
        };
        assert.doesNotThrow(() => frame.call(pane, 12));
        assert.equal(pane.measurementRows[0].value, 'old');
        assert.equal(pane.measurementRowsTime, 0);
    });
}

test('a retired measurement overlay does not sample the replacement scene', () => {
    const start = source.indexOf('            const noMeasurements = [];');
    const end = source.indexOf('\n            this.view.render(session.viewSnapshot());', start);
    const install = new Function('measurementWords', 'session', source.slice(start, end));
    let display;
    const session = {time: 100};
    const sampled = [];
    const pane = {session, state: {replayAt: null, measurementsOpen: true}, measurementReader: {},
        measurementPreview: {kind: 'distance'}, measurementPreviewReader: {read: () => { sampled.push('draft'); return []; }},
        view: {setMeasurements: callback => { display = callback; }}};
    install.call(pane, () => ({kinds: {}}), session);
    pane.session = {};
    assert.deepEqual(display(), []);
    assert.deepEqual(sampled, []);
});
