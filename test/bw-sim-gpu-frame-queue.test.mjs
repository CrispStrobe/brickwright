import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4, Vector2, Vector3} from 'three';
import {createGpuFrameQueue} from '../overlay/scratch-gui/src/lib/bw-sim/view/gpu-frame-queue.js';
function context() {
    let next=0;
    return {SYNC_STATUS:1,SIGNALED:2,UNSIGNALED:0,SYNC_GPU_COMMANDS_COMPLETE:3,signaled:false,lost:false,deleted:[],flushed:0,
        flush(){this.flushed++;},
        fenceSync(){return ++next;},deleteSync(f){this.deleted.push(f);},
        getSyncParameter(){return this.signaled?2:0;},isContextLost(){return this.lost;}};
}
const source=readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-sim/view/sim-view3d.js',import.meta.url),'utf8');
const renderMethod=source.slice(source.indexOf('    const render = (snapshot'),source.indexOf('    const dispose = () =>',source.indexOf('    const render = (snapshot')));
const resizeStart = source.indexOf('    let needsInitialFit =');
const resizeMethod = source.slice(resizeStart, source.indexOf('    // Follow the chassis', resizeStart));
const frameState=source.slice(source.indexOf('    let drawnBodies'),source.indexOf("    controls.addEventListener('change'"));
function view(gl,{now,pens=null,drawingPreview=null,dimensions={clientWidth:100,clientHeight:100}, frameAspect=1, follow=false,
    baselineSize=[100,100], sensorsShown=false}={}) {
    const queue=createGpuFrameQueue(gl,now),drawn=[],overlays=[],matrixUpdates=[],sensorUpdates=[];
    const rays={visible:false};
    let pose=null,shown=true;
    const noop=()=>{};
    const sizes=[],browserWindow={devicePixelRatio:1},projections=[],fits=[];
    let [width,height]=baselineSize;
    let ratio=1,presented=null;
    const renderer={getSize:()=>({x:width,y:height}),getPixelRatio:()=>ratio,
        setPixelRatio:r=>{ratio=r;presented=null;},
        setSize:(w,h)=>{width=w;height=h;presented=null;sizes.push([w,h]);},
        render:scene=>{scene.updateMatrixWorld();drawn.push(pose);presented=pose;}};
    const camera={position: new Vector3(), aspect: frameAspect, updateMatrixWorld:noop,
        updateProjectionMatrix(){projections.push(this.aspect);},matrixWorld:{elements:new Float64Array(16)}};
    const controls={target: new Vector3(), update: noop};
    const scope={gpuFrames:queue,container:dimensions,window:browserWindow,rays,sensorsShown,sensorItems:sensorsShown?[{}]:[],renderer,
        Vector2,Vector3,resetCamera:()=>fits.push(camera.aspect),applySnapshot:(_b,s)=>{pose=s.pose;},
        built:{scene:{updateMatrixWorld:()=>matrixUpdates.push(pose)}},chainMotion:null,simBelts:null,pens,
        drawingPreview,simRopes:null,simHoses:null,followPartId:follow === 'part' ? 'gripper' : null,
        partCentre:() => () => new Vector3(pose, pose * 2, 0), followFrame:null,
        massCentre:()=>follow ? new Vector3(pose, pose * 2, 0) : null,modelBox:()=>({getCenter:()=>null}),
        camera,controls,updateSensors:()=>{if(rays.visible) sensorUpdates.push(pose);},pulse:{tick:noop,count:0},insight:{update:noop},
        measurementRows:()=>shown?[{pose}]:[],measurementOverlay:{update:rows=>overlays.push(rows.map(r=>r.pose))}};
    const {render,resize}=new Function(...Object.keys(scope),`let dirty=true,followed=null;${resizeMethod}${frameState}${renderMethod}return {render,resize};`)(...Object.values(scope));
    return{render:(snapshot,options)=>render({bodies:[snapshot.pose],...snapshot},options),resize,drawn,queue,overlays,matrixUpdates,dimensions,browserWindow,sizes,camera,controls,projections,fits,rays,sensorUpdates,get presented(){return presented;},hideMeasurements:()=>{shown=false;}};
}
test('a pixel-ratio-only resize redraws an otherwise unchanged on-demand scene',()=>{
    const gl=context(),v=view(gl);
    v.render({pose:1});gl.signaled=true;
    v.browserWindow.devicePixelRatio=2;
    v.render({pose:1});
    assert.deepEqual(v.sizes,[],'logical dimensions did not change');
    assert.deepEqual(v.drawn,[1,1],'a cleared backing buffer gets a replacement frame');
    assert.equal(v.presented,1);
});
test('the public resize API defers a busy buffer and keeps the following frame dirty',()=>{
    const gl=context(),v=view(gl);
    v.render({pose:1});v.browserWindow.devicePixelRatio=2;
    assert.equal(v.resize(),null,'external resize respects the pending frame');
    assert.equal(v.presented,1);
    gl.signaled=true;
    assert.equal(v.resize(),true,'external resize reports a backing-buffer change');
    assert.equal(v.presented,null);
    v.render({pose:1});
    assert.deepEqual(v.drawn,[1,1],'external resize leaves the next ordinary frame dirty');
    assert.equal(v.resize(),false,'an unchanged resize leaves the buffer intact');
});
test('a layout resize retains the displayed paused frame until the GPU admits its replacement',()=>{
    const gl=context(),v=view(gl);
    v.render({pose:1});
    v.dimensions.clientHeight=80;
    v.render({pose:2});v.render({pose:3});
    assert.deepEqual(v.sizes,[],'a pending frame prevents destructive canvas resizing');
    assert.equal(v.presented,1,'the old frame remains visible while its fence is pending');
    gl.signaled=true;v.render({pose:4});
    assert.deepEqual(v.sizes,[[100,80]],'resize once when a new frame can be submitted');
    assert.deepEqual(v.drawn,[1,4],'render the latest pose even when the on-demand scene otherwise stayed unchanged');
    assert.equal(v.presented,4);
});
test('the actual Simulate render method coalesces a busy GPU to the latest physical pose',()=>{
    const gl=context(),v=view(gl);
    for(let pose=0;pose<40;pose++)v.render({pose});
    assert.deepEqual(v.drawn,[0],'one frame in flight, no stale-pose backlog');
    assert.deepEqual(v.overlays,[[0]],'measurement labels stay with the rendered pose while the GPU is busy');
    assert.equal(v.queue.pending,1);
    gl.signaled=true;v.render({pose:40});
    assert.deepEqual(v.drawn,[0,40],'draw the latest pose when the GPU finishes');
    assert.deepEqual(v.overlays,[[0],[40]],'measurement labels advance with the newly drawn pose');
    assert.deepEqual(v.matrixUpdates,[0,40],'only Three.js traverses the whole scene, once for each drawn pose');
});
test('an unchanged on-demand scene can hide measurement labels without another GPU submission',()=>{
    const gl=context(),v=view(gl);
    v.render({pose:1});v.hideMeasurements();v.render({pose:1});
    assert.deepEqual(v.drawn,[1]);assert.deepEqual(v.overlays,[[1],[]]);
    assert.equal(v.queue.pending,1,'visibility changes do not create an extra frame fence');
});
test('idle draws are skipped and a pending pose can return to the drawn pose',()=>{
    const gl=context(),v=view(gl);
    v.render({pose:1});
    v.render({pose:2}); // GPU still has pose 1 in flight.
    gl.signaled=true;
    v.render({pose:1});
    assert.deepEqual(v.drawn,[1]);
    v.render({pose:2});
    assert.deepEqual(v.drawn,[1,2]);
});
test('forced captures retain one covering fence and release it on disposal',()=>{
    const gl=context(),v=view(gl);v.render({pose:0});v.dimensions.clientHeight=80;v.render({pose:1},{force:true});
    assert.deepEqual(v.drawn,[0,1]);assert.equal(v.queue.pending,1);assert.deepEqual(gl.deleted,[1]);
    assert.deepEqual(v.sizes,[[100,80]],'forced rendering can resize and submit a replacement immediately');
    v.queue.dispose();assert.equal(v.queue.pending,0);assert.deepEqual(gl.deleted,[1,2]);
});
test('lost contexts discard handles without invalid deletion; WebGL without fences keeps rendering',()=>{
    const gl=context(),q=createGpuFrameQueue(gl);q.submitted();gl.lost=true;
    assert.equal(q.busy(),false);q.dispose();assert.deepEqual(gl.deleted,[]);
    const legacy=context();delete legacy.fenceSync;const v=view(legacy);
    v.render({pose:1});v.render({pose:2});assert.deepEqual(v.drawn,[1,2]);assert.equal(v.queue.pending,0);
});

test('a stalled fence releases the newest pose and keeps fallback frames paced', () => {
    let time=0;
    const gl=context(),v=view(gl,{now:()=>time});
    v.render({pose:1});
    assert.equal(gl.flushed,1,'submit the fence to the driver');
    time=500;
    v.render({pose:2});
    assert.deepEqual(v.drawn,[1]);
    time=751;
    v.render({pose:3});
    assert.deepEqual(v.drawn,[1,3]);
    assert.deepEqual(gl.deleted,[],'the stalled fence stays as a probe: a slow GPU signals it late');
    assert.equal(v.queue.pending,0);
    time=800;
    v.render({pose:4});
    time=2252;
    v.render({pose:5});
    assert.deepEqual(v.drawn,[1,3],'while the probe is out, a fallback frame waits twice as long as the probe has been out (751 ms)');
    time=2254;
    v.render({pose:6});
    assert.deepEqual(v.drawn,[1,3,6]);
    assert.equal(gl.flushed,1,'a driver with a stuck fence does not get another');
    time=6761;
    v.render({pose:7});
    assert.deepEqual(v.drawn,[1,3,6],'twice the 2,254 ms the probe has now been out');
    time=6763;
    v.render({pose:7});
    assert.deepEqual(v.drawn,[1,3,6,7]);
    time=11762;
    v.render({pose:8});
    time=11764;
    v.render({pose:8});
    assert.deepEqual(v.drawn,[1,3,6,7,8],'the wait is capped at 5 s, not twice the 6.8 s the probe has been out');
    assert.deepEqual(gl.deleted,[],'still a probe: a slow GPU may yet signal it');
    time=30001;
    v.render({pose:9});
    assert.deepEqual(gl.deleted,[1],'a probe unsignalled for 30 s is a stuck driver: dropped');
    assert.deepEqual(v.drawn,[1,3,6,7,8,9]);
    time=30051;
    v.render({pose:10});
    time=30102;
    v.render({pose:11});
    assert.deepEqual(v.drawn,[1,3,6,7,8,9,11],'and fallback frames are paced every 100 ms from then on');
});

test('a slow GPU that signals its stalled fence late gets fence pacing back, with a timeout that fits it', () => {
    let time=0;
    const gl=context();
    let signaledFences=new Set();
    gl.getSyncParameter=f=>signaledFences.has(f)?2:0;
    const q=createGpuFrameQueue(gl,()=>time);
    q.submitted();
    time=751;
    assert.equal(q.busy(),false,'a fence past the timeout no longer holds frames back');
    assert.deepEqual(gl.deleted,[]);
    q.submitted();
    time=800;
    assert.equal(q.busy(),true,'paced while the probe is out');
    assert.equal(gl.flushed,1,'no new fence while falling back');
    time=900;
    assert.equal(q.busy(),true,'not every 100 ms: each fallback frame is a whole frame queued behind the probe');
    time=2253;
    assert.equal(q.busy(),false,'the next one waits twice as long as the probe had been out (751 ms)');
    q.submitted();time=4000;
    assert.equal(q.busy(),true,'and backs off further while the probe stays out');
    signaledFences.add(1);
    time=4900;
    assert.equal(q.busy(),false,'the probe signalled: a slow GPU, not a stuck one');
    assert.deepEqual(gl.deleted,[1]);
    q.submitted();
    assert.equal(gl.flushed,2,'fences are used again');
    assert.equal(q.pending,1);
    time=4900+5000;
    assert.equal(q.busy(),true,'a 5 s frame is now within the timeout (twice the 4.9 s the probe took)');
    signaledFences.add(2);
    assert.equal(q.busy(),false);
    assert.deepEqual(gl.deleted,[1,2]);
    q.submitted();
    time+=10000;
    assert.equal(q.busy(),false,'a fence stuck past the raised timeout still falls back');
    q.dispose();
    assert.deepEqual(gl.deleted,[1,2,3],'dispose releases the probe');
});

test('a driver that refuses a fence still presents future poses', () => {
    let time=0;
    const gl=context();
    gl.fenceSync=()=>null;
    const v=view(gl,{now:()=>time});
    v.render({pose:1});
    time=40;v.render({pose:2});
    time=140;v.render({pose:3});
    assert.deepEqual(v.drawn,[1,3]);
    assert.deepEqual(gl.deleted,[]);
});

test('the Simulate renderer applies replay poses while making the drawing update display-only', () => {
    const ink = [];
    const gl = context();
    const v = view(gl, {pens: {update: options => ink.push(options?.sampleInk)}});
    v.render({pose: 8}, {sampleInk: false});
    gl.signaled = true;
    v.render({pose: 9});
    assert.deepEqual(v.drawn, [8, 9]);
    assert.deepEqual(ink, [false, true]);
});

test('the SVG drawing preview keeps updating while GPU work and resize are deferred', () => {
    const gl = context();
    let updates = 0;
    const v = view(gl, {drawingPreview: {update: () => updates++}});
    v.render({pose: 0});
    v.render({pose: 1});
    v.dimensions.clientHeight = 120;
    v.render({pose: 2});
    assert.deepEqual(v.drawn, [0]);
    assert.equal(updates, 3);
});

const paneSource = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx', import.meta.url), 'utf8');
const paneMethod = (name, end) => {
    const start = paneSource.indexOf(`    ${name} (`);
    const stop = paneSource.indexOf(end, start);
    assert.ok(start >= 0 && stop > start);
    return new Function(`return ({${paneSource.slice(start, stop)}}).${name};`)();
};

test('replay rendering and forced measurement refreshes stay on the selected frame without drawing new ink', () => {
    const renderScene = paneMethod('renderScene', '    // ---- Simulate:');
    const refreshMeasurements = paneMethod('refreshMeasurements', '    /** The Readings');
    const live = {id: 'live'}, past = {id: 'past'};
    const frames = [];
    const session = {viewSnapshot: () => live};
    const pane = {state: {replayAt: 0}, replay: {session, frames: [{snapshot: past}]}, renderScene, setState () {},
        session, view: {render: (...args) => frames.push(args)}};
    pane.renderScene();
    refreshMeasurements.call(pane);
    pane.state.replayAt = null;
    pane.renderScene();
    refreshMeasurements.call(pane);
    assert.deepEqual(frames, [
        [past, {force: false, replaying: true, sampleInk: false}], [past, {force: true, replaying: true, sampleInk: false}],
        [live, {force: false, replaying: false, sampleInk: true}], [live, {force: true, replaying: false, sampleInk: false}]
    ]);
});

test('a stale replay index after resetting the recording never samples live geometry into ink', () => {
    const renderScene = paneMethod('renderScene', '    // ---- Simulate:');
    const poses = [];
    renderScene.call({state: {replayAt: 5}, replay: {frames: []}, session: {viewSnapshot: () => 6},
        view: {render: (...args) => poses.push(args)}});
    assert.deepEqual(poses, [[6, {force: false, replaying: true, sampleInk: false}]]);
});

test('drawing challenges use world floor ink and exclude strokes from moving paper', () => {
    const challengeObservation = paneMethod('challengeObservation', '    judgeChallenge');
    const drawing = [[[0, 0], [1, 0]]];
    const pane = {
        state: {mat: 'plain'},
        lib: {createMat: () => ({obstacles: []})},
        api: {parts: () => []},
        view: {
            floorPenStrokes: () => drawing,
            penStrokes: () => assert.fail('mixed drawing frames must not be used by a floor challenge')
        }
    };
    assert.deepEqual(challengeObservation.call(pane, 1).drawing, drawing);
});

test('a newly attached camera uses the aspect of an already-sized reusable canvas', () => {
    const gl = context();
    const v = view(gl, {dimensions: {clientWidth: 75, clientHeight: 150}, baselineSize: [75, 150]});
    v.render({pose: 0});
    assert.deepEqual(v.sizes, [], 'the renderer already has the right dimensions');
    assert.deepEqual(v.projections, [0.5], 'the new camera still needs its projection sized');
});

test('the first visible Simulate viewport fits the model once after a hidden mount', () => {
    const gl = context();
    const v = view(gl, {dimensions: {clientWidth: 0, clientHeight: 150}});
    v.render({pose: 0});
    assert.deepEqual(v.fits, []);
    gl.signaled = true;
    v.dimensions.clientWidth = 100;
    v.render({pose: 0});
    assert.deepEqual(v.fits, [100 / 150]);
    v.dimensions.clientWidth = 105;
    v.render({pose: 0});
    assert.deepEqual(v.fits, [100 / 150], 'later resize must not reset a chosen camera view');
});

test('an explicitly followed part carries the camera vertically while chassis auto-follow stays level', () => {
    for (const [mode, height] of [['part', 4], ['chassis', 0]]) {
        const gl = context();
        gl.signaled = true;
        const v = view(gl, {follow: mode});
        v.render({pose: 0});
        v.render({pose: 2});
        assert.deepEqual(v.camera.position.toArray(), [2, height, 0]);
        assert.deepEqual(v.controls.target.toArray(), [2, height, 0]);
    }
});

const buildSource = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-sim/editor/editor-view3d.js', import.meta.url), 'utf8');
const buildFrameSource = buildSource.slice(buildSource.indexOf('    const drawSize = new Vector2();'),
    buildSource.indexOf('    const dispose = () => {', buildSource.indexOf('    const drawSize = new Vector2();')));
const buildView = (gl, now) => {
    const sizes = [], drawn = [], fits = [];
    let width = 100, height = 100, ratio = 1;
    const container = {clientWidth: 100, clientHeight: 100};
    const renderer = {getContext: () => gl, getSize: () => ({x: width, y: height}), getPixelRatio: () => ratio,
        setPixelRatio: next => { ratio = next; }, setSize: (w, h) => { sizes.push([w, h]); width = w; height = h; },
        render: () => drawn.push([width, height])};
    const camera = {aspect: 1, updateProjectionMatrix () {}, updateMatrixWorld () {},
        matrixWorld: new Matrix4(), projectionMatrix: new Matrix4()};
    const noop = () => {};
    const scope = {
        createGpuFrameQueue: context => createGpuFrameQueue(context, now), renderer, camera, container,
        window: {devicePixelRatio: 1}, Vector2, Matrix4,
        frameModel: () => fits.push(camera.aspect), cameraTouched: false, stepCamera: noop, fitGizmo: noop,
        preview: null, transformReadout: {dataset: {}}, s: {updateMatrixWorld: noop}, insight: {update: noop},
        placeMeasureLabel: noop, drawViewCube: noop
    };
    const API = new Function(...Object.keys(scope),
        `let dirty=true; const invalidate=()=>{dirty=true;};${buildFrameSource} return {render, resize, gpuFrames};`)(...Object.values(scope));
    return {...API, sizes, drawn, fits, container};
};

test('Build defers resizing the visible buffer while a frame is in flight, then draws the newest size', () => {
    const gl = context();
    const v = buildView(gl);
    assert.equal(v.render(), true);
    v.container.clientWidth = 120;
    assert.equal(v.resize(), null);
    assert.equal(v.render(), false);
    assert.deepEqual(v.sizes, []);
    v.container.clientWidth = 160;
    gl.signaled = true;
    assert.equal(v.render(), true);
    assert.deepEqual(v.sizes, [[160, 100]]);
    assert.deepEqual(v.drawn, [[100, 100], [160, 100]]);
    assert.deepEqual(v.fits, [1.6]);
});

test('Build uses paced rendering if a GPU fence stalls instead of freezing its canvas', () => {
    let now = 0;
    const gl = context();
    const v = buildView(gl, () => now);
    assert.equal(v.render(), true);
    v.container.clientWidth = 120;
    now = 749;
    assert.equal(v.render(), false);
    now = 751;
    assert.equal(v.render(), true);
    assert.deepEqual(v.sizes, [[120, 100]]);
    assert.deepEqual(gl.deleted, [], 'the stalled fence is kept as a probe');
    v.container.clientWidth = 130;
    now = 800;
    assert.equal(v.render(), false);
    now = 852;
    assert.equal(v.render(), false, 'paced by how long the probe has been out, not every 100 ms');
    now = 2253;
    assert.equal(v.render(), true);
    assert.equal(v.gpuFrames.pending, 0);
});

test('replay hides only live sensor rays and restores them on Now even at an identical pose', () => {
    const gl = context();
    gl.signaled = true;
    const v = view(gl, {sensorsShown: true});
    v.render({pose: 8, t: 100});
    assert.equal(v.rays.visible, true);
    assert.deepEqual(v.sensorUpdates, [8]);
    v.render({pose: 8, t: 100}, {replaying: true, sampleInk: false});
    assert.equal(v.rays.visible, false);
    assert.deepEqual(v.sensorUpdates, [8]);
    v.render({pose: 8, t: 100});
    assert.equal(v.rays.visible, true);
    assert.deepEqual(v.sensorUpdates, [8, 8]);
    assert.deepEqual(v.drawn, [8, 8, 8]);
});
