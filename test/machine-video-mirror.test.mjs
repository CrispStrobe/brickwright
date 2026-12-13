import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ControllerPanel} from 'bw-board/controller.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-machines/video-mirror.js', import.meta.url), 'utf8');
const {createMachineVideoMirror} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

function fixture(panel, videoFn = () => ({width: 1, height: 1, rgba: new Uint8Array(4), frame: 7}), options = {}) {
    const callbacks = new Map();
    let next = 0;
    const mirror = createMachineVideoMirror({panel, name: 'vga', videoFn, ...options,
        schedule(callback) { callbacks.set(++next, callback); return next; },
        cancel(handle) { callbacks.delete(handle); }});
    return {mirror, callbacks, step() {
        assert.equal(callbacks.size, 1, 'exactly one animation callback stays pending');
        const [handle, callback] = callbacks.entries().next().value;
        callbacks.delete(handle);
        callback();
    }};
}

test('a failed display paint retries the same frame and keeps the animation alive', () => {
    let fail = true;
    const painted = [];
    const {mirror, callbacks, step} = fixture({setVgaFrame(name, frame) {
        if (fail) throw new Error('display temporarily unavailable');
        painted.push([name, frame.frame]);
    }});
    mirror.start();
    step();
    assert.equal(mirror.running, true);
    assert.equal(mirror.frameCount, 0);
    fail = false;
    step();
    assert.deepEqual(painted, [['vga', 7]]);
    assert.equal(mirror.frameCount, 1);
    step();
    assert.equal(painted.length, 1, 'a successfully painted frame is still deduplicated');
    mirror.stop();
    assert.equal(callbacks.size, 0);
});

test('an absent display sink does not consume the frame before the sink is attached', () => {
    const panel = {};
    const {mirror} = fixture(panel);
    assert.equal(mirror.tick(), false);
    assert.equal(mirror.frameCount, 0);
    const painted = [];
    panel.setVgaFrame = (name, frame) => painted.push(frame.frame);
    assert.equal(mirror.tick(), true);
    assert.deepEqual(painted, [7]);
    assert.equal(mirror.frameCount, 1);
});

test('a transient video source failure preserves scheduling and recovers', () => {
    let fail = true;
    let paints = 0;
    const {mirror, step} = fixture({setVgaFrame() { paints++; }}, () => {
        if (fail) throw new Error('runner not ready');
        return {width: 1, height: 1, rgba: new Uint8Array(4)};
    });
    mirror.start();
    step();
    assert.equal(paints, 0);
    fail = false;
    step();
    step();
    assert.equal(paints, 2, 'frames without counters keep painting');
    mirror.stop();
});

test('the mirror publishes signal and geometry changes between frame counter ticks', () => {
    const panel = new ControllerPanel();
    let video = {width: 2, height: 1, rgba: new Uint8Array(8), frame: 7, signal: true};
    const {mirror, step} = fixture(panel, () => video);
    mirror.start();
    step();
    const screen = panel.getWidget('vga');
    assert.equal(screen.state.signal, true);

    video = {frame: 7, signal: false};
    step();
    assert.equal(screen.state.signal, false);
    assert.equal(screen.state.rgba, null);
    assert.equal(screen.config.width, 2, 'blanking without a size retains the canvas geometry');
    step();
    assert.equal(mirror.frameCount, 2, 'a repeated no-signal frame is deduplicated');

    video = {width: 2, height: 1, rgba: new Uint8Array(8), frame: 7, signal: true};
    step();
    assert.equal(screen.state.signal, true);
    video = {width: 3, height: 1, rgba: new Uint8Array(12), frame: 7, signal: true};
    step();
    assert.equal(screen.config.width, 3);
    assert.equal(mirror.frameCount, 4);
    mirror.stop();
});

test('a renamed live screen keeps painting and its replacement survives shutdown', () => {
    const panel = new ControllerPanel();
    let frame = 7;
    const {mirror, step} = fixture(panel, () => ({width: 1, height: 1, rgba: new Uint8Array(4), frame}),
        {transient: true});
    mirror.start();
    step();
    const screen = panel.getWidget('vga');
    assert.equal(screen.state.frame, 7);

    panel.renameWidget('vga', 'Guest monitor');
    const replacement = panel.addWidget('vga', 'simplevga');
    frame += 1;
    step();
    assert.equal(screen.state.frame, 8);
    assert.equal(replacement.state.frame, -1);

    panel.removeWidget('Guest monitor');
    frame += 1;
    step();
    assert.equal(replacement.state.frame, -1, 'a replacement does not inherit the removed screen');
    mirror.stop();
    assert.equal(panel.getWidget('vga'), replacement);
});

test('shutdown removes only a transient display created by this mirror', () => {
    const panel = new ControllerPanel();
    const {mirror} = fixture(panel, undefined, {transient: true});
    mirror.start();
    panel.renameWidget('vga', 'Guest monitor');
    mirror.stop();
    assert.equal(panel.getWidget('Guest monitor'), null);

    const preExisting = fixture(panel, undefined, {transient: true}).mirror;
    const existing = panel.addWidget('vga', 'simplevga');
    preExisting.start();
    preExisting.stop();
    assert.equal(panel.getWidget('vga'), existing);

    const declared = fixture(panel, undefined, {name: 'Declared screen'}).mirror;
    declared.start();
    declared.stop();
    assert.ok(panel.getWidget('Declared screen'));
});

test('shutdown blanks the outgoing picture on a saved, renamed VGA widget', () => {
    const panel = new ControllerPanel();
    const screen = panel.addWidget('vga', 'simplevga', {}, {x: 40, y: 80});
    const {mirror, step} = fixture(panel, () => ({
        width: 2, height: 1, rgba: Uint8Array.of(255, 0, 0, 255, 0, 255, 0, 255), source: 'CGA'
    }));
    mirror.start();
    step();
    assert.equal(screen.state.signal, true);
    panel.renameWidget('vga', 'Saved monitor');
    mirror.stop();

    assert.equal(panel.getWidget('Saved monitor'), screen);
    assert.equal(screen.state.signal, false);
    assert.equal(screen.state.rgba, null);
    assert.equal(screen.state.source, null);
    assert.equal(screen.config.width, 2);
    assert.equal(screen.layout.x, 40);
    assert.equal(screen.layout.y, 80);
});

test('switching machines blanks the saved VGA widget until the new machine has video', () => {
    const panel = new ControllerPanel();
    const screen = panel.addWidget('vga', 'simplevga');
    const outgoing = fixture(panel);
    outgoing.mirror.start();
    outgoing.step();
    outgoing.mirror.stop();

    let frame = null;
    const incoming = fixture(panel, () => frame);
    incoming.mirror.start();
    incoming.step();
    assert.equal(screen.state.rgba, null);
    frame = {width: 1, height: 1, frame: 7, rgba: Uint8Array.of(15, 20, 35, 255)};
    incoming.step();
    assert.deepEqual([...screen.state.rgba], [...frame.rgba]);
    incoming.mirror.stop();
});

test('shutdown leaves a newer picture written by another producer to the same VGA widget', () => {
    const panel = new ControllerPanel();
    const screen = panel.addWidget('vga', 'simplevga');
    const {mirror, step} = fixture(panel);
    mirror.start();
    step();
    const rgba = Uint8Array.of(15, 20, 35, 255);
    panel.setVgaFrame('vga', {width: 1, height: 1, frame: 7, rgba});
    mirror.stop();

    assert.equal(screen.state.signal, true);
    assert.deepEqual([...screen.state.rgba], [...rgba]);
});

test('the installed-package mirror matches the overlay', () => {
    assert.equal(readFileSync(new URL('../packages/scratch-gui/src/lib/bw-machines/video-mirror.js', import.meta.url), 'utf8'), source);
});

test('a restarted mirror repaints the first frame onto its existing screen', () => {
    const panel = new ControllerPanel();
    const screen = panel.addWidget('vga', 'simplevga');
    const {mirror, step} = fixture(panel);
    mirror.start();
    step();
    mirror.stop();
    panel.setVgaFrame('vga', {signal: false});
    assert.equal(screen.state.signal, false);

    mirror.start();
    step();
    assert.equal(screen.state.signal, true);
    assert.equal(mirror.frameCount, 2);
    mirror.stop();
});

test('display handoff: a saved non-video widget with the same name stays intact', () => {
    const panel = new ControllerPanel();
    const keyboard = panel.addWidget('vga', 'keyboard');
    panel.addWidget('vga (2)', 'lcd');
    const {mirror, step} = fixture(panel);
    mirror.start();
    step();
    assert.equal(panel.getWidget('vga'), keyboard);
    assert.equal(mirror.name, 'vga (3)');
    assert.equal(mirror.widget.state.frame, 7);
    mirror.stop();
    assert.equal(panel.getWidget('vga (3)'), null);
    assert.equal(panel.getWidget('vga'), keyboard);
});

test('display handoff: a source label change reaches Controller at the same frame number', () => {
    const panel = new ControllerPanel();
    let source = 'ACIA';
    const {mirror, step} = fixture(panel, () => ({width: 1, height: 1, rgba: Uint8Array.of(1, 2, 3, 255), frame: 7, source}));
    mirror.start();
    step();
    source = 'VGA';
    step();
    assert.equal(mirror.widget.state.source, 'VGA');
    assert.equal(mirror.frameCount, 2);
    mirror.stop();
});

test('display handoff: invalid dimensions cannot replace the last usable canvas geometry', () => {
    const panel = new ControllerPanel();
    let width = 1;
    const {mirror, step} = fixture(panel, () => ({width, height: 1, rgba: new Uint8Array(4), frame: 7}));
    mirror.start();
    step();
    for (width of [-1, 0, 0.5, Infinity, NaN]) step();
    assert.equal(mirror.widget.config.width, 1);
    assert.equal(mirror.frameCount, 1);
    mirror.stop();
});

test('display handoff: an incomplete pixel buffer waits for a complete frame with the same number', () => {
    const panel = new ControllerPanel();
    let rgba = Uint8Array.of(1, 2);
    const {mirror, step} = fixture(panel, () => ({width: 1, height: 1, rgba, frame: 7}));
    mirror.start();
    step();
    assert.equal(mirror.frameCount, 0);
    rgba = Uint8Array.of(15, 20, 35, 255);
    step();
    assert.deepEqual([...mirror.widget.state.rgba], [...rgba]);
    mirror.stop();
});

test('display handoff: no signal clears stale pixels and keeps the last valid size', () => {
    const panel = new ControllerPanel();
    let signal = true;
    const {mirror, step} = fixture(panel, () => ({width: signal ? 1 : -1, height: 1,
        rgba: Uint8Array.of(255, 0, 0, 255), frame: 7, signal}));
    mirror.start();
    step();
    signal = false;
    step();
    assert.equal(mirror.widget.state.signal, false);
    assert.equal(mirror.widget.state.rgba, null);
    assert.equal(mirror.widget.config.width, 1);
    mirror.stop();
});

test('display handoff: removing a display stops polling without transferring to a replacement', () => {
    const panel = new ControllerPanel();
    let polls = 0;
    const {mirror, step, callbacks} = fixture(panel, () => {
        polls++;
        return {width: 1, height: 1, rgba: new Uint8Array(4), frame: 7};
    });
    mirror.start();
    step();
    panel.removeWidget('vga');
    const replacement = panel.addWidget('vga', 'simplevga');
    step();
    assert.equal(polls, 1);
    assert.equal(callbacks.size, 0);
    assert.equal(mirror.running, false);
    assert.equal(replacement.state.frame, -1);
});

test('display handoff: an explicit restart after removal can place the monitor again', () => {
    const panel = new ControllerPanel();
    const {mirror, step} = fixture(panel, undefined, {transient: true});
    mirror.start();
    step();
    panel.removeWidget('vga');
    step();
    mirror.start();
    step();
    assert.equal(panel.getWidget('vga').state.frame, 7);
    mirror.stop();
});

test('display handoff: a cancelled frame callback cannot run in a restarted mirror', () => {
    const panel = new ControllerPanel();
    const callbacks = [];
    const mirror = createMachineVideoMirror({panel, name: 'vga',
        videoFn: () => ({width: 1, height: 1, rgba: new Uint8Array(4), frame: 7}),
        schedule: callback => callbacks.push(callback),
        cancel () {}
    });
    mirror.start();
    mirror.stop();
    mirror.start();
    callbacks.shift()();
    assert.equal(mirror.frameCount, 0);
    assert.equal(callbacks.length, 1);
    callbacks.shift()();
    assert.equal(mirror.frameCount, 1);
    assert.equal(callbacks.length, 1);
    mirror.stop();
});

test('display handoff: a source that stops its mirror during polling cannot paint a late frame', () => {
    const panel = new ControllerPanel();
    const {mirror, step, callbacks} = fixture(panel, () => {
        mirror.stop();
        return {width: 1, height: 1, rgba: new Uint8Array(4), frame: 7};
    });
    mirror.start();
    step();
    assert.equal(mirror.frameCount, 0);
    assert.equal(panel.getWidget('vga').state.frame, -1);
    assert.equal(callbacks.size, 0);
});
