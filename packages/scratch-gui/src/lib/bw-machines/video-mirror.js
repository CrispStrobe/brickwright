// Machine Manager — video mirror (design §4.2).
//
// Mirror a running machine's `video()` framebuffer into a ControllerPanel
// display widget (a `simplevga` canvas) — the mechanism behind "watch a
// machine's VGA output in the Widgets pane." A machine's screen is a widget,
// exactly as an LED on a wired board is a widget (bw-board controller.js's
// `setVgaFrame` docstring: "Mirror a machine video card frame into a VGA
// widget"), so the panel is the universal output surface and Debug stays a
// developer instrument.
//
// Both ends of the contract already ship in the pinned bw-board:
//   - the source: `target.video()` → `{width, height, rgba, frame?, signal?}`
//     for every CPU (i8086 CGA/VGA, z80 ULA, 6502 videoFrame chip, 386 adapter);
//   - the sink:   `panel.setVgaFrame(name, frame)` paints a simplevga widget.
// This module is only the pump BETWEEN them — the piece lite was missing.
//
// Framework-free: no React, no DOM assumptions beyond an injectable scheduler,
// so the pump's logic is driven by hand in a Node test (the default scheduler
// is requestAnimationFrame in a browser, a setTimeout fallback elsewhere).

const isObj = v => v != null && typeof v === 'object' && !Array.isArray(v);
const isStr = v => typeof v === 'string' && v.length > 0;

/**
 * Ensure the panel carries the declared display widget, creating it if absent.
 * Idempotent: a second call with the same name is a no-op (the panel keys
 * widgets by name and `addWidget` throws on a clash, which is swallowed).
 *
 * @param {object} panel a bw-board ControllerPanel (getWidget/addWidget)
 * @param {{name: string, type?: string, config?: object, layout?: object}} decl
 * @returns {string|null} the widget name, or null if it could not be placed
 */
export function ensureVideoWidget(panel, decl) {
    if (!panel || !isObj(decl) || !isStr(decl.name)) return null;
    const type = isStr(decl.type) ? decl.type : 'simplevga';
    if (typeof panel.getWidget === 'function' && panel.getWidget(decl.name)) return decl.name;
    if (typeof panel.addWidget === 'function') {
        try {
            panel.addWidget(decl.name, type,
                isObj(decl.config) ? decl.config : {},
                isObj(decl.layout) ? decl.layout : {});
        } catch (e) {
            // A name clash means it is already there (a race with another
            // caller). Any other failure — an unknown widget type — is real.
            if (!/already exists/i.test(String(e && e.message))) throw e;
        }
    }
    return decl.name;
}

function defaultSchedule(cb) {
    if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(cb);
    return setTimeout(() => cb(Date.now()), 16);
}
function defaultCancel(handle) {
    if (typeof cancelAnimationFrame === 'function') {
        try { cancelAnimationFrame(handle); return; } catch { /* not a rAF handle */ }
    }
    clearTimeout(handle);
}

/**
 * Create a mirror that polls `videoFn()` and paints the panel widget each frame.
 * Returns `{start, stop, tick, widget, name, running, frameCount}`. `start` schedules a
 * loop; `tick` runs one poll→paint (the unit a Node test drives directly).
 *
 * @param {object} opts
 * @param {object} opts.panel   a bw-board ControllerPanel
 * @param {() => (object|null)} opts.videoFn  the machine's `video()` accessor
 * @param {object} [opts.widget]  the widget declaration (name/type/config/layout)
 * @param {string} [opts.name]    widget name, if `widget` is omitted
 * @param {boolean} [opts.transient] remove a display created by this mirror on stop
 * @param {(cb: Function) => any} [opts.schedule]  scheduler (default rAF/timeout)
 * @param {(h: any) => void} [opts.cancel]  canceller matching `schedule`
 */
export function createMachineVideoMirror(opts = {}) {
    const panel = opts.panel;
    const videoFn = opts.videoFn;
    const decl = isObj(opts.widget) ? opts.widget : null;
    const name = (decl && isStr(decl.name)) ? decl.name : (isStr(opts.name) ? opts.name : null);
    const schedule = typeof opts.schedule === 'function' ? opts.schedule : defaultSchedule;
    const cancel = typeof opts.cancel === 'function' ? opts.cancel : defaultCancel;

    const tracksWidgets = typeof panel?.getWidget === 'function';
    let widget = tracksWidgets && name ? panel.getWidget(name) : null;
    let ownsWidget = false;
    const attached = () => widget && panel.getWidget(widget.name) === widget;

    let running = false;
    let handle = null;
    let lastFrame = null;
    let frames = 0;

    function tick() {
        if (!panel || typeof videoFn !== 'function' || !name) return false;
        let frame;
        // A runner torn down mid-loop can throw from video(); a dead frame is
        // not an error, just nothing to paint.
        try { frame = videoFn(); } catch { return false; }
        if (!frame || (frame.signal !== false && frame.rgba == null && frame.width == null)) return false;
        const {frame: number, width, height} = frame;
        const signal = frame.signal !== false;
        const numbered = typeof number === 'number';
        // Some video chips change registers or blank the output between frame ticks.
        if (numbered && lastFrame?.number === number && lastFrame.signal === signal &&
            lastFrame.width === width && lastFrame.height === height) return false;
        if (typeof panel.setVgaFrame !== 'function') return false;
        // Use the object's current name and leave a same-name replacement alone.
        if (tracksWidgets && !attached()) return false;
        try { panel.setVgaFrame(widget?.name ?? name, frame); } catch { return false; }
        lastFrame = numbered ? {number, signal, width, height} : null;
        frames += 1;
        return true;
    }

    function loop() {
        if (!running) return;
        tick();
        if (running) handle = schedule(loop);
    }

    return {
        get name() { return widget?.name ?? name; },
        get widget() { return attached() ? widget : null; },
        get running() { return running; },
        get frameCount() { return frames; },
        tick,
        start() {
            if (running || !name) return;
            if (!widget) {
                const existing = tracksWidgets ? panel.getWidget(name) : null;
                if (!existing) ensureVideoWidget(panel, decl || {name, type: 'simplevga'});
                if (tracksWidgets) {
                    widget = existing ?? panel.getWidget(name);
                    ownsWidget = Boolean(opts.transient && !existing && widget);
                }
            }
            running = true;
            handle = schedule(loop);
        },
        stop() {
            running = false;
            if (handle != null) { cancel(handle); handle = null; }
            if (ownsWidget && attached()) {
                const nameToRemove = widget.name;
                widget = null;
                ownsWidget = false;
                lastFrame = null;
                panel.removeWidget(nameToRemove);
            }
        }
    };
}
