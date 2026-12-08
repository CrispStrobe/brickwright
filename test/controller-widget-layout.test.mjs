import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {ControllerPanel} from 'bw-board/controller.js';
import {clearControllerPanel, createWidgetButtonInputs, releaseMomentaryButtons, serializeControllerPanel}
    from '../overlay/scratch-gui/src/lib/controller-inputs.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx',
    import.meta.url), 'utf8');
const start = source.indexOf('class ControllerPanelView');
const methods = source.slice(start, source.indexOf('    render() {', start));
class Component {
    constructor(props) { this.props = props; }
    setState(next) {
        this.state = {...this.state, ...(typeof next === 'function' ? next(this.state) : next)};
    }
}
const noop = () => {};
const View = new Function(
    'React', 'notifyUndoState', 'registerUndoSurface', 'codeDebugSlotRef', 'serializeControllerPanel',
    'clearControllerPanel', 'createWidgetButtonInputs', 'releaseMomentaryButtons',
    methods + '\n}\nreturn ControllerPanelView;'
)({Component}, noop, () => noop, noop, serializeControllerPanel,
    clearControllerPanel, createWidgetButtonInputs, releaseMomentaryButtons);

function fixture(t) {
    const panel = new ControllerPanel();
    const runtime = new EventEmitter();
    const widget = panel.addWidget('first', 'image', {}, {x: 13, y: 17});
    const view = new View({panel, vm: {runtime}});
    const saves = [];
    view._persist = () => saves.push(view._snapshot());
    view.componentDidMount();
    t.after(() => view.componentWillUnmount());
    return {panel, runtime, widget, view, saves};
}

test('click, drag back, and pointer cancellation preserve original geometry, save count and undo depth', t => {
    const {widget, view, saves} = fixture(t);
    const original = {...widget.layout};
    view._layout(widget, {}, true);
    view._layout(widget, {x: 32}, false);
    view._layout(widget, {x: original.x}, false);
    view._layout(widget, {}, true);
    view._layout(widget, {w: 100, x: 88}, false);
    view._layout(widget, {}, true, true);
    assert.deepEqual(JSON.parse(JSON.stringify(widget.layout)), original);
    assert.equal(saves.length, 0);
    assert.equal(view._undoStack.length, 0);
});

test('a gesture commits once and supports undo and redo with its original placement', t => {
    const {panel, widget, view, saves} = fixture(t);
    view._layout(widget, {x: 40}, false);
    view._layout(widget, {x: 48}, false);
    view._layout(widget, {}, true);
    assert.equal(view._undoStack.length, 1);
    assert.equal(saves.length, 1);
    view._undo();
    assert.equal(panel.getWidget('first').layout.x, 13);
    view._redo();
    assert.equal(panel.getWidget('first').layout.x, 48);
});

test('numeric edits clamp bounds, wrap rotation, ignore infinity and clear auto dimensions', t => {
    const {widget, view, saves} = fixture(t);
    view._layout(widget, {x: -5, y: Infinity, w: 1, h: 1, rotation: -15}, true);
    assert.deepEqual(widget.layout, {...widget.layout, x: 0, y: 17, w: 40, h: 32, rotation: 345});
    view._layout(widget, {w: undefined, h: undefined}, true);
    assert.equal(widget.layout.w, undefined);
    assert.equal(widget.layout.h, undefined);
    view._layout(widget, {x: -2, y: NaN}, true);
    assert.equal(saves.length, 2);
});

test('rename trims whitespace, remains selected, and records no history for the same name', t => {
    const {panel, widget, view, saves} = fixture(t);
    view._selectWidget(widget);
    assert.equal(view._rename('first', '  renamed  '), true);
    assert.equal(panel.getWidget('renamed'), widget);
    assert.equal(view.state.selected, 'renamed');
    assert.equal(view._rename('renamed', ' renamed '), true);
    assert.equal(saves.length, 1);
});

test('reopening resets the inspector baseline and cancelling after a rename collision preserves both widgets', t => {
    const {panel, widget, view} = fixture(t);
    view._selectWidget(widget);
    view._config('first', {alt: 'keep'});
    view._closeWidgetInspector();
    view._selectWidget(widget);
    view._rename('first', 'renamed');
    const other = panel.addWidget('first', 'image', {alt: 'other'});
    view._config('renamed', {alt: 'discard'});
    view._restoreWidget();
    assert.equal(panel.getWidget('renamed'), widget);
    assert.equal(widget.config.alt, 'keep');
    assert.equal(other.config.alt, 'other');
    assert.equal(view.state.selected, null);
});

test('closing an unchanged inspector, editing unchanged config and removing a stale name leave history alone', t => {
    const {widget, view, saves} = fixture(t);
    view._selectWidget(widget);
    view._restoreWidget();
    view._config('first', {alt: widget.config.alt});
    view._removeWidget('missing');
    assert.equal(saves.length, 0);
    assert.equal(view._undoStack.length, 0);
});

test('asset loads follow the renamed widget, but stale requests and replacement widgets are ignored', async t => {
    const {panel, runtime, widget, view, saves} = fixture(t);
    const loads = [];
    runtime.storage = {
        AssetType: {ImageBitmap: 'bitmap'},
        load: () => new Promise(resolve => loads.push(src => resolve({encodeDataURI: () => src})))
    };
    view._selectWidget(widget);
    const stale = view._pickLibraryImage({md5ext: 'older.png'});
    const newest = view._pickLibraryImage({md5ext: 'newer.png'});
    view._rename('first', 'renamed');
    loads[1]('newer');
    await newest;
    loads[0]('older');
    await stale;
    assert.equal(panel.getWidget('renamed').config.src, 'newer');
    const late = view._pickLibraryImage({md5ext: 'late.png'});
    panel.removeWidget('renamed');
    const newWidget = panel.addWidget('renamed', 'image', {src: 'replacement'});
    loads[2]('late');
    await late;
    assert.equal(newWidget.config.src, 'replacement');
    assert.equal(saves.length, 2);
});

test('panel and runtime replacement roll back in-flight edits, detach observers and reset old history', t => {
    const {panel, runtime, widget, view} = fixture(t);
    view._selectWidget(widget);
    view._layout(widget, {x: 24}, true);
    view._layout(widget, {x: 48}, false);
    const next = new ControllerPanel();
    const nextRuntime = new EventEmitter();
    const oldProps = view.props;
    view.props = {panel: next, vm: {runtime: nextRuntime}};
    view.componentDidUpdate(oldProps);
    assert.equal(panel.getWidget('first').layout.x, 24);
    assert.equal(view.state.selected, null);
    assert.equal(view._undo(), false);
    assert.equal(runtime.listenerCount('PROJECT_STOP_ALL'), 0);
    assert.equal(nextRuntime.listenerCount('PROJECT_STOP_ALL'), 1);
    assert.equal(nextRuntime.controllerPanel, next);
    const {revision} = view.state;
    panel.addWidget('old-panel-only', 'button');
    assert.equal(view.state.revision, revision);
    next.addWidget('new-panel-only', 'button');
    assert.equal(view.state.revision, revision + 1);
});
