// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import test from 'node:test';
import assert from 'node:assert/strict';
import {SimLabClock} from '../overlay/scratch-gui/src/lib/bw-sim/sim-clock.js';

// Quantized browser timers, a real asynchronous worker boundary, and an
// unchanged 30 Hz program/physics interval. No wall-clock sleeps in this test.
async function quantizedRun(paceNominal) {
    let now=0,serial=0,nativeEnabled=true,steps=0;
    const jobs=[];
    const schedule=(fn,delay)=>{const id=++serial;jobs.push({fn,due:now+delay,id});return id;};
    const timer=(fn,ms=0,...args)=>schedule(()=>fn(...args),Math.ceil(Math.max(4,ms)/4)*4);
    const originalTimeout=globalThis.setTimeout;
    const seen=[],intervals=[];
    let clock;
    const runtime={currentStepTime:1000/30,_step(){steps++;seen.push({program:clock.programMs,world:session.time});}};
    let pending=0;
    const session={time:0,tick(ms){pending=ms;intervals.push(ms);},idle(){const ms=pending;return new Promise(resolve=>schedule(()=>{this.time+=ms;resolve();},6));}};
    const drain=async()=>{for(let i=0;i<20;i++)await Promise.resolve();};
    const next=async()=>{jobs.sort((a,b)=>a.due-b.due||a.id-b.id);const job=jobs.shift();now=job.due;job.fn();await drain();};
    globalThis.setTimeout=timer;
    try{
        clock=new SimLabClock({paceNominal,defer:fn=>timer(fn),wallNow:()=>now});
        clock.install(runtime,session);
        const nativeTick=()=>{if(!nativeEnabled)return;runtime._step();schedule(nativeTick,36);};
        schedule(nativeTick,36);
        for(;;){jobs.sort((a,b)=>a.due-b.due||a.id-b.id);if(!jobs.length||jobs[0].due>10000)break;await next();}
        now=10000;
        const rate=clock.programMs/now;
        assert.ok(seen.length>200);
        for(const sample of seen)assert.ok(Math.abs(sample.program-sample.world)<1e-8,'program and physical time agree at every actual VM step');
        assert.ok(intervals.every(ms=>ms===1000/30),'pacing never changes a physics interval');
        nativeEnabled=false;
        clock.uninstall();
        const stopped=steps;
        while(jobs.length)await next();
        assert.equal(steps,stopped,'queued cooperative work cannot restart an uninstalled clock');
        return rate;
    }finally{nativeEnabled=false;clock?.uninstall();globalThis.setTimeout=originalTimeout;}
}

test('browser nominal pacing removes quantized-interval drift without changing default callers',async()=>{
    const legacy=await quantizedRun(false),browser=await quantizedRun(true);
    assert.ok(legacy>.91&&legacy<.94,`the original interval demonstrably runs at ${legacy}`);
    assert.ok(browser>.98&&browser<1.02,`the exact-1× browser clock must meet elapsed-wall deadlines, got ${browser}`);
});

for(const paceNominal of [true,false])for(const replace of [false,true])test(
    `program timer ${replace?'replacement':'uninstall'} cannot queue a step in the completed generation (${paceNominal?'nominal':'fast forward'})`,async()=>{
    const deferred=[];let oldSteps=0,newSteps=0;
    const clock=new SimLabClock({paceNominal,defer:fn=>deferred.push(fn),wallNow:()=>0});
    clock.timeScale=paceNominal?1:2;
    const oldRuntime={currentStepTime:1000/30,_step(){oldSteps++;}};
    const newRuntime={currentStepTime:1000/30,_step(){newSteps++;}};
    const session={time:0,tick(ms){this.time+=ms;},idle(){return Promise.resolve();}};
    const replacement={...session,time:0};
    try{
        clock.install(oldRuntime,session);
        clock.setTimeout(()=>{clock.uninstall();if(replace)clock.install(newRuntime,replacement);},1);
        oldRuntime._step();
        assert.equal(oldSteps,1);
        deferred.shift()();
        for(let i=0;i<10;i++)await Promise.resolve();
        assert.equal(clock.installed,replace);
        for(let i=0;deferred.length&&i<10;i++)deferred.shift()();
        assert.equal(deferred.length,0,'the completed generation queues no continuing work');
        assert.equal(oldSteps,1);assert.equal(newSteps,0,'a timer replacement waits for its own first VM tick');
        assert.equal(replacement.time,0);
    }finally{clock.uninstall();}
});

const clockFixture = t => {
    const tasks = [];
    const runtime = {currentStepTime: 20, frames: 0, _step () { this.frames++; }};
    const session = {time: 0, tick (ms) { this.time += ms; }, idle: async () => {}};
    const clock = new SimLabClock({defer: fn => tasks.push(fn), wallNow: () => 0});
    clock.install(runtime, session);
    t.after(() => clock.uninstall());
    const drain = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
    const flush = async () => { tasks.shift()?.(); await drain(); };
    const step = async () => { runtime._step(); await flush(); };
    return {runtime, session, clock, step, flush, drain};
};

test('a handle from a retired run cannot cancel a new program timer with the same numeric id', async t => {
    const {runtime, session, clock, step} = clockFixture(t);
    const oldTimer = clock.setTimeout(() => assert.fail('old timer fired'), 5000);
    t.after(() => clock.clearTimer(oldTimer));
    clock.uninstall();
    clock.install(runtime, session);
    let fired = 0;
    clock.setTimeout(() => { fired++; }, 1);
    clock.clearTimeout(oldTimer);
    await step();
    assert.equal(fired, 1);
});

test('a program timer defers nested zero-delay timers until the next simulated step', async t => {
    const {clock, step} = clockFixture(t);
    const fired = [];
    clock.setTimeout(() => {
        fired.push('outer');
        clock.setTimeout(() => fired.push('inner'), 0);
    }, 0);
    await step();
    assert.deepEqual(fired, ['outer']);
    await step();
    assert.deepEqual(fired, ['outer', 'inner']);
});

test('a timer that restarts the clock cannot dispatch a new run timer from the old step', async t => {
    const {runtime, session, clock, step} = clockFixture(t);
    const fired = [];
    clock.setTimeout(() => {
        clock.uninstall();
        clock.install(runtime, session);
        clock.setTimeout(() => fired.push('new timer'), 0);
    }, 0);
    await step();
    assert.deepEqual(fired, []);
    await step();
    assert.deepEqual(fired, ['new timer']);
});

test('changing sessions drops a deferred tick for the old world and keeps program timers', async t => {
    const {runtime, session, clock, step, flush} = clockFixture(t);
    await step();
    let fired = 0;
    clock.setTimeout(() => { fired++; }, 20);
    runtime._step();
    const next = {...session, time: 1000};
    clock.install(runtime, next);
    await flush();
    assert.equal(next.time, 1000);
    assert.equal(clock.programMs, 20);
    assert.equal(clock.simulatedMs, 20);
    await step();
    assert.equal(clock.simulatedMs, 40);
    assert.equal(fired, 1);
});

test('replacing a session during a VM step never bills that step to the new world', async t => {
    const {runtime, session, clock, flush} = clockFixture(t);
    clock.uninstall();
    const next = {...session, time: 100};
    runtime._step = () => { clock.install(runtime, next); };
    clock.install(runtime, session);
    runtime._step();
    await flush();
    assert.equal(next.time, 100);
    assert.equal(clock.owedMs, 0);
});

test('replacing an in-flight physics session ignores the old worker acknowledgement', async t => {
    const {runtime, session, clock, step, drain} = clockFixture(t);
    const oldBatch = Promise.withResolvers();
    session.idle = () => oldBatch.promise;
    await step();
    const next = {...session, time: 100, idle: async () => {}};
    clock.install(runtime, next);
    oldBatch.resolve();
    await drain();
    assert.equal(clock.programMs, 0);
    assert.equal(next.time, 100);
    await step();
    assert.equal(clock.programMs, 20);
    assert.equal(next.time, 120);
});

test('a stored clock update beneath a newer wrapper falls back to the original runtime update after stop', t => {
    const {runtime, session, clock} = clockFixture(t);
    clock.uninstall();
    runtime.updateCurrentMSecs = () => { runtime.currentMSecs = 1234; };
    clock.install(runtime, session);
    const installed = runtime.updateCurrentMSecs;
    runtime.updateCurrentMSecs = () => installed();
    clock.uninstall();
    runtime.updateCurrentMSecs();
    assert.equal(runtime.currentMSecs, 1234);
});

test('uninstall restores an explicitly undefined wall update and previously installed clock property', t => {
    const {runtime, session, clock} = clockFixture(t);
    clock.uninstall();
    runtime.updateCurrentMSecs = undefined;
    const previous = {now: () => 10};
    runtime.bwProgramClock = previous;
    clock.install(runtime, session);
    clock.uninstall();
    assert.ok(Object.hasOwn(runtime, 'updateCurrentMSecs'));
    assert.equal(runtime.updateCurrentMSecs, undefined);
    assert.equal(runtime.bwProgramClock, previous);
});

test('a failed clock installation restores its wrapped step and clears ownership', t => {
    const {runtime, session, clock} = clockFixture(t);
    clock.uninstall();
    const step = runtime._step;
    Object.defineProperty(runtime, 'bwProgramClock', {value: 'read-only'});
    assert.throws(() => clock.install(runtime, session), TypeError);
    assert.equal(runtime._step, step);
    assert.equal(clock.installed, false);
    assert.equal(runtime.bwProgramClock, 'read-only');
    assert.equal(Object.hasOwn(runtime, 'updateCurrentMSecs'), false);
});

test('a rejected physics batch does not advance program time or run another VM step', async t => {
    const {runtime, session, clock, step} = clockFixture(t);
    const error = new Error('worker stopped');
    session.idle = () => Promise.reject(error);
    let fired = false;
    const timer = clock.setTimeout(() => { fired = true; }, 1);
    t.after(() => clock.clearTimeout(timer));
    await step();
    runtime._step();
    assert.equal(clock.programMs, 0);
    assert.equal(fired, false);
    assert.equal(runtime.frames, 1);
});

test('an already failed physics session cannot accept another program step', async t => {
    const {runtime, session, clock, step} = clockFixture(t);
    session.failed = new Error('worker stopped');
    await step();
    assert.equal(runtime.frames, 0);
    assert.equal(clock.programMs, 0);
});

test('changing speed releases a pending deadline without adding another physics step', async t => {
    t.mock.timers.enable({apis: ['setTimeout']});
    const {runtime, session, clock, step, drain} = clockFixture(t);
    clock.timeScale = 0.05;
    await step();
    await step();
    runtime._step();
    assert.equal(runtime.frames, 2);
    assert.equal(session.time, 40);
    assert.equal(clock.programMs, 20);
    clock.timeScale = 1;
    await drain();
    assert.equal(clock.programMs, 40);
    assert.equal(session.time, 40);
});

test('the work budget charges wall time at the scale in effect when it elapsed', t => {
    const {runtime, session, clock} = clockFixture(t);
    clock.uninstall();
    let wall = 0;
    const timer = {nowObj: {now: () => wall}};
    runtime.sequencer = {timer};
    clock.install(runtime, session);
    clock.timeScale = 4;
    wall = 10;
    clock.timeScale = 1;
    wall = 20;
    assert.equal(timer.nowObj.now(), 50);
});
