import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {ControllerPanel} from 'bw-board/controller.js';
import {ControllerExtension} from 'bw-board/controller-extension.js';
import {bindPanelToBoard} from 'bw-board/controller-binding.js';
import {clearControllerPanel,connectControllerBoard,createWidgetButtonInputs,releaseMomentaryControls,
 exampleControllerNames, installControllerLayout, retireExampleController, serializeControllerPanel} from '../overlay/scratch-gui/src/lib/controller-inputs.js';
class Events {
 listeners=new Map(); hidden=false;
 addEventListener(type,fn){if(!this.listeners.has(type))this.listeners.set(type,new Set());this.listeners.get(type).add(fn);}
 removeEventListener(type,fn){this.listeners.get(type)?.delete(fn);}
 send(type,fields={}){const e={key:'a',target:null,preventDefault(){this.defaultPrevented=true;},...fields};for(const fn of [...(this.listeners.get(type)||[])])fn(e);return e;}
}
function fixture(toggle=false){
 const panel=new ControllerPanel();panel.addWidget('key1','button',{key:'a',toggle});panel.bindToPart('key1','switch1');panel.setMode('play');
 const writes=[],binding=bindPanelToBoard(panel,{setControl:(...a)=>writes.push(a)});
 const window=new Events(),document=new Events(),inputs=createWidgetButtonInputs(panel,{window,document});
 return {panel,writes,window,document,inputs,close(){inputs.dispose();binding.dispose();}};
}

test('keyboard press/release uses the actual part binding and reserves only its assigned key',()=>{
 const f=fixture();try{
  assert.equal(f.window.send('keydown',{key:'z'}).defaultPrevented,undefined);
  assert.equal(f.window.send('keydown',{key:'A'}).defaultPrevented,true);
  assert.equal(f.panel.isPressed('key1'),true);assert.deepEqual(f.writes,[['switch1',1]]);
  f.window.send('keyup',{key:'a',ctrlKey:true,target:{closest:()=>true}});
  assert.equal(f.panel.isPressed('key1'),false);assert.deepEqual(f.writes.at(-1),['switch1',0]);
 }finally{f.close();}
});

function runtimeFixture(board = undefined) {
 const panel=new ControllerPanel(),runtime=new EventEmitter(),ext=new ControllerExtension(),writes=[];
 panel.addWidget('key1','button',{});panel.bindToPart('key1','switch1');
 panel.addWidget('trim1','slider',{min:0,max:1,value:.3});panel.bindToPart('trim1','pot1','position');
 panel.setMode('play');ext.setPanel(panel);
 const target=board===undefined?{setControl:(...args)=>writes.push(args)}:board;
 const connection=connectControllerBoard(panel,target,runtime);
 return {panel,runtime,ext,writes,connection};
}

test('a temporarily disabled button blocks pointer and shortcut input without saving the restriction', () => {
 const f=fixture(true);try{
  f.panel.setWidgetConfig('key1',{inputDisabled:true});
  f.inputs.press('key1','pointer:1');
  assert.equal(f.window.send('keydown',{key:'a'}).defaultPrevented,undefined);
  assert.equal(f.panel.isPressed('key1'),false);
  assert.deepEqual(f.writes,[]);
  assert.equal('inputDisabled' in serializeControllerPanel(f.panel).widgets[0].config,false);
  f.panel.setWidgetConfig('key1',{inputDisabled:false});
  assert.equal(f.window.send('keydown',{key:'a'}).defaultPrevented,true);
  assert.equal(f.panel.isPressed('key1'),true);
 }finally{f.close();}
});

test('program controls and saved tuning drive the circuit without a Widgets view',()=>{
 const f=runtimeFixture();try{
  assert.deepEqual(f.writes,[['switch1',0],['pot1',.3]]);
  f.ext.setWidget({NAME:'key1',VALUE:1});assert.deepEqual(f.writes.at(-1),['switch1',1]);
  f.ext.setWidget({NAME:'trim1',VALUE:.7});assert.deepEqual(f.writes.at(-1),['pot1',.7]);
 }finally{f.connection.dispose();}
});

test('program Stop releases hidden momentary inputs and keeps live tuning',()=>{
 const f=runtimeFixture();try{
  f.ext.setWidget({NAME:'key1',VALUE:1});f.ext.setWidget({NAME:'trim1',VALUE:.7});
  f.runtime.emit('PROJECT_STOP_ALL');assert.deepEqual(f.writes.at(-1),['switch1',0]);
  assert.equal(f.panel.isPressed('key1'),false);assert.equal(f.panel.getValue('trim1'),.7);
 }finally{f.connection.dispose();}
 assert.equal(f.runtime.listenerCount('PROJECT_STOP_ALL'),0);
});

test('runtime edit mode releases the old board and Play resynchronizes tuning',()=>{
 const f=runtimeFixture();try{
  f.ext.setWidget({NAME:'key1',VALUE:1});f.panel.setMode('edit');
  assert.deepEqual(f.writes.at(-1),['switch1',0]);const count=f.writes.length;
  f.ext.setWidget({NAME:'key1',VALUE:1});f.ext.setWidget({NAME:'trim1',VALUE:.7});assert.equal(f.writes.length,count);
  f.panel.setMode('play');assert.deepEqual(f.writes.slice(-2),[['switch1',0],['pot1',.7]]);
 }finally{f.connection.dispose();}
});

test('replacing a runtime board detaches the old target before synchronizing the new one',()=>{
 const f=runtimeFixture(),newWrites=[];f.ext.setWidget({NAME:'key1',VALUE:1});f.connection.dispose();
 assert.deepEqual(f.writes.at(-1),['switch1',0]);const oldCount=f.writes.length;
 const next=connectControllerBoard(f.panel,{setControl:(...args)=>newWrites.push(args)},f.runtime);
 try{f.ext.setWidget({NAME:'key1',VALUE:1});assert.deepEqual(newWrites.at(-1),['switch1',1]);assert.equal(f.writes.length,oldCount);}
 finally{next.dispose();next.dispose();}
 assert.equal(f.runtime.listenerCount('PROJECT_STOP_ALL'),0);
 const count=newWrites.length;f.ext.setWidget({NAME:'key1',VALUE:1});assert.equal(newWrites.length,count);
});

test('typing, modifier shortcuts, key repeat, hidden documents and edit mode cannot press keys',()=>{
 const f=fixture();try{
  for(const fields of [{target:{closest:()=>true}},{ctrlKey:true},{metaKey:true},{altKey:true},{repeat:true}])f.window.send('keydown',fields);
  f.document.hidden=true;f.window.send('keydown');f.document.hidden=false;
  f.panel.setMode('edit');f.window.send('keydown');
  assert.deepEqual(f.writes,[]);
 }finally{f.close();}
});

test('pointer and keyboard ownership overlap without releasing a still-held switch',()=>{
 const f=fixture();try{
  f.inputs.press('key1','pointer:4');f.window.send('keydown');f.inputs.release('key1','pointer:4');
  assert.equal(f.panel.isPressed('key1'),true);assert.deepEqual(f.writes,[['switch1',1]]);
  f.window.send('keyup');assert.equal(f.panel.isPressed('key1'),false);
  assert.deepEqual(f.writes,[['switch1',1],['switch1',0]]);
 }finally{f.close();}
});

for(const trigger of ['blur','hidden','edit','dispose'])test(`${trigger} releases the bound momentary switch and subsequent keyup is harmless`,()=>{
 const f=fixture();try{
  f.window.send('keydown');f.inputs.press('key1','pointer:4');
  if(trigger==='blur')f.window.send('blur');
  if(trigger==='hidden'){f.document.hidden=true;f.document.send('visibilitychange');}
  if(trigger==='edit')f.panel.setMode('edit');
  if(trigger==='dispose')f.inputs.dispose();
  assert.equal(f.panel.isPressed('key1'),false);assert.deepEqual(f.writes.at(-1),['switch1',0]);
  const count=f.writes.length;f.window.send('keyup');assert.equal(f.writes.length,count);
 }finally{f.close();}
});

test('toggle shortcuts latch exactly once per press and retain their intended state on blur',()=>{
 const f=fixture(true);try{
  f.window.send('keydown');f.window.send('keydown',{repeat:true});f.window.send('keyup');f.window.send('blur');
  assert.equal(f.panel.isPressed('key1'),true);f.window.send('keydown');assert.equal(f.panel.isPressed('key1'),false);
 }finally{f.close();}
});

test('clearing a faceplate releases a real part before deleting its binding',()=>{
 const f=fixture();try{
  f.window.send('keydown');clearControllerPanel(f.panel);
  assert.equal(f.panel.getWidgetNames().length,0);assert.deepEqual(f.writes.at(-1),['switch1',0]);
  const count=f.writes.length;f.window.send('keyup');assert.equal(f.writes.length,count);
 }finally{f.close();}
});

test('program Stop can release software-held momentary keys without resetting tuning or toggle settings',()=>{
 const f=fixture();try{
  f.panel.addWidget('trim1','slider',{min:0,max:1,value:.3,step:.001});f.panel.setSliderInput('trim1',.7);
  f.panel.setButtonInput('key1',true);releaseMomentaryControls(f.panel);
  assert.equal(f.panel.isPressed('key1'),false);assert.equal(f.panel.getValue('trim1'),.7);
  assert.deepEqual(f.writes.at(-1),['switch1',0]);
 }finally{f.close();}
});

test('Save/Open retains new tuning and shortcut config while held keys reopen released',()=>{
 const f=fixture();try{
  const knob=f.panel.addWidget('trim1','slider',{min:0,max:1,value:.3,step:.001});
  f.panel.setSliderInput('trim1',.7);f.window.send('keydown');
  const saved=serializeControllerPanel(f.panel),restored=ControllerPanel.fromJSON(saved);
  assert.equal(knob.config.value,.3,'saving does not change the original template');
  assert.equal(restored.getValue('trim1'),.7);assert.equal(restored.isPressed('key1'),false);
  assert.equal(restored.getWidget('key1').config.key,'a');assert.deepEqual(restored.getWidget('key1').binding,f.panel.getWidget('key1').binding);
 }finally{f.close();}
});

test('disposing removes browser listeners and does not turn a later event into input',()=>{
 const f=fixture();f.inputs.dispose();f.window.send('keydown');assert.deepEqual(f.writes,[]);
 for(const set of [...f.window.listeners.values(),...f.document.listeners.values()])assert.equal(set.size,0);
 f.close();
});

test('musical keys work while tuning a range slider, while its own navigation keys remain available',()=>{
 const f=fixture();try{
  const range={closest:selector=>selector==='input[type="range"]'?{}:null};
  f.window.send('keydown',{key:'a',target:range});assert.equal(f.panel.isPressed('key1'),true);f.window.send('keyup',{key:'a',target:range});
  f.panel.getWidget('key1').config.key='ArrowLeft';
  assert.equal(f.window.send('keydown',{key:'ArrowLeft',target:range}).defaultPrevented,undefined);assert.equal(f.panel.isPressed('key1'),false);
 }finally{f.close();}
});

test('overlapping keyboard and pointer presses latch a toggle once until both are released', () => {
    const f = fixture(true);
    try {
        f.window.send('keydown');
        f.inputs.press('key1', 'pointer:1');
        assert.equal(f.panel.isPressed('key1'), true);
        f.window.send('keyup');
        f.inputs.release('key1', 'pointer:1');
        f.inputs.press('key1', 'pointer:2');
        assert.equal(f.panel.isPressed('key1'), false);
    } finally { f.close(); }
});

test('composing text never activates a Controller shortcut', () => {
    const f = fixture();
    try {
        const event = f.window.send('keydown', {isComposing: true});
        assert.equal(event.defaultPrevented, undefined);
        assert.equal(f.panel.isPressed('key1'), false);
    } finally { f.close(); }
});

test('disabling a held button releases the circuit and permits that shortcut when re-enabled', () => {
    const f = fixture();
    try {
        f.window.send('keydown');
        f.panel.setWidgetConfig('key1', {inputDisabled: true});
        assert.equal(f.panel.isPressed('key1'), false);
        assert.deepEqual(f.writes.at(-1), ['switch1', 0]);
        f.panel.setWidgetConfig('key1', {inputDisabled: false});
        f.window.send('keydown');
        assert.equal(f.panel.isPressed('key1'), true);
    } finally { f.close(); }
});

test('renaming a held switch releases its circuit binding across the rename', () => {
    const f = fixture();
    try {
        f.window.send('keydown');
        assert.equal(f.panel.renameWidget('key1', 'renamed').name, 'renamed');
        assert.equal(f.panel.isPressed('renamed'), false);
        assert.deepEqual(f.writes.at(-1), ['switch1', 0]);
        f.window.send('keydown');
        assert.equal(f.panel.isPressed('renamed'), true);
    } finally { f.close(); }
});

test('Controller rejects entirely invalid and unsupported layouts before removing any live controls', () => {
    const panel = new ControllerPanel();
    const previous = panel.addWidget('Existing', 'button');
    const runtime = {controllerPanel: panel, stc: {controller: panel.toJSON()}};
    assert.throws(() => installControllerLayout(runtime, {version: 2, widgets: []}), /version/);
    assert.throws(() => installControllerLayout(runtime, {widgets: [
        {name: 'Prototype', type: 'constructor'}, {name: ' ', type: 'button'}, null
    ]}), /skipped/);
    assert.equal(panel.getWidget('Existing'), previous);
    assert.equal(runtime.stc.controller.widgets[0].name, 'Existing');
});

test('Controller keeps valid records of a partial layout and saves only those records', () => {
    const panel = new ControllerPanel();
    const runtime = {controllerPanel: panel, stc: {}};
    const layout = {mode: 'unsupported', hideBindings: 'false', widgets: [
        {name: 'Button', type: 'button'},
        {name: 'Button', type: 'text'},
        {name: 'Bad options', type: 'text', config: []},
        {name: 'Display', type: 'terminal'}
    ]};
    const result = installControllerLayout(runtime, layout);
    assert.equal(result.applied, true);
    assert.match(result.warning, /Button, Bad options/);
    assert.deepEqual(panel.getWidgetNames(), ['Button', 'Display']);
    assert.deepEqual(runtime.stc.controller.widgets.map(widget => widget.name), ['Button', 'Display']);
    assert.equal(panel.mode, 'edit');
    assert.equal(panel.hideBindings, false);
});

test('retiring a faceplate leaves manually added and same-name replacement widgets in Play', () => {
    const example = {id: 'faceplate', files: {controller: 'faceplate/controller.json'}};
    const panel = new ControllerPanel();
    const runtime = {controllerPanel: panel, stc: {}};
    installControllerLayout(runtime, {mode: 'play', widgets: [
        {name: 'Owned', type: 'button'}, {name: 'Replace me', type: 'text'}
    ]}, {example});
    panel.removeWidget('Replace me');
    const replacement = panel.addWidget('Replace me', 'terminal');
    panel.addWidget('My scope', 'simplevga');
    assert.deepEqual(exampleControllerNames(runtime, example), ['Owned']);
    assert.equal(retireExampleController(runtime, structuredClone(example)), true);
    assert.equal(panel.getWidget('Replace me'), replacement);
    assert.deepEqual(panel.getWidgetNames(), ['Replace me', 'My scope']);
    assert.equal(panel.mode, 'play');
    assert.deepEqual(runtime.stc.controller.widgets.map(widget => widget.name), panel.getWidgetNames());
});

test('every shipped gallery Controller layout validates and installs in Play', () => {
    const examples = new URL('../overlay/scratch-gui/examples/', import.meta.url);
    const index = JSON.parse(readFileSync(new URL('index.json', examples), 'utf8'));
    const paths = new Set(index.map(entry => entry.files?.controller).filter(Boolean));
    assert.ok(paths.size >= 17);
    for (const path of paths) {
        const panel = new ControllerPanel();
        const layout = JSON.parse(readFileSync(new URL(path, examples), 'utf8'));
        const runtime = {controllerPanel: panel, stc: {}};
        assert.deepEqual(installControllerLayout(runtime, layout, {required: true}), {applied: true, warning: ''}, path);
        assert.equal(panel.mode, 'play', path);
        assert.deepEqual(panel.getWidgetNames(), layout.widgets.map(widget => widget.name), path);
    }
});

test('Controller global shortcuts release by physical key after the typed character changes', () => {
    const f = fixture();
    try {
        f.panel.setWidgetConfig('key1', {key: '!'});
        f.window.send('keydown', {code: 'Digit1', key: '!', shiftKey: true});
        assert.equal(f.panel.isPressed('key1'), true);
        f.window.send('keyup', {code: 'Digit1', key: '1'});
        assert.deepEqual(f.writes, [['switch1', 1], ['switch1', 0]]);
    } finally { f.close(); }
});

test('two physical keys with the same shortcut remain independent', () => {
    const f = fixture();
    try {
        f.panel.setWidgetConfig('key1', {key: '1'});
        f.window.send('keydown', {code: 'Digit1', key: '1'});
        f.window.send('keydown', {code: 'Numpad1', key: '1'});
        f.window.send('keyup', {code: 'Digit1', key: '1'});
        assert.equal(f.panel.isPressed('key1'), true);
        f.window.send('keyup', {code: 'Numpad1', key: '1'});
        assert.deepEqual(f.writes, [['switch1', 1], ['switch1', 0]]);
    } finally { f.close(); }
});

test('project Stop centers a D-pad bound to a board part with Widgets closed', () => {
    const panel = new ControllerPanel();
    const runtime = new EventEmitter();
    const writes = [];
    panel.addWidget('pad', 'dpad');
    panel.bindToPart('pad', 'pan', 'x');
    panel.setMode('play');
    const connection = connectControllerBoard(panel, {setControl: (...args) => writes.push(args)}, runtime);
    try {
        panel.setDpadInput('pad', 'right', true);
        runtime.emit('PROJECT_STOP_ALL');
        assert.equal(panel.isPressed('pad'), false);
        assert.deepEqual(writes, [['pan', 0.5], ['pan', 1], ['pan', 0.5]]);
    } finally { connection.dispose(); }
});

for (const trigger of ['blur', 'hidden', 'edit', 'rename', 'dispose']) {
    test(`analog joystick releases its board axis on ${trigger}`, () => {
        const f = fixture();
        const widget = f.panel.addWidget('stick', 'joystick');
        f.panel.bindToPart('stick', 'pan', 'x');
        try {
            assert.equal(f.inputs.startJoystick(widget, 1), true);
            f.inputs.moveJoystick(widget, 1, 60, -30);
            if (trigger === 'blur') f.window.send('blur');
            if (trigger === 'hidden') {
                f.document.hidden = true;
                f.document.send('visibilitychange');
                assert.equal(f.inputs.startJoystick(widget, 2), false);
            }
            if (trigger === 'edit') f.panel.setMode('edit');
            if (trigger === 'rename') f.panel.renameWidget('stick', 'renamed');
            if (trigger === 'dispose') f.inputs.dispose();
            assert.equal(f.inputs.isJoystickHeld(widget), false);
            f.inputs.moveJoystick(widget, 1, 100, 100);
            assert.deepEqual(widget.state, {x: 0, y: 0});
            assert.deepEqual(f.writes, [['pan', 0.8], ['pan', 0.5]]);
        } finally { f.close(); }
    });
}

test('releasing an old analog gesture cannot center a replacement widget with the same name', () => {
    const f = fixture();
    const before = f.panel.addWidget('stick', 'joystick');
    try {
        f.inputs.startJoystick(before, 1);
        f.inputs.moveJoystick(before, 1, 50, 0);
        f.panel.removeWidget('stick');
        const replacement = f.panel.addWidget('stick', 'joystick');
        f.inputs.startJoystick(replacement, 2);
        f.inputs.moveJoystick(replacement, 2, 90, 0);
        f.inputs.releaseJoystick(before, 1);
        f.inputs.moveJoystick(before, 1, -60, 0);
        assert.equal(replacement.state.x, 90);
        assert.equal(f.inputs.isJoystickHeld(before), false);
    } finally { f.close(); }
});
