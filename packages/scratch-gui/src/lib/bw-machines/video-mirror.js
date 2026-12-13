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
const dimension = value => Number.isSafeInteger(value) && value > 0 ? value : undefined;

/**
 * Place a VGA widget or reuse a compatible one. A name already occupied by
 * another widget gets a numbered suffix so that widget keeps its contents.
 */
export function ensureVideoWidget(panel, decl) {
    if (!panel || !isObj(decl) || !isStr(decl.name) || (decl.type && decl.type !== 'simplevga')) return null;
    const existing = panel.getWidget?.(decl.name);
    if (existing?.type === 'simplevga') return decl.name;
    if (typeof panel.addWidget !== 'function') return null;

    let name = decl.name;
    for (let suffix = 2; panel.getWidget?.(name); suffix++) name = `${decl.name} (${suffix})`;
    panel.addWidget(name, 'simplevga',
        isObj(decl.config) ? decl.config : {}, isObj(decl.layout) ? decl.layout : {});
    return name;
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
    const existing = () => {
        const candidate = tracksWidgets && name ? panel.getWidget(name) : null;
        return candidate?.type === 'simplevga' && (!decl?.type || decl.type === 'simplevga') ? candidate : null;
    };
    let widget = existing();
    let ownsWidget = false;
    const attached = () => widget && panel.getWidget(widget.name) === widget;

    let running = false;
    let handle = null;
    let generation = 0;
    let lastFrame = null;
    let paintedPixels = null;
    let frames = 0;

    function tick() {
        if (!panel || typeof videoFn !== 'function' || !name ||
            (tracksWidgets && !attached())) return false;
        const activeGeneration = generation;
        let frame;
        // A runner torn down mid-loop can throw from video().
        try { frame = videoFn(); } catch { return false; }
        if (!frame || activeGeneration !== generation || (tracksWidgets && !attached())) return false;
        const {frame: number, rgba, source = null} = frame;
        const signal = frame.signal !== false;
        const width = dimension(frame.width);
        const height = dimension(frame.height);
        if (signal && (!width || !height || rgba?.length !== width * height * 4)) return false;

        const numbered = Number.isFinite(number);
        if (numbered && lastFrame?.number === number && lastFrame.signal === signal &&
            lastFrame.width === width && lastFrame.height === height && lastFrame.source === source) return false;
        if (typeof panel.setVgaFrame !== 'function') return false;
        const output = signal ? frame : {...frame, width, height, rgba: null};
        try { panel.setVgaFrame(widget?.name ?? name, output); } catch { return false; }
        if (activeGeneration === generation) {
            lastFrame = numbered ? {number, signal, width, height, source} : null;
            // ControllerPanel copies the image on every write. Its buffer
            // identifies the picture even when the guest has no frame counter.
            paintedPixels = widget?.state.rgba ?? null;
        }
        frames += 1;
        return true;
    }

    function scheduleFrame() {
        const activeGeneration = generation;
        handle = schedule(() => {
            if (activeGeneration !== generation) return;
            handle = null;
            tick();
            if (activeGeneration !== generation) return;
            if (tracksWidgets && !attached()) running = false;
            if (running) scheduleFrame();
        });
    }

    return {
        get name() { return widget?.name ?? name; },
        get widget() { return attached() ? widget : null; },
        get running() { return running; },
        get frameCount() { return frames; },
        tick,
        start() {
            if (running || !name || !panel || typeof videoFn !== 'function') return;
            if (tracksWidgets && !attached()) {
                widget = existing();
                ownsWidget = false;
                if (!widget) {
                    const placedName = ensureVideoWidget(panel, decl || {name, type: 'simplevga'});
                    if (!placedName) return;
                    widget = panel.getWidget(placedName);
                    // A fallback for an occupied name belongs to this run, even
                    // when the original declaration normally persists.
                    ownsWidget = Boolean(widget && (opts.transient || placedName !== name));
                }
            }
            if (tracksWidgets && !attached()) return;
            running = true;
            lastFrame = null;
            generation++;
            scheduleFrame();
        },
        stop() {
            running = false;
            generation++;
            if (handle != null) { cancel(handle); handle = null; }
            lastFrame = null;
            const clearPicture = paintedPixels && attached() && widget.state.rgba === paintedPixels;
            paintedPixels = null;
            if (ownsWidget) {
                const nameToRemove = attached() ? widget.name : null;
                widget = null;
                ownsWidget = false;
                if (nameToRemove) panel.removeWidget(nameToRemove);
            } else if (clearPicture) {
                panel.setVgaFrame(widget.name, {signal: false});
            }
        }
    };
}
