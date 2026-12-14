// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 CrispStrobe
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {manualDriveAllowed} from '../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-motor-control.js';
const source=readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx',import.meta.url),'utf8');
const body=source.slice(source.indexOf('    manualControlsActive () {'),source.indexOf('    onDriveKey (event, down, session) {'));
const Pane=new Function('manualDriveAllowed', `return class {${body}};`)(manualDriveAllowed);
const methods=Object.fromEntries(['manualControlsActive','drivePorts','matchesDrive','releaseDriveInput','drive','stopDrive'].map(name=>[name,Pane.prototype[name]]));
test('holding Drive while Run is active reinstalls the clock after entering manual override',()=>{
 const queued=[],commands=[];let clock=true;
 const pane={...methods,props:{},session:{bridge:{}},spikeScene:()=>true,state:{status:'running',manualOverride:false,driveSpeed:25,mode:'simulate',controlsOpen:true},
  manualControlPolicy:()=>({available:true,manualJog:null}),
  setManualOverride(){clock=false;queued.push({manualOverride:true,status:'paused'});},
  startClock(){clock=true;},setState(next){queued.push(next);},
  hub:{setSimulationEnabled(){},movementPair:['A','B'],motors:{percentToDps:(_,p)=>p*2,stop:p=>commands.push([p,0]),runAtSpeed:(p,s)=>commands.push([p,s])}}};
 pane.drive('forward');assert.equal(clock,true);assert.equal(pane.driveHold.direction,'forward');
 assert.deepEqual(commands,[['A',-50],['B',50]]);
 assert.deepEqual(queued,[{manualOverride:true,status:'paused'},{status:'running'}]);
 pane.stopDrive();assert.equal(pane.driveHold,null);assert.deepEqual(commands.slice(-2),[['A',0],['B',0]]);
});

test('releasing a held Robot Lab drive arrow after Pause leaves the world paused', () => {
    const stopped = [];
    const pane = {
        state: {status: 'paused', manualOverride: true, driveSpeed: 25},
        session: {bridge: {}}, ...methods, spikeScene: () => true,
        manualControlPolicy: () => ({available: true, manualJog: null}),
        startClock () { assert.fail('a release must not restart the clock'); },
        hub: {movementPair: ['A', 'B'], setSimulationEnabled () { assert.fail('a release must not enable the hub'); },
            motors: {stop: port => stopped.push(port)}}
    };
    pane.driveHold = {hub: pane.hub, ports: ['A', 'B']};
    pane.stopDrive();
    assert.equal(pane.state.status, 'paused');
    assert.equal(pane.driveHold, null);
    assert.deepEqual(stopped, ['A', 'B']);
});

test('a failing motor stop still releases the other held drive port', () => {
    const stopped = [];
    const fault = new Error('left motor would not stop');
    const motors = {stop (port) {
        stopped.push(port);
        if (port === 'A') throw fault;
    }};
    const pane = {...methods, driveHold: {ports: ['A', 'B'], hub: {motors}}};
    assert.throws(() => pane.stopDrive(), error => error instanceof AggregateError && error.errors.includes(fault));
    assert.deepEqual(stopped, ['A', 'B']);
    assert.equal(pane.driveHold, null);
});
