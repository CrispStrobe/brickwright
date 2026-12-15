// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import {connectVirtualHub} from '../overlay/scratch-gui/src/lib/virtual-hub/connect-virtual-hub.js';
import {serializeLabLegacyConnection, labProviderRetirementFailure} from '../overlay/scratch-gui/src/lib/bw-sim/transports/lab-extension-connection.js';
const source=readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx',import.meta.url),'utf8');
const method=(start,end,name)=>new Function('window','HUB_EXTENSIONS',`return ({${source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)))}}).${name}`)({},{});
const connectRadioHub=method('    async connectRadioHub (','    /** Run for a radio hub:','connectRadioHub');
const legacy=method('    connectLegacy (','    connectConnection (','connectLegacy');
const pause=method('    pause (','    async reset (','pause');
const apiStart=method('    async apiStart (','    /** stop from a block:','apiStart');
const methods={bt:method('    async runBt (','    /** A blocks example','runBt'),radio:method('    async runRadioHub (','    componentDidUpdate (','runRadioHub'),spike:method('    async run ({','    /** Puts the current model','run')};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};};
const fixture=(kind,connect=async()=>{})=>{
 const events=[],commits=[];let pending=false;
 const radio = {protocol: 'test-radio'};
 const p={connectLegacy:legacy,session:{},state:{status:'ready'},hub:{setSimulationEnabled(){}},spikeScene:()=>true,spikeLoaded:()=>true,
  robotLabLoaded:()=>false,rcxHub:()=>null,radioHub:()=>kind==='radio'?radio:null,btProfile:()=>kind==='bt'?'ev3':null,
  hubExtension:()=> 'legopoweredup',stopClock(){events.push('stopClock')},startClock(){events.push('startClock')},
  props:{vm:{extensionManager:{isExtensionLoaded:()=>true},runtime:{peripheralExtensions:{}},greenFlag(){events.push('greenFlag')}}},
  setState(next,done){commits.push({next,done});if(!pending){pending=true;setImmediate(()=>{
   pending=false;const batch=commits.splice(0);for(const {next}of batch)Object.assign(p.state,typeof next === 'function' ? next(p.state) : next);
   for(const {done}of batch)done?.();
  });}},
  lib:{serializeLabLegacyConnection,labProviderRetirementFailure,EV3_PERIPHERAL_ID:'virtual-ev3',async connectVirtualHub(){events.push('connect');await connect()},
   async connectVirtualSpike(){events.push('connect');await connect()}},
  async connectRadioHub(){events.push('connect');await connect()},
  text:{},t:(_key,{error}={})=>error};
 return {p,events,run:options=>kind==='radio'?methods[kind].call(p,radio,options):methods[kind].call(p,options)};
};
test('pause stops a Classic Bluetooth program before releasing the model', async () => {
    const {p, events} = fixture('bt');
    p.spikeLoaded = () => false;
    p.hubExtension = () => null;
    p.props.vm.stopAll = () => events.push('stopAll');
    p.hub.backend = {cancel: () => events.push('cancel motors')};
    pause.call(p);
    await tick();
    assert.deepEqual(events, ['stopAll', 'cancel motors', 'stopClock']);
    assert.equal(p.state.status, 'paused');
});
test('public start resumes a connected paused virtual SPIKE without reconnecting or clearing holds',async()=>{
 const {p,events,run}=fixture('spike');p.state.status='paused';
 const motors=[{mode:'hold',target:12},{mode:'hold',target:-4}];
 p.hub.data={simulationEnabled:true,connected:true};p.hub.motors=motors;
 p.props.vm.getPeripheralIsConnected=id=>id==='spikeprime';p.run=run;
 await apiStart.call(p);await tick();
 assert.deepEqual(events,['startClock']);assert.equal(p.state.status,'running');
 assert.deepEqual(motors,[{mode:'hold',target:12},{mode:'hold',target:-4}]);
});
test('public start retains ordinary admission for fresh, disconnected and non-SPIKE routes',async()=>{
 for(const change of [p=>p.state.status='ready',p=>p.state.manualOverride=true,p=>p.session.lockstep=true,
  p=>p.hub.data.simulationEnabled=false,p=>p.hub.data.connected=false,p=>p.spikeLoaded=()=>false,
  p=>p.rcxHub=()=>({}),p=>p.radioHub=()=>({}),p=>p.btProfile=()=> 'ev3',
  p=>p.props.vm.getPeripheralIsConnected=()=>false]){
  const {p,events}=fixture('spike');p.state.status='paused';p.hub.data={simulationEnabled:true,connected:true};
  p.props.vm.getPeripheralIsConnected=()=>true;const admissions=[];p.run=async options=>admissions.push(options);
  change(p);await apiStart.call(p);assert.deepEqual(events,[]);assert.deepEqual(admissions,[{greenFlag:false}]);
 }
});
test('toolbar Run still reconnects and starts a new program from a paused virtual scene',async()=>{
 const {p,events,run}=fixture('spike');p.state.status='paused';
 p.hub.data={simulationEnabled:true,connected:true};p.props.vm.getPeripheralIsConnected=()=>true;
 await run();await tick();assert.deepEqual(events,['stopClock','connect','startClock','greenFlag']);
});
for(const kind of ['bt','radio','spike']){
 test(`${kind}: a fast connection starts clock and program after the actual React commit`,async()=>{
  const {p,events,run}=fixture(kind);await run();await tick();
  assert.equal(p.state.status,'running');assert.deepEqual(events,['stopClock','connect','startClock','greenFlag']);
 });
 test(`${kind}: greenFlag false starts only the clock`,async()=>{
  const {events,run}=fixture(kind);await run({greenFlag:false});await tick();
  assert.deepEqual(events,['stopClock','connect','startClock']);
 });
 for(const replacement of [false,true])test(`${kind}: ${replacement?'model replacement':'Stop'} during connection cannot revive the run`,async()=>{
  const d=deferred(),{p,events,run}=fixture(kind,()=>d.promise),operation=run();await tick();await tick();
  assert.ok(events.includes('connect'));
  if(replacement)p.session={};else p.setState({status:'paused'});
  await tick();d.resolve();await operation;await tick();
  assert.ok(!events.includes('startClock'));assert.ok(!events.includes('greenFlag'));
 });
 test(`${kind}: Stop before the running commit prevents connection and startup`,async()=>{
  const {p,events,run}=fixture(kind),operation=run();p.setState({status:'paused'});await operation;await tick();
  assert.equal(p.state.status,'paused');assert.deepEqual(events,['stopClock']);
 });
 test(`${kind}: a replaced model cannot receive an old connection error`,async()=>{
  const d=deferred(),{p,events,run}=fixture(kind,()=>d.promise),operation=run();await tick();await tick();
  p.session={};p.state.message='new scene';d.reject(Error('old connection failed'));await operation;await tick();
  assert.equal(p.state.message,'new scene');assert.ok(!events.includes('startClock'));assert.ok(!events.includes('greenFlag'));
 });
 test(`${kind}: a current connection failure preserves the established route behavior`,async()=>{
  const {p,events,run}=fixture(kind,async()=>{throw Error('connection refused')});await run();await tick();
  assert.equal(p.state.message,'connection refused');
  assert.equal(p.state.status,kind==='bt'?'running':'paused');
  assert.equal(events.includes('startClock'),kind==='bt');assert.equal(events.includes('greenFlag'),kind==='bt');
 });
}

for(const kind of ['bt','radio','spike']){
 test(`${kind}: a newer Run owns startup even after an older connection completes`,async()=>{
  const d=deferred();let calls=0;
  const {p,events,run}=fixture(kind,()=>++calls===1?d.promise:Promise.resolve()),old=run();
  await tick();await tick();p.setState({status:'paused'});await tick();
  let newerDone=false;const newer=run().then(()=>{newerDone=true});await tick();
  assert.equal(newerDone,false,'the newest Run waits for older provider work to retire');
  assert.equal(events.filter(e=>e==='greenFlag').length,0);
  d.resolve();await old;await newer;await tick();
  assert.equal(events.filter(e=>e==='greenFlag').length,1);assert.equal(events.filter(e=>e==='startClock').length,1);
 });
 test(`${kind}: manual Drive cannot be replaced by a pending program connection`,async()=>{
  const d=deferred(),{p,events,run}=fixture(kind,()=>d.promise),operation=run();
  await tick();await tick();p.setState({status:'running',manualOverride:true});await tick();
  d.resolve();await operation;await tick();
  assert.ok(!events.includes('startClock'));assert.ok(!events.includes('greenFlag'));
 });
 test(`${kind}: model replacement before the React commit prevents connection`,async()=>{
  const {p,events,run}=fixture(kind),operation=run();p.session={};await operation;await tick();
  assert.deepEqual(events,['stopClock']);
 });
}

for(const kind of ['bt','radio','spike'])test(`${kind}: VM replacement during a provider wait cannot start either VM`,async()=>{
 const d=deferred(),{p,events,run}=fixture(kind,()=>d.promise),old=run();
 await tick();await tick();assert.ok(events.includes('connect'));
 const replacementFlags=[];
 p.props.vm={runtime:{peripheralExtensions:{}},greenFlag(){replacementFlags.push('flag')}};
 d.resolve();await old;await tick();
 assert.ok(!events.includes('startClock'));
 assert.ok(!events.includes('greenFlag'));
 assert.deepEqual(replacementFlags,[]);
});

test('a successful retry clears the previous virtual hub connection error', async () => {
    let calls = 0;
    const {p, events, run} = fixture('spike', async () => {
        if (++calls === 1) throw Error('connection refused');
    });
    await run();
    await tick();
    assert.equal(p.state.message, 'connection refused');
    await run();
    await tick();
    assert.equal(p.state.message, '');
    assert.equal(p.state.status, 'running');
    assert.equal(events.filter(event => event === 'greenFlag').length, 1);
});

const stockRadio = (scan, overrides = {}, isCurrent = () => true) => {
    const runtime = new EventEmitter();
    const host = {};
    const hub = {};
    const vm = {
        runtime,
        getPeripheralIsConnected: () => false,
        scanForPeripheral: () => scan(runtime, () => host.__brickwrightChooseVirtualBluetooth([{hubState: hub}])),
        connectPeripheral () {},
        ...overrides
    };
    const pane = {
        props: {vm},
        lib: {connectVirtualHub: options => connectVirtualHub({...options, host, timeoutMs: 0})}
    };
    return {runtime, open: () => connectRadioHub.call(pane, hub, 'boost', isCurrent)};
};

test('a stock radio scan with no devices reaches the connection deadline and drops its listener', async () => {
    const {runtime, open} = stockRadio(() => {});
    let completed = false;
    const outcome = assert.rejects(open(), /No connection from boost/).then(() => {completed = true;});
    await tick();
    const expiredBeforeAnyList = completed;
    // Release the old implementation too, so the baseline fails without leaving live work.
    if (!completed) runtime.emit('PERIPHERAL_LIST_UPDATE', {late: {}});
    await outcome;
    assert.equal(expiredBeforeAnyList, true);
    assert.equal(runtime.listenerCount('PERIPHERAL_LIST_UPDATE'), 0);
});

test('a failed stock radio scan drops its peripheral listener', async () => {
    const {runtime, open} = stockRadio(() => {throw Error('scan refused');});
    await assert.rejects(open(), /scan refused/);
    assert.equal(runtime.listenerCount('PERIPHERAL_LIST_UPDATE'), 0);
});

test('a stock radio scan ignores an empty list and connects once to a discovered hub', async () => {
    const devices = [];
    const {runtime, open} = stockRadio((emitter, choose) => {
        choose();
        emitter.emit('PERIPHERAL_LIST_UPDATE', {});
        emitter.emit('PERIPHERAL_LIST_UPDATE', {virtual: {}});
        emitter.emit('PERIPHERAL_LIST_UPDATE', {virtual: {}});
    }, {
        getPeripheralIsConnected: () => devices.length > 0,
        connectPeripheral: (...args) => devices.push(args)
    });
    await open();
    assert.deepEqual(devices, [['boost', 'virtual']]);
    assert.equal(runtime.listenerCount('PERIPHERAL_LIST_UPDATE'), 0);
});

test('a replaced stock radio run cannot connect a pad discovered by its old scan', async () => {
    let current = true;
    const devices = [];
    const {runtime, open} = stockRadio((emitter, choose) => {
        choose();
        current = false;
        emitter.emit('PERIPHERAL_LIST_UPDATE', {old: {}});
    }, {
        getPeripheralIsConnected: () => devices.length > 0,
        connectPeripheral: (...args) => devices.push(args)
    }, () => current);
    await assert.rejects(open(), {name: 'AbortError'});
    assert.deepEqual(devices, []);
    assert.equal(runtime.listenerCount('PERIPHERAL_LIST_UPDATE'), 0);
});

for (const kind of ['bt', 'radio', 'spike']) {
    test(`${kind}: a block API stop retires a connection before the paused commit`, async () => {
        const apiStop = method('    apiStop (', '    /** A motor was told', 'apiStop');
        const connection = deferred();
        const {p, events, run} = fixture(kind, () => connection.promise);
        const running = run();
        await tick();
        assert.equal(p.state.status, 'running');
        assert.ok(events.includes('connect'));
        apiStop.call(p);
        assert.equal(p.state.status, 'running', 'React has queued the pause but has not committed it');
        connection.resolve();
        await running;
        await tick();
        assert.equal(p.state.status, 'paused');
        assert.ok(!events.includes('startClock'));
        assert.ok(!events.includes('greenFlag'));
    });
}

for (const kind of ['bt', 'radio', 'spike']) {
    test(`${kind}: a replacement runtime cannot receive the queued running state`, async () => {
        const {p, events, run} = fixture(kind);
        const running = run();
        p.props.vm.runtime = {};
        p.state.message = 'Replacement runtime';
        await running;
        assert.equal(p.state.status, 'ready');
        assert.equal(p.state.message, 'Replacement runtime');
        assert.deepEqual(events, ['stopClock']);
    });

    test(`${kind}: replacement of the runtime inside the same VM retires its outstanding connection`, async () => {
        const connection = deferred();
        const {p, events, run} = fixture(kind, () => connection.promise);
        const running = run();
        await tick();
        assert.ok(events.includes('connect'));
        p.props.vm.runtime = {};
        connection.resolve();
        await running;
        assert.deepEqual(events, ['stopClock', 'connect']);
    });

    test(`${kind}: retiring a Run during clock admission prevents the green flag`, async () => {
        const {p, events, run} = fixture(kind);
        const apiStop = method('    apiStop (', '    /** A motor was told', 'apiStop');
        p.startClock = () => {
            events.push('startClock');
            apiStop.call(p);
        };
        await run();
        await tick();
        assert.equal(p.state.status, 'paused');
        assert.deepEqual(events, ['stopClock', 'connect', 'startClock', 'stopClock']);
    });

    test(`${kind}: a scene replaced during old clock cleanup never starts a connection`, async () => {
        const {p, events, run} = fixture(kind);
        p.stopClock = () => {
            events.push('stopClock');
            p.session = {};
        };
        await run();
        await tick();
        assert.equal(p.state.status, 'ready');
        assert.deepEqual(events, ['stopClock']);
    });

    test(`${kind}: a program being replaced while connecting cannot start its old green flag`, async () => {
        const connection = deferred();
        const {p, events, run} = fixture(kind, () => connection.promise);
        const running = run();
        await tick();
        assert.ok(events.includes('connect'));
        p.state.programLoading = true;
        connection.resolve();
        await running;
        assert.deepEqual(events, ['stopClock', 'connect']);
    });
}

for (const kind of ['bt', 'radio']) {
    test(`${kind}: changing the selected radio during connection refuses the old Run`, async () => {
        const connection = deferred();
        const {p, events, run} = fixture(kind, () => connection.promise);
        const running = run();
        await tick();
        assert.ok(events.includes('connect'));
        if (kind === 'bt') p.btProfile = () => 'nxt';
        else p.radioHub = () => ({protocol: 'test-radio'});
        connection.resolve();
        await running;
        assert.deepEqual(events, ['stopClock', 'connect']);
    });
}

test('connected SPIKE block Start does not resume a replacement project after installing its clock', async () => {
    const {p, events} = fixture('spike');
    p.state.status = 'paused';
    p.hub.data = {simulationEnabled: true, connected: true};
    p.props.vm.getPeripheralIsConnected = () => true;
    p.startClock = () => {
        events.push('startClock');
        p.props.vm.runtime = {};
    };
    await apiStart.call(p);
    await tick();
    assert.equal(p.state.status, 'paused');
    assert.deepEqual(events, ['startClock']);
});

test('a clock is installed only with the runtime and scene that supplied its initial sample', () => {
    const start = method('    startClock ()', '    /** Back to wall time', 'startClock');
    const {p, events} = fixture('spike');
    p.record = () => {
        events.push('record');
        p.session = {};
    };
    p.clock = {install: () => events.push('install')};
    start.call(p);
    assert.deepEqual(events, ['record']);
});

test('a replacement RCX never inherits the running state from a previous hub', async () => {
    const runRcx = method('    runRcx ()', '    /** An NQC example', 'runRcx');
    const {p, events} = fixture('spike');
    let hub = {status: 'idle', run () {
        events.push('rcxRun');
        hub = {status: 'idle'};
    }};
    p.rcxHub = () => hub;
    runRcx.call(p);
    await tick();
    assert.equal(p.state.status, 'ready');
    assert.deepEqual(events, ['stopClock', 'rcxRun']);
});
